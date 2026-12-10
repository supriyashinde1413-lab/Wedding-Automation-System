import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { prisma } from "./prisma";
import {
  type AuthTokenPayload,
  getPermittedWeddingIds,
  requireAuth,
  requireSuperAdmin,
  requireTenantAccess,
  requireWeddingAccess,
} from "./rbac";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "aura-wedding-dev-secret-change-in-production";

const VALID_WEDDING_STATUSES = [
  "DRAFT",
  "PLANNING",
  "INVITATIONS_STARTED",
  "RSVP_IN_PROGRESS",
  "WEDDING_IN_PROGRESS",
  "COMPLETED",
  "ARCHIVED",
] as const;

type WeddingStatusValue = (typeof VALID_WEDDING_STATUSES)[number];

const RESERVED_WEDDING_SLUGS = new Set([
  "login",
  "register",
  "dashboard",
  "weddings",
  "guests",
  "events",
  "invitations",
  "rsvp",
  "settings",
  "admin",
  "api",
  "public",
  "health",
  "wedding",
  "v",
]);

function normalizeWeddingSlug(raw: string): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/(^-|-$)/g, "");
}

function serializeTenant(
  tenant: {
    id: string;
    name: string;
    slug: string;
    contactEmail: string | null;
    contactPhone: string | null;
    logoUrl: string | null;
    address: string | null;
    websiteUrl: string | null;
    brandTagline: string | null;
    brandPrimaryColor: string | null;
    brandAccentColor: string | null;
    brandFont: string | null;
    planTier: string;
    subscriptionStatus: string;
    maxWeddings: number;
    maxGuestsPerWedding: number;
  },
  role: string
) {
  return {
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
    role,
    contactEmail: tenant.contactEmail,
    contactPhone: tenant.contactPhone,
    logoUrl: tenant.logoUrl,
    address: tenant.address,
    websiteUrl: tenant.websiteUrl,
    brandTagline: tenant.brandTagline,
    brandPrimaryColor: tenant.brandPrimaryColor,
    brandAccentColor: tenant.brandAccentColor,
    brandFont: tenant.brandFont,
    planTier: tenant.planTier,
    subscriptionStatus: tenant.subscriptionStatus,
    maxWeddings: tenant.maxWeddings,
    maxGuestsPerWedding: tenant.maxGuestsPerWedding,
  };
}

function cleanOptionalText(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed ? trimmed : null;
}

function cleanOptionalDate(val: unknown): Date | null {
  if (!val) return null;
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? null : d;
}

function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHash] = storedHash.split(":");
  if (!salt || !originalHash) return false;
  const computedHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(
    Buffer.from(originalHash, "hex"),
    Buffer.from(computedHash, "hex")
  );
}

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "AURA Wedding Automation Backend",
    health: "/health",
  });
});

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "connected", message: "Backend server is running" });
  } catch (err) {
    res.status(500).json({ status: "error", db: "disconnected", error: String(err) });
  }
});

app.post("/auth/register", async (req, res) => {
  try {
    const platformConfig = await prisma.platformConfig.findUnique({
      where: { id: "default" },
    });
    if (platformConfig && !platformConfig.allowSelfRegistration) {
      return res.status(403).json({
        message: "Self-registration is currently disabled by the platform administrator",
      });
    }

    const { fullName, name, email, password, companyName, tenantName, phone } = req.body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const resolvedFullName = (fullName || name || normalizedEmail.split("@")[0] || "").trim();

    if (!normalizedEmail || !password || !resolvedFullName) {
      return res.status(400).json({ message: "Full name, email आणि password आवश्यक आहेत" });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(409).json({ message: "हा email आधीपासून नोंदणीकृत आहे" });
    }

    const passwordHash = hashPassword(password);
    const tenantTitle = (tenantName || companyName || "").trim() || `${resolvedFullName}'s Agency`;
    const slugBase = tenantTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${slugBase || "tenant"}-${Date.now().toString().slice(-4)}`;
    const defaultPlanTier = platformConfig?.defaultPlanTier || "STARTER";

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          fullName: resolvedFullName,
          phone: typeof phone === "string" && phone.trim() ? phone.trim() : null,
          passwordHash,
        },
      });

      const tenant = await tx.tenant.create({
        data: {
          name: tenantTitle,
          slug,
          contactEmail: normalizedEmail,
          contactPhone: typeof phone === "string" && phone.trim() ? phone.trim() : null,
          planTier: defaultPlanTier,
        },
      });

      const membership = await tx.tenantUser.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          role: "OWNER",
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: tenant.id,
          actorId: user.id,
          action: "USER_REGISTERED_AND_TENANT_CREATED",
          entity: "User",
          entityId: user.id,
        },
      });

      return { user, tenant, membership };
    });

    const token = signAuthToken({
      userId: result.user.id,
      email: result.user.email,
      tenantId: result.tenant.id,
    });

    return res.status(201).json({
      message: "नोंदणी यशस्वी झाली",
      token,
      user: {
        id: result.user.id,
        email: result.user.email,
        fullName: result.user.fullName,
        phone: result.user.phone,
        isPlatformAdmin: result.user.isPlatformAdmin,
      },
      tenant: serializeTenant(result.tenant, result.membership.role),
      tenants: [serializeTenant(result.tenant, result.membership.role)],
    });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "Register करताना error आला", error: String(err) });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: "Email आणि password आवश्यक आहेत" });
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        tenantUsers: {
          include: {
            tenant: true,
          },
        },
      },
    });

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: "Email किंवा password चुकीचा आहे" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Forbidden: Your account has been deactivated" });
    }

    const isSuperAdmin =
      user.isPlatformAdmin || user.tenantUsers.some((tu) => tu.role === "SUPER_ADMIN");

    let tenantsPayload = user.tenantUsers.map((tu) =>
      serializeTenant(tu.tenant, isSuperAdmin ? "SUPER_ADMIN" : tu.role)
    );

    if (isSuperAdmin) {
      const allTenants = await prisma.tenant.findMany({
        orderBy: { createdAt: "desc" },
      });
      tenantsPayload = allTenants.map((t) => serializeTenant(t, "SUPER_ADMIN"));
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      tenantId: tenantsPayload[0]?.id ?? null,
    });

    return res.json({
      message: "लॉगिन यशस्वी झाले",
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        isPlatformAdmin: isSuperAdmin,
      },
      tenants: tenantsPayload,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Login करताना error आला", error: String(err) });
  }
});

app.get("/weddings/check-slug", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const rawSlug = typeof req.query.slug === "string" ? req.query.slug : "";
    const excludeId = typeof req.query.excludeId === "string" ? req.query.excludeId : undefined;
    const normalizedSlug = normalizeWeddingSlug(rawSlug);

    if (!normalizedSlug || normalizedSlug.length < 3 || RESERVED_WEDDING_SLUGS.has(normalizedSlug)) {
      return res.json({
        available: false,
        normalizedSlug,
        reason: "Slug must be at least 3 valid URL characters and not reserved",
      });
    }

    const existing = await prisma.wedding.findUnique({
      where: { slug: normalizedSlug },
      select: { id: true },
    });

    const available = !existing || (excludeId !== undefined && existing.id === excludeId);
    return res.json({ available, normalizedSlug });
  } catch (err) {
    console.error("Check slug error:", err);
    return res.status(500).json({ message: "Failed to validate wedding slug", error: String(err) });
  }
});

app.post("/weddings", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const {
      title,
      slug: requestedSlug,
      status: requestedStatus,
      brideName,
      groomName,
      bridePhoto,
      groomPhoto,
      brideFamily,
      groomFamily,
      weddingDate,
      weddingEndDate,
      description,
      coverImage,
      venueName,
      venueAddress,
      primaryContactName,
      primaryContactPhone,
      primaryContactEmail,
      theme,
      primaryColor,
      secondaryColor,
      fontFamily,
      logoUrl,
      privacyMode,
      accessCode,
      tenantId,
      note,
    } = req.body;
    const resolvedTenantId = tenantId || auth.tokenTenantId || "";

    const tenantAccess = await requireTenantAccess(res, auth, resolvedTenantId, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!tenantAccess) return;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Wedding title आवश्यक आहे" });
    }

    let initialStatus: WeddingStatusValue = "DRAFT";
    if (requestedStatus !== undefined) {
      const upper = String(requestedStatus).trim().toUpperCase();
      if (!VALID_WEDDING_STATUSES.includes(upper as WeddingStatusValue)) {
        return res.status(400).json({
          message: `Invalid wedding status. Expected one of: ${VALID_WEDDING_STATUSES.join(", ")}`,
        });
      }
      initialStatus = upper as WeddingStatusValue;
    }

    if (!tenantAccess.isSuperAdmin) {
      const tenant = await prisma.tenant.findUnique({
        where: { id: resolvedTenantId },
        select: { subscriptionStatus: true, maxWeddings: true },
      });
      if (tenant?.subscriptionStatus === "SUSPENDED") {
        return res.status(403).json({
          message: "Forbidden: This tenant subscription is suspended",
        });
      }
      if (tenant) {
        const existingCount = await prisma.wedding.count({
          where: { tenantId: resolvedTenantId },
        });
        if (existingCount >= tenant.maxWeddings) {
          return res.status(403).json({
            message: `Forbidden: Wedding limit reached (${tenant.maxWeddings}) for current plan`,
          });
        }
      }
    }

    let finalSlug = "";
    if (typeof requestedSlug === "string" && requestedSlug.trim()) {
      finalSlug = normalizeWeddingSlug(requestedSlug);
      if (!finalSlug || finalSlug.length < 3 || RESERVED_WEDDING_SLUGS.has(finalSlug)) {
        return res.status(400).json({
          message: "Website slug must be at least 3 URL-safe characters and cannot use reserved routes",
        });
      }
      const conflict = await prisma.wedding.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (conflict) {
        return res.status(409).json({
          message: `Website slug "${finalSlug}" is already taken. Please choose another slug.`,
        });
      }
    } else {
      const slugBase = normalizeWeddingSlug(String(title));
      finalSlug = `${slugBase || "wedding"}-${Date.now().toString().slice(-4)}`;
    }

    const wedding = await prisma.$transaction(async (tx) => {
      const created = await tx.wedding.create({
        data: {
          tenantId: resolvedTenantId,
          title: String(title).trim(),
          slug: finalSlug,
          status: initialStatus,
          brideName: cleanOptionalText(brideName),
          groomName: cleanOptionalText(groomName),
          bridePhoto: cleanOptionalText(bridePhoto),
          groomPhoto: cleanOptionalText(groomPhoto),
          brideFamily: cleanOptionalText(brideFamily),
          groomFamily: cleanOptionalText(groomFamily),
          weddingDate: cleanOptionalDate(weddingDate),
          weddingEndDate: cleanOptionalDate(weddingEndDate),
          description: cleanOptionalText(description),
          coverImage: cleanOptionalText(coverImage),
          venueName: cleanOptionalText(venueName),
          venueAddress: cleanOptionalText(venueAddress),
          primaryContactName: cleanOptionalText(primaryContactName),
          primaryContactPhone: cleanOptionalText(primaryContactPhone),
          primaryContactEmail: cleanOptionalText(primaryContactEmail),
          theme: cleanOptionalText(theme) || "ROYAL_MARATHI",
          primaryColor: cleanOptionalText(primaryColor) || "#4A0E1C",
          secondaryColor: cleanOptionalText(secondaryColor) || "#C59B27",
          fontFamily: cleanOptionalText(fontFamily) || "Playfair Display",
          logoUrl: cleanOptionalText(logoUrl),
          privacyMode: privacyMode ? String(privacyMode) : "PUBLIC",
          accessCode: cleanOptionalText(accessCode),
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: resolvedTenantId,
          weddingId: created.id,
          actorId: auth.id,
          action: "WEDDING_CREATED",
          entity: "Wedding",
          entityId: created.id,
          fromStatus: null,
          toStatus: created.status,
          note: cleanOptionalText(note) || "Wedding celebration created",
        },
      });

      return created;
    });

    return res.status(201).json({
      message: "Wedding यशस्वीरीत्या तयार झाले",
      wedding,
    });
  } catch (err) {
    console.error("Create wedding error:", err);
    return res.status(500).json({ message: "Wedding तयार करताना error आला", error: String(err) });
  }
});

app.get("/weddings", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const queryTenantId = typeof req.query.tenantId === "string" ? req.query.tenantId : null;
    const resolvedTenantId = queryTenantId || auth.tokenTenantId || "";

    const tenantAccess = await requireTenantAccess(res, auth, resolvedTenantId);
    if (!tenantAccess) return;

    const permittedWeddingIds = await getPermittedWeddingIds(
      auth.id,
      resolvedTenantId,
      tenantAccess.role
    );

    const weddings = await prisma.wedding.findMany({
      where: {
        tenantId: resolvedTenantId,
        ...(permittedWeddingIds !== null ? { id: { in: permittedWeddingIds } } : {}),
      },
      include: {
        assignments: {
          include: {
            user: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      tenantId: resolvedTenantId,
      role: tenantAccess.role,
      count: weddings.length,
      weddings,
    });
  } catch (err) {
    console.error("List weddings error:", err);
    return res.status(500).json({ message: "Weddings आणताना error आला", error: String(err) });
  }
});

app.get("/weddings/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id);
    if (!access) return;

    const wedding = await prisma.wedding.findUnique({
      where: { id: access.wedding.id },
      include: {
        assignments: {
          include: {
            user: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
      },
    });

    return res.json({ wedding, canMessage: access.canMessage, role: access.role });
  } catch (err) {
    console.error("Get wedding error:", err);
    return res.status(500).json({ message: "Wedding आणताना error आला", error: String(err) });
  }
});

app.patch("/weddings/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const existing = await prisma.wedding.findUnique({
      where: { id: access.wedding.id },
    });
    if (!existing) {
      return res.status(404).json({ message: "Wedding सापडले नाही" });
    }

    const {
      title,
      slug: requestedSlug,
      status,
      brideName,
      groomName,
      bridePhoto,
      groomPhoto,
      brideFamily,
      groomFamily,
      weddingDate,
      weddingEndDate,
      description,
      coverImage,
      venueName,
      venueAddress,
      primaryContactName,
      primaryContactPhone,
      primaryContactEmail,
      theme,
      primaryColor,
      secondaryColor,
      fontFamily,
      logoUrl,
      privacyMode,
      accessCode,
      note,
    } = req.body;

    if (title !== undefined && !String(title).trim()) {
      return res.status(400).json({ message: "Wedding title रिकामे असू शकत नाही" });
    }

    let nextStatus: WeddingStatusValue | undefined = undefined;
    if (status !== undefined) {
      const upper = String(status).trim().toUpperCase();
      if (!VALID_WEDDING_STATUSES.includes(upper as WeddingStatusValue)) {
        return res.status(400).json({
          message: `Invalid wedding status. Expected one of: ${VALID_WEDDING_STATUSES.join(", ")}`,
        });
      }
      nextStatus = upper as WeddingStatusValue;
    }

    let nextSlug: string | undefined = undefined;
    if (requestedSlug !== undefined) {
      const normalized = normalizeWeddingSlug(String(requestedSlug));
      if (!normalized || normalized.length < 3 || RESERVED_WEDDING_SLUGS.has(normalized)) {
        return res.status(400).json({
          message: "Website slug must be at least 3 URL-safe characters and cannot use reserved routes",
        });
      }
      if (normalized !== existing.slug) {
        const conflict = await prisma.wedding.findUnique({
          where: { slug: normalized },
          select: { id: true },
        });
        if (conflict) {
          return res.status(409).json({
            message: `Website slug "${normalized}" is already in use`,
          });
        }
      }
      nextSlug = normalized;
    }

    const statusChanged = nextStatus !== undefined && nextStatus !== existing.status;

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.wedding.update({
        where: { id: existing.id },
        data: {
          ...(title !== undefined ? { title: String(title).trim() } : {}),
          ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
          ...(nextStatus !== undefined ? { status: nextStatus } : {}),
          ...(brideName !== undefined ? { brideName: cleanOptionalText(brideName) } : {}),
          ...(groomName !== undefined ? { groomName: cleanOptionalText(groomName) } : {}),
          ...(bridePhoto !== undefined ? { bridePhoto: cleanOptionalText(bridePhoto) } : {}),
          ...(groomPhoto !== undefined ? { groomPhoto: cleanOptionalText(groomPhoto) } : {}),
          ...(brideFamily !== undefined ? { brideFamily: cleanOptionalText(brideFamily) } : {}),
          ...(groomFamily !== undefined ? { groomFamily: cleanOptionalText(groomFamily) } : {}),
          ...(weddingDate !== undefined ? { weddingDate: cleanOptionalDate(weddingDate) } : {}),
          ...(weddingEndDate !== undefined
            ? { weddingEndDate: cleanOptionalDate(weddingEndDate) }
            : {}),
          ...(description !== undefined ? { description: cleanOptionalText(description) } : {}),
          ...(coverImage !== undefined ? { coverImage: cleanOptionalText(coverImage) } : {}),
          ...(venueName !== undefined ? { venueName: cleanOptionalText(venueName) } : {}),
          ...(venueAddress !== undefined ? { venueAddress: cleanOptionalText(venueAddress) } : {}),
          ...(primaryContactName !== undefined
            ? { primaryContactName: cleanOptionalText(primaryContactName) }
            : {}),
          ...(primaryContactPhone !== undefined
            ? { primaryContactPhone: cleanOptionalText(primaryContactPhone) }
            : {}),
          ...(primaryContactEmail !== undefined
            ? { primaryContactEmail: cleanOptionalText(primaryContactEmail) }
            : {}),
          ...(theme !== undefined ? { theme: cleanOptionalText(theme) || "ROYAL_MARATHI" } : {}),
          ...(primaryColor !== undefined
            ? { primaryColor: cleanOptionalText(primaryColor) || "#4A0E1C" }
            : {}),
          ...(secondaryColor !== undefined
            ? { secondaryColor: cleanOptionalText(secondaryColor) || "#C59B27" }
            : {}),
          ...(fontFamily !== undefined
            ? { fontFamily: cleanOptionalText(fontFamily) || "Playfair Display" }
            : {}),
          ...(logoUrl !== undefined ? { logoUrl: cleanOptionalText(logoUrl) } : {}),
          ...(privacyMode !== undefined ? { privacyMode: String(privacyMode) } : {}),
          ...(accessCode !== undefined ? { accessCode: cleanOptionalText(accessCode) } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          weddingId: saved.id,
          actorId: auth.id,
          action: statusChanged ? "WEDDING_STATUS_CHANGED" : "WEDDING_UPDATED",
          entity: "Wedding",
          entityId: saved.id,
          fromStatus: statusChanged ? existing.status : null,
          toStatus: statusChanged ? saved.status : null,
          note: cleanOptionalText(note),
        },
      });

      return saved;
    });

    return res.json({
      message: statusChanged
        ? `Wedding status updated: ${existing.status} -> ${updated.status}`
        : "Wedding अपडेट झाले",
      wedding: updated,
    });
  } catch (err) {
    console.error("Update wedding error:", err);
    return res.status(500).json({ message: "Wedding अपडेट करताना error आला", error: String(err) });
  }
});

app.patch("/weddings/:id/status", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const { status, note } = req.body ?? {};
    const upper = typeof status === "string" ? status.trim().toUpperCase() : "";
    if (!VALID_WEDDING_STATUSES.includes(upper as WeddingStatusValue)) {
      return res.status(400).json({
        message: `Invalid wedding status. Expected one of: ${VALID_WEDDING_STATUSES.join(", ")}`,
      });
    }

    const existing = await prisma.wedding.findUnique({
      where: { id: access.wedding.id },
      select: { id: true, status: true },
    });
    if (!existing) {
      return res.status(404).json({ message: "Wedding सापडले नाही" });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.wedding.update({
        where: { id: existing.id },
        data: { status: upper as WeddingStatusValue },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          weddingId: saved.id,
          actorId: auth.id,
          action: "WEDDING_STATUS_CHANGED",
          entity: "Wedding",
          entityId: saved.id,
          fromStatus: existing.status,
          toStatus: saved.status,
          note: cleanOptionalText(note),
        },
      });

      return saved;
    });

    return res.json({
      message: `Lifecycle status updated: ${existing.status} -> ${updated.status}`,
      wedding: updated,
    });
  } catch (err) {
    console.error("Update wedding status error:", err);
    return res.status(500).json({ message: "Failed to update wedding status", error: String(err) });
  }
});

app.get("/weddings/:id/audit-logs", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id);
    if (!access) return;

    const logs = await prisma.auditLog.findMany({
      where: {
        tenantId: access.tenantId,
        OR: [{ weddingId: access.wedding.id }, { entity: "Wedding", entityId: access.wedding.id }],
      },
      include: {
        actor: {
          select: { id: true, fullName: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return res.json({
      weddingId: access.wedding.id,
      count: logs.length,
      logs,
    });
  } catch (err) {
    console.error("Get wedding audit logs error:", err);
    return res.status(500).json({ message: "Failed to load wedding audit history", error: String(err) });
  }
});

app.get("/weddings/:id/assignments", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const assignments = await prisma.weddingAssignment.findMany({
      where: { weddingId: access.wedding.id },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, isActive: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ assignments });
  } catch (err) {
    console.error("List wedding assignments error:", err);
    return res.status(500).json({ message: "Wedding assignments आणताना error आला", error: String(err) });
  }
});

app.post("/weddings/:id/assignments", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const { userId, canMessage } = req.body;
    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ message: "userId आवश्यक आहे" });
    }

    const member = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: {
          tenantId: access.tenantId,
          userId,
        },
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, isActive: true } },
      },
    });

    if (!member) {
      return res.status(404).json({
        message: "हा वापरकर्ता या tenant च्या टीममध्ये नाही",
      });
    }

    const assignment = await prisma.weddingAssignment.upsert({
      where: {
        weddingId_userId: {
          weddingId: access.wedding.id,
          userId,
        },
      },
      update: {
        canMessage: typeof canMessage === "boolean" ? canMessage : true,
      },
      create: {
        tenantId: access.tenantId,
        weddingId: access.wedding.id,
        userId,
        canMessage: typeof canMessage === "boolean" ? canMessage : true,
      },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, isActive: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId: access.tenantId,
        actorId: auth.id,
        action: "COORDINATOR_ASSIGNED_TO_WEDDING",
        entity: "WeddingAssignment",
        entityId: assignment.id,
      },
    });

    return res.status(201).json({
      message: `${member.user.fullName} यांना या wedding साठी नियुक्त केले`,
      assignment,
    });
  } catch (err) {
    console.error("Assign coordinator error:", err);
    return res.status(500).json({ message: "Coordinator नियुक्त करताना error आला", error: String(err) });
  }
});

app.delete("/weddings/:id/assignments/:userId", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const existing = await prisma.weddingAssignment.findUnique({
      where: {
        weddingId_userId: {
          weddingId: access.wedding.id,
          userId: req.params.userId,
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ message: "Assignment सापडले नाही" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.weddingAssignment.delete({ where: { id: existing.id } });
      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "COORDINATOR_UNASSIGNED_FROM_WEDDING",
          entity: "WeddingAssignment",
          entityId: existing.id,
        },
      });
    });

    return res.json({
      message: "Coordinator नियुक्ती काढली गेली",
      removedUserId: req.params.userId,
    });
  } catch (err) {
    console.error("Remove wedding assignment error:", err);
    return res.status(500).json({ message: "Assignment काढताना error आला", error: String(err) });
  }
});

app.get("/me", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const user = await prisma.user.findUnique({
      where: { id: auth.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        isPlatformAdmin: true,
        createdAt: true,
        tenantUsers: {
          include: {
            tenant: true,
          },
        },
        weddingAssignments: {
          select: {
            weddingId: true,
            tenantId: true,
            canMessage: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ message: "User सापडला नाही" });
    }

    const isSuperAdmin =
      user.isPlatformAdmin || user.tenantUsers.some((tu) => tu.role === "SUPER_ADMIN");

    let tenantsPayload = user.tenantUsers.map((tu) =>
      serializeTenant(tu.tenant, isSuperAdmin ? "SUPER_ADMIN" : tu.role)
    );

    if (isSuperAdmin) {
      const allTenants = await prisma.tenant.findMany({
        orderBy: { createdAt: "desc" },
      });
      tenantsPayload = allTenants.map((t) => serializeTenant(t, "SUPER_ADMIN"));
    }

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        isActive: user.isActive,
        isPlatformAdmin: isSuperAdmin,
        createdAt: user.createdAt,
      },
      tenants: tenantsPayload,
      assignedWeddings: user.weddingAssignments,
    });
  } catch (err) {
    console.error("Get me error:", err);
    return res.status(500).json({ message: "Profile आणताना error आला", error: String(err) });
  }
});

async function resolveAuditTenantId(userId: string, preferredTenantId?: string | null): Promise<string | null> {
  if (preferredTenantId) {
    const member = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: {
          tenantId: preferredTenantId,
          userId,
        },
      },
      select: { tenantId: true },
    });
    if (member) return member.tenantId;
  }

  const firstMembership = await prisma.tenantUser.findFirst({
    where: { userId },
    select: { tenantId: true },
  });
  return firstMembership?.tenantId ?? null;
}

app.patch("/me", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { fullName, phone, email, tenantId } = req.body;
    const updateData: { fullName?: string; phone?: string | null; email?: string } = {};

    if (fullName !== undefined) {
      const trimmedName = typeof fullName === "string" ? fullName.trim() : "";
      if (!trimmedName) {
        return res.status(400).json({ message: "Full name रिकामे असू शकत नाही" });
      }
      updateData.fullName = trimmedName;
    }

    if (phone !== undefined) {
      updateData.phone = typeof phone === "string" && phone.trim() ? phone.trim() : null;
    }

    if (email !== undefined) {
      const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return res.status(400).json({ message: "वैध email आवश्यक आहे" });
      }
      const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (existing && existing.id !== auth.id) {
        return res.status(409).json({ message: "हा email आधीपासून दुसऱ्या खात्याशी जोडलेला आहे" });
      }
      updateData.email = normalizedEmail;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "Update करण्यासाठी कोणतीही माहिती दिलेली नाही" });
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        isPlatformAdmin: true,
        createdAt: true,
      },
    });

    const auditTenantId = await resolveAuditTenantId(
      auth.id,
      typeof tenantId === "string" ? tenantId : auth.tokenTenantId
    );
    if (auditTenantId) {
      await prisma.auditLog.create({
        data: {
          tenantId: auditTenantId,
          actorId: auth.id,
          action: "PROFILE_UPDATED",
          entity: "User",
          entityId: updatedUser.id,
        },
      });
    }

    return res.json({
      message: "Profile यशस्वीरित्या update झाले",
      user: updatedUser,
    });
  } catch (err) {
    console.error("Update me error:", err);
    return res.status(500).json({ message: "Profile update करताना error आला", error: String(err) });
  }
});

app.patch("/me/password", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { currentPassword, newPassword, tenantId } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password आणि new password दोन्ही आवश्यक आहेत" });
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({ message: "नवीन password किमान 8 अक्षरांचा असावा" });
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.id },
      select: { id: true, passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      return res.status(404).json({ message: "User खाते सापडले नाही" });
    }

    if (!verifyPassword(String(currentPassword), user.passwordHash)) {
      return res.status(400).json({ message: "सध्याचा (current) password चुकीचा आहे" });
    }

    const newHash = hashPassword(newPassword);
    await prisma.user.update({
      where: { id: auth.id },
      data: { passwordHash: newHash },
    });

    const auditTenantId = await resolveAuditTenantId(
      auth.id,
      typeof tenantId === "string" ? tenantId : auth.tokenTenantId
    );
    if (auditTenantId) {
      await prisma.auditLog.create({
        data: {
          tenantId: auditTenantId,
          actorId: auth.id,
          action: "PASSWORD_UPDATED",
          entity: "User",
          entityId: auth.id,
        },
      });
    }

    return res.json({ message: "Password यशस्वीरित्या बदलला आहे" });
  } catch (err) {
    console.error("Update password error:", err);
    return res.status(500).json({ message: "Password बदलताना error आला", error: String(err) });
  }
});

app.patch("/tenants/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { id } = req.params;
    const tenantAccess = await requireTenantAccess(res, auth, id, ["OWNER", "SUPER_ADMIN"]);
    if (!tenantAccess) return;

    const {
      name,
      contactEmail,
      contactPhone,
      logoUrl,
      address,
      websiteUrl,
      brandTagline,
      brandPrimaryColor,
      brandAccentColor,
      brandFont,
    } = req.body;

    const updateData: {
      name?: string;
      contactEmail?: string | null;
      contactPhone?: string | null;
      logoUrl?: string | null;
      address?: string | null;
      websiteUrl?: string | null;
      brandTagline?: string | null;
      brandPrimaryColor?: string | null;
      brandAccentColor?: string | null;
      brandFont?: string | null;
    } = {};

    if (name !== undefined) {
      const trimmedName = typeof name === "string" ? name.trim() : "";
      if (!trimmedName) {
        return res.status(400).json({ message: "Organization नाव रिकामे असू शकत नाही" });
      }
      updateData.name = trimmedName;
    }

    if (contactEmail !== undefined) {
      updateData.contactEmail =
        typeof contactEmail === "string" && contactEmail.trim() ? contactEmail.trim().toLowerCase() : null;
    }

    if (contactPhone !== undefined) {
      updateData.contactPhone = cleanOptionalText(contactPhone);
    }

    if (logoUrl !== undefined) {
      updateData.logoUrl = cleanOptionalText(logoUrl);
    }

    if (address !== undefined) {
      updateData.address = cleanOptionalText(address);
    }

    if (websiteUrl !== undefined) {
      updateData.websiteUrl = cleanOptionalText(websiteUrl);
    }

    if (brandTagline !== undefined) {
      updateData.brandTagline = cleanOptionalText(brandTagline);
    }

    if (brandPrimaryColor !== undefined) {
      updateData.brandPrimaryColor = cleanOptionalText(brandPrimaryColor) || "#4A0E1C";
    }

    if (brandAccentColor !== undefined) {
      updateData.brandAccentColor = cleanOptionalText(brandAccentColor) || "#C59B27";
    }

    if (brandFont !== undefined) {
      updateData.brandFont = cleanOptionalText(brandFont) || "Playfair Display";
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "Update करण्यासाठी कोणतीही माहिती दिलेली नाही" });
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        tenantId: id,
        actorId: auth.id,
        action: "TENANT_UPDATED",
        entity: "Tenant",
        entityId: updatedTenant.id,
      },
    });

    return res.json({
      message: "Organization तपशील यशस्वीरित्या update झाले",
      tenant: serializeTenant(updatedTenant, tenantAccess.role),
    });
  } catch (err) {
    console.error("Update tenant error:", err);
    return res.status(500).json({ message: "Organization माहिती update करताना error आला", error: String(err) });
  }
});

app.get("/tenants/:id/members", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { id } = req.params;
    const tenantAccess = await requireTenantAccess(res, auth, id, ["OWNER", "SUPER_ADMIN"]);
    if (!tenantAccess) return;

    const rows = await prisma.tenantUser.findMany({
      where: { tenantId: id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            isActive: true,
            createdAt: true,
            weddingAssignments: {
              where: { tenantId: id },
              select: { weddingId: true, canMessage: true },
            },
          },
        },
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    });

    return res.json({
      members: rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        tenantId: row.tenantId,
        role: row.role,
        email: row.user.email,
        fullName: row.user.fullName,
        phone: row.user.phone,
        isActive: row.user.isActive,
        joinedAt: row.createdAt,
        assignedWeddingIds: row.user.weddingAssignments.map((a) => a.weddingId),
      })),
    });
  } catch (err) {
    console.error("List team members error:", err);
    return res.status(500).json({ message: "टीम यादी आणताना error आला", error: String(err) });
  }
});

app.post("/tenants/:id/members", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { id } = req.params;
    const callerAccess = await requireTenantAccess(res, auth, id, ["OWNER", "SUPER_ADMIN"]);
    if (!callerAccess) return;

    const { fullName, email, role, password, phone } = req.body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return res.status(400).json({ message: "सदस्याचा वैध email आवश्यक आहे" });
    }

    const allowedRoles = ["OWNER", "COORDINATOR", "SUPER_ADMIN"] as const;
    const requestedRole = typeof role === "string" ? role.toUpperCase() : "COORDINATOR";
    if (!allowedRoles.includes(requestedRole as (typeof allowedRoles)[number])) {
      return res.status(400).json({ message: "अवैध team role" });
    }
    if (requestedRole === "SUPER_ADMIN" && !callerAccess.isSuperAdmin) {
      return res.status(403).json({ message: "फक्त SUPER_ADMIN हा role देऊ शकतात" });
    }

    const resolvedName =
      typeof fullName === "string" && fullName.trim()
        ? fullName.trim()
        : normalizedEmail.split("@")[0];

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      const existingMembership = await prisma.tenantUser.findUnique({
        where: {
          tenantId_userId: {
            tenantId: id,
            userId: existingUser.id,
          },
        },
      });
      if (existingMembership) {
        return res.status(409).json({ message: "हा सदस्य आधीपासून या टीममध्ये आहे" });
      }
    }

    const initialPassword =
      typeof password === "string" && password.length >= 8
        ? password
        : crypto.randomBytes(12).toString("hex");

    const created = await prisma.$transaction(async (tx) => {
      const targetUser =
        existingUser ??
        (await tx.user.create({
          data: {
            email: normalizedEmail,
            fullName: resolvedName,
            phone: typeof phone === "string" && phone.trim() ? phone.trim() : null,
            passwordHash: hashPassword(initialPassword),
            isPlatformAdmin: requestedRole === "SUPER_ADMIN",
          },
        }));

      if (existingUser && requestedRole === "SUPER_ADMIN" && !existingUser.isPlatformAdmin) {
        await tx.user.update({
          where: { id: existingUser.id },
          data: { isPlatformAdmin: true },
        });
      }

      const membership = await tx.tenantUser.create({
        data: {
          tenantId: id,
          userId: targetUser.id,
          role: requestedRole as "OWNER" | "COORDINATOR" | "SUPER_ADMIN",
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: id,
          actorId: auth.id,
          action: "TEAM_MEMBER_ADDED",
          entity: "TenantUser",
          entityId: membership.id,
        },
      });

      return { targetUser, membership };
    });

    return res.status(201).json({
      message: `${created.targetUser.fullName} यांना टीममध्ये जोडले गेले`,
      member: {
        id: created.membership.id,
        userId: created.targetUser.id,
        tenantId: created.membership.tenantId,
        role: created.membership.role,
        email: created.targetUser.email,
        fullName: created.targetUser.fullName,
        phone: created.targetUser.phone,
        isActive: created.targetUser.isActive,
        joinedAt: created.membership.createdAt,
        assignedWeddingIds: [],
      },
    });
  } catch (err) {
    console.error("Add team member error:", err);
    return res.status(500).json({ message: "टीम सदस्य जोडताना error आला", error: String(err) });
  }
});

app.patch("/tenants/:id/members/:userId", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { id, userId } = req.params;
    const callerAccess = await requireTenantAccess(res, auth, id, ["OWNER", "SUPER_ADMIN"]);
    if (!callerAccess) return;

    const allowedRoles = ["OWNER", "COORDINATOR", "SUPER_ADMIN"] as const;
    const requestedRole = typeof req.body?.role === "string" ? req.body.role.trim().toUpperCase() : "";
    if (!allowedRoles.includes(requestedRole as (typeof allowedRoles)[number])) {
      return res.status(400).json({ message: "अवैध team role" });
    }
    if (requestedRole === "SUPER_ADMIN" && !callerAccess.isSuperAdmin) {
      return res.status(403).json({ message: "फक्त SUPER_ADMIN हा role देऊ शकतात" });
    }

    const targetMembership = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: {
          tenantId: id,
          userId,
        },
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, isActive: true } },
      },
    });

    if (!targetMembership) {
      return res.status(404).json({ message: "टीम सदस्य सापडला नाही" });
    }

    if (
      (targetMembership.role === "OWNER" || targetMembership.role === "SUPER_ADMIN") &&
      requestedRole === "COORDINATOR"
    ) {
      const adminCount = await prisma.tenantUser.count({
        where: {
          tenantId: id,
          role: { in: ["OWNER", "SUPER_ADMIN"] },
        },
      });
      if (adminCount <= 1) {
        return res.status(400).json({ message: "संस्थेचा शेवटचा OWNER COORDINATOR करता येत नाही" });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.tenantUser.update({
        where: { id: targetMembership.id },
        data: { role: requestedRole as "OWNER" | "COORDINATOR" | "SUPER_ADMIN" },
      });

      await tx.auditLog.create({
        data: {
          tenantId: id,
          actorId: auth.id,
          action: "TEAM_MEMBER_ROLE_UPDATED",
          entity: "TenantUser",
          entityId: saved.id,
          fromStatus: targetMembership.role,
          toStatus: saved.role,
          note: `${targetMembership.user.fullName}: ${targetMembership.role} -> ${saved.role}`,
        },
      });

      return saved;
    });

    return res.json({
      message: `${targetMembership.user.fullName} यांचा role ${updated.role} केला`,
      member: {
        id: updated.id,
        userId: targetMembership.user.id,
        tenantId: updated.tenantId,
        role: updated.role,
        email: targetMembership.user.email,
        fullName: targetMembership.user.fullName,
        phone: targetMembership.user.phone,
        isActive: targetMembership.user.isActive,
      },
    });
  } catch (err) {
    console.error("Update member role error:", err);
    return res.status(500).json({ message: "Team member role update करताना error आला", error: String(err) });
  }
});

app.delete("/tenants/:id/members/:userId", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { id, userId } = req.params;
    const callerAccess = await requireTenantAccess(res, auth, id, ["OWNER", "SUPER_ADMIN"]);
    if (!callerAccess) return;

    if (userId === auth.id) {
      return res.status(400).json({ message: "तुम्ही स्वतःला टीममधून काढू शकत नाही" });
    }

    const targetMembership = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: {
          tenantId: id,
          userId,
        },
      },
      include: {
        user: {
          select: { email: true, fullName: true },
        },
      },
    });

    if (!targetMembership) {
      return res.status(404).json({ message: "टीम सदस्य सापडला नाही" });
    }

    if (targetMembership.role === "OWNER" || targetMembership.role === "SUPER_ADMIN") {
      const adminCount = await prisma.tenantUser.count({
        where: {
          tenantId: id,
          role: { in: ["OWNER", "SUPER_ADMIN"] },
        },
      });
      if (adminCount <= 1) {
        return res.status(400).json({ message: "संस्थेचा शेवटचा OWNER काढता येत नाही" });
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.weddingAssignment.deleteMany({
        where: { tenantId: id, userId },
      });

      await tx.tenantUser.delete({
        where: { id: targetMembership.id },
      });

      await tx.auditLog.create({
        data: {
          tenantId: id,
          actorId: auth.id,
          action: "TEAM_MEMBER_REMOVED",
          entity: "TenantUser",
          entityId: targetMembership.id,
        },
      });
    });

    return res.json({
      message: `${targetMembership.user.fullName} यांना टीममधून काढले गेले`,
      removedUserId: userId,
    });
  } catch (err) {
    console.error("Remove team member error:", err);
    return res.status(500).json({ message: "टीम सदस्य काढताना error आला", error: String(err) });
  }
});

app.delete("/weddings/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const access = await requireWeddingAccess(res, auth, req.params.id, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    await prisma.$transaction(async (tx) => {
      await tx.wedding.delete({
        where: { id: access.wedding.id },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "WEDDING_DELETED",
          entity: "Wedding",
          entityId: access.wedding.id,
        },
      });
    });

    return res.json({
      message: "Wedding यशस्वीरीत्या हटवले",
      deletedId: access.wedding.id,
    });
  } catch (err) {
    console.error("Delete wedding error:", err);
    return res.status(500).json({ message: "Wedding हटवताना error आला", error: String(err) });
  }
});

app.get("/audit-logs", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const queryTenantId = typeof req.query.tenantId === "string" ? req.query.tenantId : null;
    const queryWeddingId = typeof req.query.weddingId === "string" ? req.query.weddingId : null;
    const resolvedTenantId = queryTenantId || auth.tokenTenantId || "";

    const tenantAccess = await requireTenantAccess(res, auth, resolvedTenantId, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!tenantAccess) return;

    const logs = await prisma.auditLog.findMany({
      where: {
        tenantId: resolvedTenantId,
        ...(queryWeddingId ? { weddingId: queryWeddingId } : {}),
      },
      include: {
        actor: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
        wedding: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return res.json({
      tenantId: resolvedTenantId,
      count: logs.length,
      logs,
    });
  } catch (err) {
    console.error("Get audit logs error:", err);
    return res.status(500).json({ message: "Audit logs आणताना error आला", error: String(err) });
  }
});

// ==================== GUESTS ENDPOINTS ====================

app.get("/guests", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { tenantId, weddingId } = req.query;

    if (weddingId && typeof weddingId === "string" && weddingId !== "ALL") {
      const access = await requireWeddingAccess(res, auth, weddingId);
      if (!access) return;

      const guests = await prisma.guest.findMany({
        where: { weddingId: access.wedding.id },
        include: {
          wedding: {
            select: { id: true, title: true, slug: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({ count: guests.length, guests });
    }

    const resolvedTenantId = (typeof tenantId === "string" ? tenantId : null) || auth.tokenTenantId || "";
    const tenantAccess = await requireTenantAccess(res, auth, resolvedTenantId);
    if (!tenantAccess) return;

    const permittedWeddingIds = await getPermittedWeddingIds(
      auth.id,
      resolvedTenantId,
      tenantAccess.role
    );

    const guests = await prisma.guest.findMany({
      where: {
        wedding: {
          tenantId: resolvedTenantId,
          ...(permittedWeddingIds !== null ? { id: { in: permittedWeddingIds } } : {}),
        },
      },
      include: {
        wedding: {
          select: { id: true, title: true, slug: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ count: guests.length, guests });
  } catch (err) {
    console.error("Get guests error:", err);
    return res.status(500).json({ message: "Failed to load guests", error: String(err) });
  }
});

app.post("/guests", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { weddingId, fullName, email, phone, guestGroup, rsvpStatus, plusOnes, notes, dietaryReq } = req.body;

    if (!weddingId || !fullName || !String(fullName).trim()) {
      return res.status(400).json({ message: "Wedding ID and Guest Full Name are required" });
    }

    const access = await requireWeddingAccess(res, auth, String(weddingId));
    if (!access) return;

    const guest = await prisma.$transaction(async (tx) => {
      const created = await tx.guest.create({
        data: {
          weddingId: access.wedding.id,
          fullName: String(fullName).trim(),
          email: email ? String(email).trim() : null,
          phone: phone ? String(phone).trim() : null,
          guestGroup: guestGroup ? String(guestGroup).trim() : "General",
          rsvpStatus: rsvpStatus || "PENDING",
          plusOnes: typeof plusOnes === "number" ? plusOnes : Number(plusOnes) || 0,
          notes: notes ? String(notes).trim() : null,
          dietaryReq: dietaryReq ? String(dietaryReq).trim() : null,
        },
        include: {
          wedding: {
            select: { id: true, title: true, slug: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "GUEST_CREATED",
          entity: "Guest",
          entityId: created.id,
        },
      });

      return created;
    });

    return res.status(201).json({
      message: "Guest registered successfully",
      guest,
    });
  } catch (err) {
    console.error("Create guest error:", err);
    return res.status(500).json({ message: "Failed to create guest", error: String(err) });
  }
});

app.post("/guests/bulk", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { weddingId, guests } = req.body;

    if (!weddingId || !Array.isArray(guests) || guests.length === 0) {
      return res.status(400).json({ message: "Wedding ID and a non-empty guests list are required" });
    }

    const access = await requireWeddingAccess(res, auth, String(weddingId));
    if (!access) return;

    const validGuests = guests
      .filter((g: any) => g && g.fullName && String(g.fullName).trim())
      .map((g: any) => ({
        weddingId: access.wedding.id,
        fullName: String(g.fullName).trim(),
        email: g.email ? String(g.email).trim() : null,
        phone: g.phone ? String(g.phone).trim() : null,
        guestGroup: g.guestGroup ? String(g.guestGroup).trim() : "General",
        rsvpStatus: ["ATTENDING", "DECLINED", "PENDING"].includes(g.rsvpStatus?.toUpperCase())
          ? g.rsvpStatus.toUpperCase()
          : "PENDING",
        plusOnes: typeof g.plusOnes === "number" ? g.plusOnes : Number(g.plusOnes) || 0,
        notes: g.notes ? String(g.notes).trim() : null,
        dietaryReq: g.dietaryReq ? String(g.dietaryReq).trim() : null,
      }));

    if (validGuests.length === 0) {
      return res.status(400).json({ message: "No valid guests found to import" });
    }

    const created = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const item of validGuests) {
        const guestRec = await tx.guest.create({
          data: item,
          include: {
            wedding: {
              select: { id: true, title: true, slug: true },
            },
          },
        });
        results.push(guestRec);
      }

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "GUESTS_BULK_IMPORTED",
          entity: "Guest",
          entityId: `${results.length} guests`,
        },
      });

      return results;
    });

    return res.status(201).json({
      message: `Successfully imported ${created.length} guests`,
      count: created.length,
      guests: created,
    });
  } catch (err) {
    console.error("Bulk import guests error:", err);
    return res.status(500).json({ message: "Failed to import guests", error: String(err) });
  }
});

app.patch("/guests/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const guest = await prisma.guest.findUnique({
      where: { id: req.params.id },
      include: { wedding: true },
    });
    if (!guest) {
      return res.status(404).json({ message: "Guest not found" });
    }

    const access = await requireWeddingAccess(res, auth, guest.weddingId);
    if (!access) return;

    const { fullName, email, phone, guestGroup, rsvpStatus, plusOnes, notes, dietaryReq, weddingId } = req.body;

    if (weddingId !== undefined && weddingId !== guest.weddingId) {
      const targetAccess = await requireWeddingAccess(res, auth, String(weddingId));
      if (!targetAccess) return;
      if (targetAccess.tenantId !== access.tenantId) {
        return res.status(403).json({
          message: "Forbidden: Cannot move guest to a wedding in another tenant",
        });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.guest.update({
        where: { id: guest.id },
        data: {
          ...(fullName !== undefined ? { fullName: String(fullName).trim() } : {}),
          ...(email !== undefined ? { email: email ? String(email).trim() : null } : {}),
          ...(phone !== undefined ? { phone: phone ? String(phone).trim() : null } : {}),
          ...(guestGroup !== undefined ? { guestGroup: String(guestGroup).trim() } : {}),
          ...(rsvpStatus !== undefined ? { rsvpStatus } : {}),
          ...(plusOnes !== undefined ? { plusOnes: Number(plusOnes) || 0 } : {}),
          ...(notes !== undefined ? { notes: notes ? String(notes).trim() : null } : {}),
          ...(dietaryReq !== undefined ? { dietaryReq: dietaryReq ? String(dietaryReq).trim() : null } : {}),
          ...(weddingId !== undefined ? { weddingId } : {}),
        },
        include: {
          wedding: {
            select: { id: true, title: true, slug: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "GUEST_UPDATED",
          entity: "Guest",
          entityId: saved.id,
        },
      });

      return saved;
    });

    return res.json({
      message: "Guest details updated successfully",
      guest: updated,
    });
  } catch (err) {
    console.error("Update guest error:", err);
    return res.status(500).json({ message: "Failed to update guest", error: String(err) });
  }
});

app.delete("/guests/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const guest = await prisma.guest.findUnique({
      where: { id: req.params.id },
      include: { wedding: true },
    });
    if (!guest) {
      return res.status(404).json({ message: "Guest not found" });
    }

    const access = await requireWeddingAccess(res, auth, guest.weddingId, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    await prisma.$transaction(async (tx) => {
      await tx.guest.delete({
        where: { id: guest.id },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "GUEST_DELETED",
          entity: "Guest",
          entityId: guest.id,
        },
      });
    });

    return res.json({ message: "Guest removed from roster successfully" });
  } catch (err) {
    console.error("Delete guest error:", err);
    return res.status(500).json({ message: "Failed to delete guest", error: String(err) });
  }
});

// ==========================================
// EVENTS & TIMELINES ENDPOINTS
// ==========================================

app.get("/events", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const queryTenantId = req.query.tenantId as string | undefined;
    const weddingId = req.query.weddingId as string | undefined;
    const eventType = req.query.eventType as string | undefined;

    if (weddingId && weddingId !== "ALL") {
      const access = await requireWeddingAccess(res, auth, weddingId);
      if (!access) return;

      const whereClause: any = { weddingId: access.wedding.id };
      if (eventType && eventType !== "ALL") {
        whereClause.eventType = eventType;
      }

      const events = await prisma.event.findMany({
        where: whereClause,
        include: {
          wedding: {
            select: { id: true, title: true, slug: true },
          },
        },
        orderBy: [{ eventDate: "asc" }, { startTime: "asc" }, { createdAt: "asc" }],
      });

      return res.json({ count: events.length, events });
    }

    const resolvedTenantId = queryTenantId || auth.tokenTenantId || "";
    const tenantAccess = await requireTenantAccess(res, auth, resolvedTenantId);
    if (!tenantAccess) return;

    const permittedWeddingIds = await getPermittedWeddingIds(
      auth.id,
      resolvedTenantId,
      tenantAccess.role
    );

    const whereClause: any = {
      wedding: {
        tenantId: resolvedTenantId,
      },
    };

    if (permittedWeddingIds !== null) {
      whereClause.weddingId = { in: permittedWeddingIds };
    }

    if (eventType && eventType !== "ALL") {
      whereClause.eventType = eventType;
    }

    const events = await prisma.event.findMany({
      where: whereClause,
      include: {
        wedding: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
      orderBy: [
        { eventDate: "asc" },
        { startTime: "asc" },
        { createdAt: "asc" },
      ],
    });

    return res.json({
      count: events.length,
      events,
    });
  } catch (err) {
    console.error("List events error:", err);
    return res.status(500).json({ message: "Failed to list events", error: String(err) });
  }
});

app.post("/events", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { weddingId, name, eventType, eventDate, startTime, endTime, venue, address, description, isCompleted } = req.body;

    if (!weddingId || !name || !eventDate) {
      return res.status(400).json({ message: "Wedding, event name, and event date are required" });
    }

    const access = await requireWeddingAccess(res, auth, String(weddingId), [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const created = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          weddingId: access.wedding.id,
          name: String(name).trim(),
          eventType: eventType || "OTHER",
          eventDate: new Date(eventDate),
          startTime: startTime ? String(startTime).trim() : null,
          endTime: endTime ? String(endTime).trim() : null,
          venue: venue ? String(venue).trim() : null,
          address: address ? String(address).trim() : null,
          description: description ? String(description).trim() : null,
          isCompleted: Boolean(isCompleted),
        },
        include: {
          wedding: {
            select: { id: true, title: true, slug: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "EVENT_CREATED",
          entity: "Event",
          entityId: event.id,
        },
      });

      return event;
    });

    return res.status(201).json({
      message: "Event scheduled successfully",
      event: created,
    });
  } catch (err) {
    console.error("Create event error:", err);
    return res.status(500).json({ message: "Failed to create event", error: String(err) });
  }
});

app.patch("/events/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: { wedding: true },
    });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const access = await requireWeddingAccess(res, auth, event.weddingId, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    const { name, eventType, eventDate, startTime, endTime, venue, address, description, isCompleted, weddingId } = req.body;

    if (weddingId !== undefined && weddingId !== event.weddingId) {
      const targetAccess = await requireWeddingAccess(res, auth, String(weddingId), [
        "OWNER",
        "SUPER_ADMIN",
      ]);
      if (!targetAccess) return;
      if (targetAccess.tenantId !== access.tenantId) {
        return res.status(403).json({
          message: "Forbidden: Cannot move event to a wedding in another tenant",
        });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.event.update({
        where: { id: event.id },
        data: {
          ...(name !== undefined ? { name: String(name).trim() } : {}),
          ...(eventType !== undefined ? { eventType } : {}),
          ...(eventDate !== undefined ? { eventDate: new Date(eventDate) } : {}),
          ...(startTime !== undefined ? { startTime: startTime ? String(startTime).trim() : null } : {}),
          ...(endTime !== undefined ? { endTime: endTime ? String(endTime).trim() : null } : {}),
          ...(venue !== undefined ? { venue: venue ? String(venue).trim() : null } : {}),
          ...(address !== undefined ? { address: address ? String(address).trim() : null } : {}),
          ...(description !== undefined ? { description: description ? String(description).trim() : null } : {}),
          ...(isCompleted !== undefined ? { isCompleted: Boolean(isCompleted) } : {}),
          ...(weddingId !== undefined ? { weddingId } : {}),
        },
        include: {
          wedding: {
            select: { id: true, title: true, slug: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "EVENT_UPDATED",
          entity: "Event",
          entityId: saved.id,
        },
      });

      return saved;
    });

    return res.json({
      message: "Event updated successfully",
      event: updated,
    });
  } catch (err) {
    console.error("Update event error:", err);
    return res.status(500).json({ message: "Failed to update event", error: String(err) });
  }
});

app.delete("/events/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: { wedding: true },
    });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const access = await requireWeddingAccess(res, auth, event.weddingId, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    await prisma.$transaction(async (tx) => {
      await tx.event.delete({
        where: { id: event.id },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "EVENT_DELETED",
          entity: "Event",
          entityId: event.id,
        },
      });
    });

    return res.json({ message: "Event removed successfully" });
  } catch (err) {
    console.error("Delete event error:", err);
    return res.status(500).json({ message: "Failed to delete event", error: String(err) });
  }
});

// ==========================================
// INVITATION CAMPAIGNS ENDPOINTS
// ==========================================

const VALID_INVITATION_CHANNELS = ["EMAIL", "WHATSAPP", "SMS"] as const;
const VALID_CAMPAIGN_STATUSES = ["DRAFT", "SCHEDULED", "SENT"] as const;

type InvitationChannelValue = (typeof VALID_INVITATION_CHANNELS)[number];
type CampaignStatusValue = (typeof VALID_CAMPAIGN_STATUSES)[number];

async function countMatchingGuests(
  db: Pick<typeof prisma, "guest">,
  weddingId: string,
  targetGroup: string
): Promise<number> {
  const cleanGroup = targetGroup.trim();
  if (!cleanGroup || cleanGroup.toUpperCase() === "ALL") {
    return db.guest.count({ where: { weddingId } });
  }
  return db.guest.count({ where: { weddingId, guestGroup: cleanGroup } });
}

app.get("/invitations", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const queryTenantId = typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    const weddingId = typeof req.query.weddingId === "string" ? req.query.weddingId : undefined;

    if (weddingId && weddingId !== "ALL") {
      const access = await requireWeddingAccess(res, auth, weddingId);
      if (!access) return;

      const campaigns = await prisma.invitationCampaign.findMany({
        where: { weddingId: access.wedding.id },
        include: {
          wedding: {
            select: {
              id: true,
              title: true,
              slug: true,
              brideName: true,
              groomName: true,
              weddingDate: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const enriched = await Promise.all(
        campaigns.map(async (c) => ({
          ...c,
          matchingGuestCount: await countMatchingGuests(prisma, c.weddingId, c.targetGroup),
        }))
      );

      return res.json({
        tenantId: access.tenantId,
        count: enriched.length,
        campaigns: enriched,
      });
    }

    const resolvedTenantId = queryTenantId || auth.tokenTenantId || "";
    const tenantAccess = await requireTenantAccess(res, auth, resolvedTenantId);
    if (!tenantAccess) return;

    const permittedWeddingIds = await getPermittedWeddingIds(
      auth.id,
      resolvedTenantId,
      tenantAccess.role
    );

    const campaigns = await prisma.invitationCampaign.findMany({
      where: {
        tenantId: resolvedTenantId,
        ...(permittedWeddingIds !== null ? { weddingId: { in: permittedWeddingIds } } : {}),
      },
      include: {
        wedding: {
          select: {
            id: true,
            title: true,
            slug: true,
            brideName: true,
            groomName: true,
            weddingDate: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const enriched = await Promise.all(
      campaigns.map(async (c) => ({
        ...c,
        matchingGuestCount: await countMatchingGuests(prisma, c.weddingId, c.targetGroup),
      }))
    );

    return res.json({
      tenantId: resolvedTenantId,
      count: enriched.length,
      campaigns: enriched,
    });
  } catch (err) {
    console.error("List invitations error:", err);
    return res.status(500).json({ message: "Failed to load invitation campaigns", error: String(err) });
  }
});

app.post("/invitations", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const { weddingId, title, channel, subject, message, targetGroup, status, scheduledAt } =
      req.body ?? {};

    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanMessage = typeof message === "string" ? message.trim() : "";

    if (!weddingId || !cleanTitle || !cleanMessage) {
      return res.status(400).json({
        message: "Wedding ID, campaign title, and invitation message are required",
      });
    }
    if (cleanTitle.length > 191) {
      return res.status(400).json({ message: "Campaign title must be 191 characters or fewer" });
    }

    const access = await requireWeddingAccess(res, auth, String(weddingId), undefined, {
      requireCanMessage: true,
    });
    if (!access) return;

    const channelUpper = String(channel || "EMAIL").trim().toUpperCase();
    if (!VALID_INVITATION_CHANNELS.includes(channelUpper as InvitationChannelValue)) {
      return res.status(400).json({ message: "Invalid channel. Expected EMAIL, WHATSAPP, or SMS" });
    }

    const statusUpper = String(status || "DRAFT").trim().toUpperCase();
    if (!VALID_CAMPAIGN_STATUSES.includes(statusUpper as CampaignStatusValue)) {
      return res.status(400).json({ message: "Invalid status. Expected DRAFT, SCHEDULED, or SENT" });
    }

    let parsedScheduledAt: Date | null = null;
    if (scheduledAt) {
      const d = new Date(scheduledAt);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({ message: "Invalid scheduledAt date" });
      }
      parsedScheduledAt = d;
    }

    const cleanTargetGroup =
      typeof targetGroup === "string" && targetGroup.trim() ? targetGroup.trim().slice(0, 191) : "ALL";
    const cleanSubject =
      typeof subject === "string" && subject.trim() ? subject.trim().slice(0, 191) : null;

    const result = await prisma.$transaction(async (tx) => {
      const matchingGuestCount = await countMatchingGuests(tx, access.wedding.id, cleanTargetGroup);
      const isSendingNow = statusUpper === "SENT";

      const created = await tx.invitationCampaign.create({
        data: {
          tenantId: access.tenantId,
          weddingId: access.wedding.id,
          title: cleanTitle,
          channel: channelUpper as InvitationChannelValue,
          subject: cleanSubject,
          message: cleanMessage,
          targetGroup: cleanTargetGroup,
          status: statusUpper as CampaignStatusValue,
          sentCount: isSendingNow ? matchingGuestCount : 0,
          openedCount: 0,
          scheduledAt: parsedScheduledAt,
          sentAt: isSendingNow ? new Date() : null,
        },
        include: {
          wedding: {
            select: {
              id: true,
              title: true,
              slug: true,
              brideName: true,
              groomName: true,
              weddingDate: true,
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: isSendingNow ? "INVITATION_CREATED_AND_SENT" : "INVITATION_CREATED",
          entity: "InvitationCampaign",
          entityId: created.id,
        },
      });

      return { ...created, matchingGuestCount };
    });

    return res.status(201).json({
      message:
        result.status === "SENT"
          ? `Invitation campaign "${result.title}" sent to ${result.sentCount} matching guest(s)`
          : `Invitation campaign "${result.title}" saved`,
      campaign: result,
    });
  } catch (err) {
    console.error("Create invitation error:", err);
    return res.status(500).json({ message: "Failed to create invitation campaign", error: String(err) });
  }
});

app.patch("/invitations/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const existing = await prisma.invitationCampaign.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      return res.status(404).json({ message: "Invitation campaign not found" });
    }

    const access = await requireWeddingAccess(res, auth, existing.weddingId, undefined, {
      requireCanMessage: true,
    });
    if (!access) return;

    const {
      weddingId,
      title,
      channel,
      subject,
      message,
      targetGroup,
      status,
      scheduledAt,
      openedCount,
      sendNow,
    } = req.body ?? {};

    let nextWeddingId = existing.weddingId;
    if (weddingId !== undefined && weddingId !== existing.weddingId) {
      const targetAccess = await requireWeddingAccess(res, auth, String(weddingId), undefined, {
        requireCanMessage: true,
      });
      if (!targetAccess) return;
      if (targetAccess.tenantId !== access.tenantId) {
        return res.status(403).json({
          message: "Forbidden: Invalid weddingId for this tenant",
        });
      }
      nextWeddingId = targetAccess.wedding.id;
    }

    let nextChannel: InvitationChannelValue | undefined;
    if (channel !== undefined) {
      const channelUpper = String(channel).trim().toUpperCase();
      if (!VALID_INVITATION_CHANNELS.includes(channelUpper as InvitationChannelValue)) {
        return res.status(400).json({ message: "Invalid channel. Expected EMAIL, WHATSAPP, or SMS" });
      }
      nextChannel = channelUpper as InvitationChannelValue;
    }

    let nextStatus: CampaignStatusValue = existing.status;
    if (sendNow === true) {
      nextStatus = "SENT";
    } else if (status !== undefined) {
      const statusUpper = String(status).trim().toUpperCase();
      if (!VALID_CAMPAIGN_STATUSES.includes(statusUpper as CampaignStatusValue)) {
        return res.status(400).json({ message: "Invalid status. Expected DRAFT, SCHEDULED, or SENT" });
      }
      nextStatus = statusUpper as CampaignStatusValue;
    }

    let parsedScheduledAt: Date | null | undefined = undefined;
    if (scheduledAt !== undefined) {
      if (scheduledAt === null || scheduledAt === "") {
        parsedScheduledAt = null;
      } else {
        const d = new Date(scheduledAt);
        if (Number.isNaN(d.getTime())) {
          return res.status(400).json({ message: "Invalid scheduledAt date" });
        }
        parsedScheduledAt = d;
      }
    }

    const nextTargetGroup =
      targetGroup !== undefined
        ? String(targetGroup).trim().slice(0, 191) || "ALL"
        : existing.targetGroup;

    const cleanTitle = title !== undefined ? String(title).trim() : undefined;
    if (cleanTitle !== undefined && (!cleanTitle || cleanTitle.length > 191)) {
      return res.status(400).json({ message: "Campaign title must be between 1 and 191 characters" });
    }

    const cleanMessage = message !== undefined ? String(message).trim() : undefined;
    if (cleanMessage !== undefined && !cleanMessage) {
      return res.status(400).json({ message: "Invitation message cannot be empty" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const matchingGuestCount = await countMatchingGuests(tx, nextWeddingId, nextTargetGroup);
      const isSending = nextStatus === "SENT";

      const updated = await tx.invitationCampaign.update({
        where: { id: existing.id },
        data: {
          ...(nextWeddingId !== existing.weddingId ? { weddingId: nextWeddingId } : {}),
          ...(cleanTitle !== undefined ? { title: cleanTitle } : {}),
          ...(nextChannel !== undefined ? { channel: nextChannel } : {}),
          ...(subject !== undefined
            ? { subject: subject ? String(subject).trim().slice(0, 191) : null }
            : {}),
          ...(cleanMessage !== undefined ? { message: cleanMessage } : {}),
          ...(targetGroup !== undefined ? { targetGroup: nextTargetGroup } : {}),
          status: nextStatus,
          ...(isSending ? { sentCount: matchingGuestCount, sentAt: existing.sentAt ?? new Date() } : {}),
          ...(openedCount !== undefined
            ? { openedCount: Math.max(0, Math.floor(Number(openedCount) || 0)) }
            : {}),
          ...(parsedScheduledAt !== undefined ? { scheduledAt: parsedScheduledAt } : {}),
        },
        include: {
          wedding: {
            select: {
              id: true,
              title: true,
              slug: true,
              brideName: true,
              groomName: true,
              weddingDate: true,
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: isSending && existing.status !== "SENT" ? "INVITATION_SENT" : "INVITATION_UPDATED",
          entity: "InvitationCampaign",
          entityId: updated.id,
        },
      });

      return { ...updated, matchingGuestCount };
    });

    return res.json({
      message:
        result.status === "SENT" && existing.status !== "SENT"
          ? `Invitation campaign "${result.title}" sent to ${result.sentCount} matching guest(s)`
          : `Invitation campaign "${result.title}" updated`,
      campaign: result,
    });
  } catch (err) {
    console.error("Update invitation error:", err);
    return res.status(500).json({ message: "Failed to update invitation campaign", error: String(err) });
  }
});

app.delete("/invitations/:id", async (req, res) => {
  try {
    const auth = await requireAuth(req, res, JWT_SECRET);
    if (!auth) return;

    const existing = await prisma.invitationCampaign.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      return res.status(404).json({ message: "Invitation campaign not found" });
    }

    const access = await requireWeddingAccess(res, auth, existing.weddingId, [
      "OWNER",
      "SUPER_ADMIN",
    ]);
    if (!access) return;

    await prisma.$transaction(async (tx) => {
      await tx.invitationCampaign.delete({
        where: { id: existing.id },
      });

      await tx.auditLog.create({
        data: {
          tenantId: access.tenantId,
          actorId: auth.id,
          action: "INVITATION_DELETED",
          entity: "InvitationCampaign",
          entityId: existing.id,
        },
      });
    });

    return res.json({ message: "Invitation campaign deleted successfully" });
  } catch (err) {
    console.error("Delete invitation error:", err);
    return res.status(500).json({ message: "Failed to delete invitation campaign", error: String(err) });
  }
});

// ==========================================
// PUBLIC WEDDING WEBSITE ENDPOINTS (NO AUTH)
// ==========================================

const PUBLIC_EVENT_SELECT = {
  id: true,
  name: true,
  eventType: true,
  eventDate: true,
  startTime: true,
  endTime: true,
  venue: true,
  address: true,
  description: true,
} as const;

app.get("/public/weddings/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").trim();
    if (!slug) {
      return res.status(400).json({ message: "Wedding slug is required" });
    }

    const wedding = await prisma.wedding.findUnique({
      where: { slug },
      select: {
        title: true,
        slug: true,
        brideName: true,
        groomName: true,
        bridePhoto: true,
        groomPhoto: true,
        brideFamily: true,
        groomFamily: true,
        weddingDate: true,
        weddingEndDate: true,
        description: true,
        status: true,
        coverImage: true,
        venueName: true,
        venueAddress: true,
        primaryContactName: true,
        primaryContactPhone: true,
        primaryContactEmail: true,
        theme: true,
        primaryColor: true,
        secondaryColor: true,
        fontFamily: true,
        logoUrl: true,
        privacyMode: true,
        tenant: {
          select: {
            name: true,
            logoUrl: true,
            brandTagline: true,
          },
        },
        events: {
          select: PUBLIC_EVENT_SELECT,
          orderBy: [{ eventDate: "asc" }, { startTime: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    if (!wedding || wedding.status === "ARCHIVED") {
      return res.status(404).json({ message: "Public wedding not found" });
    }

    if (wedding.privacyMode === "PRIVATE") {
      return res.status(403).json({ message: "This wedding celebration is private" });
    }

    return res.json({
      wedding: {
        title: wedding.title,
        slug: wedding.slug,
        brideName: wedding.brideName,
        groomName: wedding.groomName,
        bridePhoto: wedding.bridePhoto,
        groomPhoto: wedding.groomPhoto,
        brideFamily: wedding.brideFamily,
        groomFamily: wedding.groomFamily,
        weddingDate: wedding.weddingDate,
        weddingEndDate: wedding.weddingEndDate,
        description: wedding.description,
        status: wedding.status,
        coverImage: wedding.coverImage,
        venue: wedding.venueName,
        venueName: wedding.venueName,
        venueLocation: wedding.venueAddress,
        venueAddress: wedding.venueAddress,
        primaryContactName: wedding.primaryContactName,
        primaryContactPhone: wedding.primaryContactPhone,
        primaryContactEmail: wedding.primaryContactEmail,
        theme: wedding.theme,
        primaryColor: wedding.primaryColor,
        secondaryColor: wedding.secondaryColor,
        fontFamily: wedding.fontFamily,
        logoUrl: wedding.logoUrl || wedding.tenant?.logoUrl || null,
        organizationName: wedding.tenant?.name || null,
        organizationTagline: wedding.tenant?.brandTagline || null,
        events: wedding.events,
      },
    });
  } catch (err) {
    console.error("Get public wedding error:", err);
    return res.status(500).json({ message: "Failed to load public wedding", error: String(err) });
  }
});

app.post("/public/weddings/:slug/rsvp", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").trim();
    if (!slug) {
      return res.status(400).json({ message: "Wedding slug is required" });
    }

    const wedding = await prisma.wedding.findUnique({
      where: { slug },
      select: {
        id: true,
        tenantId: true,
        status: true,
        privacyMode: true,
      },
    });

    if (!wedding || wedding.status === "ARCHIVED") {
      return res.status(404).json({ message: "Wedding not found" });
    }

    if (wedding.privacyMode === "PRIVATE") {
      return res.status(403).json({ message: "RSVPs are disabled for private weddings" });
    }

    const {
      fullName,
      email,
      phone,
      attending,
      rsvpStatus: rawRsvpStatus,
      guestsCount,
      plusOnes: rawPlusOnes,
      dietary,
      dietaryReq,
      message,
      notes,
    } = req.body ?? {};

    const cleanName = typeof fullName === "string" ? fullName.trim() : "";
    if (!cleanName) {
      return res.status(400).json({ message: "Guest full name is required" });
    }
    if (cleanName.length > 191) {
      return res.status(400).json({ message: "Full name must be 191 characters or fewer" });
    }

    const cleanEmail = typeof email === "string" && email.trim() ? email.trim() : null;
    if (cleanEmail && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 191)) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }

    const cleanPhone = typeof phone === "string" && phone.trim() ? phone.trim().slice(0, 50) : null;

    const statusInput = String(rawRsvpStatus ?? attending ?? "YES").trim().toUpperCase();
    let mappedRsvpStatus: "ATTENDING" | "DECLINED";
    if (statusInput === "YES" || statusInput === "ATTENDING") {
      mappedRsvpStatus = "ATTENDING";
    } else if (statusInput === "NO" || statusInput === "DECLINED") {
      mappedRsvpStatus = "DECLINED";
    } else {
      return res.status(400).json({ message: "Invalid attendance status" });
    }

    let plusOnes = 0;
    if (mappedRsvpStatus === "ATTENDING") {
      if (rawPlusOnes !== undefined && rawPlusOnes !== null && rawPlusOnes !== "") {
        const parsedPlus = Number(rawPlusOnes);
        if (!Number.isFinite(parsedPlus) || parsedPlus < 0 || parsedPlus > 20) {
          return res.status(400).json({ message: "Invalid plus-one guest count" });
        }
        plusOnes = Math.floor(parsedPlus);
      } else if (guestsCount !== undefined && guestsCount !== null && guestsCount !== "") {
        const parsedCount = Number(guestsCount);
        if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 20) {
          return res.status(400).json({ message: "Guest count must be between 1 and 20" });
        }
        plusOnes = Math.max(0, Math.floor(parsedCount) - 1);
      }
    }

    const rawDietary = typeof (dietaryReq ?? dietary) === "string" ? String(dietaryReq ?? dietary).trim() : "";
    const cleanDietary = rawDietary ? rawDietary.slice(0, 191) : null;

    const rawNotes = typeof (notes ?? message) === "string" ? String(notes ?? message).trim() : "";
    const cleanNotes = rawNotes ? rawNotes.slice(0, 191) : null;

    const createdGuest = await prisma.$transaction(async (tx) => {
      const guest = await tx.guest.create({
        data: {
          weddingId: wedding.id,
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          guestGroup: "Public RSVP",
          rsvpStatus: mappedRsvpStatus,
          plusOnes,
          dietaryReq: cleanDietary,
          notes: cleanNotes,
        },
        select: {
          id: true,
          fullName: true,
          rsvpStatus: true,
          plusOnes: true,
          dietaryReq: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: wedding.tenantId,
          actorId: null,
          action: "PUBLIC_RSVP_SUBMITTED",
          entity: "Guest",
          entityId: guest.id,
        },
      });

      return guest;
    });

    return res.status(201).json({
      message: "RSVP recorded successfully",
      rsvp: createdGuest,
    });
  } catch (err) {
    console.error("Submit public RSVP error:", err);
    return res.status(500).json({ message: "Failed to save RSVP", error: String(err) });
  }
});

// ==========================================
// SUPER ADMIN PLATFORM ENDPOINTS
// ==========================================

app.get("/admin/overview", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const [
      tenantCount,
      userCount,
      weddingCount,
      guestCount,
      eventCount,
      campaignCount,
      attendingCount,
      pendingCount,
      declinedCount,
      tenants,
      recentLogs,
      config,
    ] = await Promise.all([
      prisma.tenant.count(),
      prisma.user.count(),
      prisma.wedding.count(),
      prisma.guest.count(),
      prisma.event.count(),
      prisma.invitationCampaign.count(),
      prisma.guest.count({ where: { rsvpStatus: "ATTENDING" } }),
      prisma.guest.count({ where: { rsvpStatus: "PENDING" } }),
      prisma.guest.count({ where: { rsvpStatus: "DECLINED" } }),
      prisma.tenant.findMany({
        include: {
          _count: {
            select: {
              weddings: true,
              tenantUsers: true,
              invitations: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.auditLog.findMany({
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
          tenant: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.platformConfig.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default" },
      }),
    ]);

    return res.json({
      analytics: {
        tenantCount,
        userCount,
        weddingCount,
        guestCount,
        eventCount,
        campaignCount,
        rsvpBreakdown: {
          attending: attendingCount,
          pending: pendingCount,
          declined: declinedCount,
        },
        activeTenants: tenants.filter((t) => t.subscriptionStatus === "ACTIVE").length,
        suspendedTenants: tenants.filter((t) => t.subscriptionStatus === "SUSPENDED").length,
      },
      tenants: tenants.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        contactEmail: t.contactEmail,
        contactPhone: t.contactPhone,
        planTier: t.planTier,
        subscriptionStatus: t.subscriptionStatus,
        maxWeddings: t.maxWeddings,
        maxGuestsPerWedding: t.maxGuestsPerWedding,
        supportNotes: t.supportNotes,
        createdAt: t.createdAt,
        usage: {
          weddings: t._count.weddings,
          users: t._count.tenantUsers,
          campaigns: t._count.invitations,
        },
      })),
      recentLogs,
      config,
    });
  } catch (err) {
    console.error("Admin overview error:", err);
    return res.status(500).json({ message: "Failed to load admin overview", error: String(err) });
  }
});

app.get("/admin/tenants", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const tenants = await prisma.tenant.findMany({
      include: {
        _count: {
          select: { weddings: true, tenantUsers: true, invitations: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      tenants: tenants.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        contactEmail: t.contactEmail,
        contactPhone: t.contactPhone,
        planTier: t.planTier,
        subscriptionStatus: t.subscriptionStatus,
        maxWeddings: t.maxWeddings,
        maxGuestsPerWedding: t.maxGuestsPerWedding,
        supportNotes: t.supportNotes,
        createdAt: t.createdAt,
        usage: {
          weddings: t._count.weddings,
          users: t._count.tenantUsers,
          campaigns: t._count.invitations,
        },
      })),
    });
  } catch (err) {
    console.error("Admin list tenants error:", err);
    return res.status(500).json({ message: "Failed to list tenants", error: String(err) });
  }
});

app.patch("/admin/tenants/:id", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const existing = await prisma.tenant.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    const { planTier, subscriptionStatus, maxWeddings, maxGuestsPerWedding, supportNotes } = req.body ?? {};

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.tenant.update({
        where: { id: existing.id },
        data: {
          ...(planTier !== undefined ? { planTier: String(planTier).trim().toUpperCase() } : {}),
          ...(subscriptionStatus !== undefined
            ? { subscriptionStatus: String(subscriptionStatus).trim().toUpperCase() }
            : {}),
          ...(maxWeddings !== undefined ? { maxWeddings: Math.max(1, Number(maxWeddings) || 1) } : {}),
          ...(maxGuestsPerWedding !== undefined
            ? { maxGuestsPerWedding: Math.max(10, Number(maxGuestsPerWedding) || 10) }
            : {}),
          ...(supportNotes !== undefined
            ? { supportNotes: supportNotes ? String(supportNotes).trim() : null }
            : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: existing.id,
          actorId: admin.id,
          action: "SUPER_ADMIN_TENANT_SUBSCRIPTION_UPDATED",
          entity: "Tenant",
          entityId: saved.id,
        },
      });

      return saved;
    });

    return res.json({
      message: `Subscription settings updated for "${updated.name}"`,
      tenant: updated,
    });
  } catch (err) {
    console.error("Admin update tenant error:", err);
    return res.status(500).json({ message: "Failed to update tenant subscription", error: String(err) });
  }
});

app.get("/admin/users", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        isPlatformAdmin: true,
        createdAt: true,
        tenantUsers: {
          include: {
            tenant: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ users });
  } catch (err) {
    console.error("Admin list users error:", err);
    return res.status(500).json({ message: "Failed to list platform users", error: String(err) });
  }
});

app.patch("/admin/users/:id", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) {
      return res.status(404).json({ message: "User not found" });
    }

    if (target.id === admin.id && req.body?.isActive === false) {
      return res.status(400).json({ message: "You cannot deactivate your own Super Admin account" });
    }

    const { isActive, isPlatformAdmin } = req.body ?? {};
    const updated = await prisma.user.update({
      where: { id: target.id },
      data: {
        ...(typeof isActive === "boolean" ? { isActive } : {}),
        ...(typeof isPlatformAdmin === "boolean" ? { isPlatformAdmin } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        isPlatformAdmin: true,
      },
    });

    return res.json({
      message: `User "${updated.fullName}" updated`,
      user: updated,
    });
  } catch (err) {
    console.error("Admin update user error:", err);
    return res.status(500).json({ message: "Failed to update user", error: String(err) });
  }
});

app.get("/admin/config", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const config = await prisma.platformConfig.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });

    return res.json({ config });
  } catch (err) {
    console.error("Admin get config error:", err);
    return res.status(500).json({ message: "Failed to fetch platform config", error: String(err) });
  }
});

app.patch("/admin/config", async (req, res) => {
  try {
    const admin = await requireSuperAdmin(req, res, JWT_SECRET);
    if (!admin) return;

    const {
      platformName,
      maintenanceMode,
      allowSelfRegistration,
      defaultPlanTier,
      supportEmail,
      announcementBanner,
    } = req.body ?? {};

    const cleanSupportEmail =
      typeof supportEmail === "string" && supportEmail.trim() ? supportEmail.trim() : undefined;
    const cleanPlatformName =
      typeof platformName === "string" && platformName.trim() ? platformName.trim() : undefined;

    const config = await prisma.platformConfig.upsert({
      where: { id: "default" },
      update: {
        ...(cleanPlatformName !== undefined ? { platformName: cleanPlatformName } : {}),
        ...(typeof maintenanceMode === "boolean" ? { maintenanceMode } : {}),
        ...(typeof allowSelfRegistration === "boolean" ? { allowSelfRegistration } : {}),
        ...(defaultPlanTier !== undefined ? { defaultPlanTier: String(defaultPlanTier).trim().toUpperCase() } : {}),
        ...(cleanSupportEmail !== undefined ? { supportEmail: cleanSupportEmail } : {}),
        ...(announcementBanner !== undefined
          ? { announcementBanner: announcementBanner ? String(announcementBanner).trim() : null }
          : {}),
      },
      create: {
        id: "default",
        platformName: cleanPlatformName ?? "AURA Wedding SaaS OS",
        maintenanceMode: typeof maintenanceMode === "boolean" ? maintenanceMode : false,
        allowSelfRegistration: typeof allowSelfRegistration === "boolean" ? allowSelfRegistration : true,
        defaultPlanTier: defaultPlanTier ? String(defaultPlanTier).trim().toUpperCase() : "STARTER",
        supportEmail: cleanSupportEmail ?? "support@aura-weddings.local",
        announcementBanner: announcementBanner ? String(announcementBanner).trim() : null,
      },
    });

    return res.json({
      message: "Platform configuration updated successfully",
      config,
    });
  } catch (err) {
    console.error("Admin update config error:", err);
    return res.status(500).json({ message: "Failed to update platform config", error: String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});