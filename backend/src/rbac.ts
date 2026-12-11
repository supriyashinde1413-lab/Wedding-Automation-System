import type express from "express";
import jwt from "jsonwebtoken";
import { prisma } from "./prisma";
import type { TenantRole } from "../generated/prisma/client";

export type EffectiveRole = "SUPER_ADMIN" | "OWNER" | "COORDINATOR";

export interface AuthTokenPayload {
  userId: string;
  email: string;
  tenantId: string | null;
  tokenVersion: number;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  isPlatformAdmin: boolean;
  tokenTenantId: string | null;
}

export interface TenantAccess {
  tenantId: string;
  role: EffectiveRole;
  isSuperAdmin: boolean;
}

export interface WeddingAccess extends TenantAccess {
  wedding: {
    id: string;
    tenantId: string;
    title: string;
    slug: string;
  };
  canMessage: boolean;
}

export function getAuthContext(
  req: express.Request,
  jwtSecret: string
): AuthTokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  try {
    const rawToken = authHeader.slice(7).trim();
    const decoded = jwt.verify(rawToken, jwtSecret) as jwt.JwtPayload &
      Partial<AuthTokenPayload>;
    if (
      !decoded?.userId ||
      !decoded?.email ||
      typeof decoded.tokenVersion !== "number" ||
      !Number.isInteger(decoded.tokenVersion) ||
      decoded.tokenVersion < 0
    ) {
      return null;
    }
    return {
      userId: decoded.userId,
      email: decoded.email,
      tenantId: decoded.tenantId ?? null,
      tokenVersion: decoded.tokenVersion,
    };
  } catch {
    return null;
  }
}

/**
 * Verifies Bearer JWT and loads active user identity from the database.
 * Returns null after sending 401/403 if unauthenticated or deactivated.
 */
export async function requireAuth(
  req: express.Request,
  res: express.Response,
  jwtSecret: string
): Promise<AuthUser | null> {
  const tokenCtx = getAuthContext(req, jwtSecret);
  if (!tokenCtx) {
    res.status(401).json({ message: "Unauthorized: वैध Bearer token आवश्यक आहे" });
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: tokenCtx.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      isActive: true,
      isPlatformAdmin: true,
      tokenVersion: true,
    },
  });

  if (!user) {
    res.status(401).json({ message: "Unauthorized: User account not found" });
    return null;
  }

  if (user.tokenVersion !== tokenCtx.tokenVersion) {
    res.status(401).json({ message: "Unauthorized: Token has been revoked or expired" });
    return null;
  }

  if (!user.isActive) {
    res.status(403).json({ message: "Forbidden: Your account has been deactivated" });
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    isActive: user.isActive,
    isPlatformAdmin: Boolean(user.isPlatformAdmin),
    tokenTenantId: tokenCtx.tenantId,
  };
}

/**
 * Resolves a non-platform-admin user's tenant role using least privilege.
 * Any legacy TenantUser SUPER_ADMIN row without User.isPlatformAdmin is downgraded to COORDINATOR.
 */
export function resolveNonAdminTenantRole(role: TenantRole): EffectiveRole {
  return role === "OWNER" ? "OWNER" : "COORDINATOR";
}

/**
 * Enforces platform-level SUPER_ADMIN access.
 */
export async function requireSuperAdmin(
  req: express.Request,
  res: express.Response,
  jwtSecret: string
): Promise<AuthUser | null> {
  const authUser = await requireAuth(req, res, jwtSecret);
  if (!authUser) return null;

  if (!authUser.isPlatformAdmin) {
    res.status(403).json({
      message: "Forbidden: Super Admin access required",
    });
    return null;
  }

  return authUser;
}

/**
 * Verifies tenant membership and optional role allowlist.
 * Super Admins may inspect/manage any valid tenant.
 */
export async function requireTenantAccess(
  res: express.Response,
  authUser: AuthUser,
  tenantId: string,
  allowedRoles?: EffectiveRole[]
): Promise<TenantAccess | null> {
  if (!tenantId) {
    res.status(400).json({ message: "tenantId is required" });
    return null;
  }

  if (authUser.isPlatformAdmin) {
    const tenantExists = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true },
    });
    if (!tenantExists) {
      res.status(404).json({ message: "Tenant not found" });
      return null;
    }
    return { tenantId, role: "SUPER_ADMIN", isSuperAdmin: true };
  }

  const membership = await prisma.tenantUser.findUnique({
    where: {
      tenantId_userId: {
        tenantId,
        userId: authUser.id,
      },
    },
    select: { role: true },
  });

  if (!membership) {
    res.status(403).json({
      message: "Forbidden: You do not have access to this tenant",
    });
    return null;
  }

  const effectiveRole: EffectiveRole = resolveNonAdminTenantRole(membership.role as TenantRole);
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    res.status(403).json({
      message: `Forbidden: Requires one of [${allowedRoles.join(", ")}] role`,
    });
    return null;
  }

  return {
    tenantId,
    role: effectiveRole,
    isSuperAdmin: false,
  };
}

/**
 * Returns null if user has unrestricted wedding access within the tenant (OWNER / SUPER_ADMIN),
 * or the explicit array of assigned weddingIds for COORDINATOR.
 */
export async function getPermittedWeddingIds(
  userId: string,
  tenantId: string,
  role: EffectiveRole
): Promise<string[] | null> {
  if (role === "SUPER_ADMIN" || role === "OWNER") {
    return null;
  }

  const assignments = await prisma.weddingAssignment.findMany({
    where: { tenantId, userId },
    select: { weddingId: true },
  });

  return assignments.map((a) => a.weddingId);
}

/**
 * Enforces both tenant membership/role and explicit WeddingAssignment for COORDINATORs.
 */
export async function requireWeddingAccess(
  res: express.Response,
  authUser: AuthUser,
  weddingId: string,
  allowedRoles?: EffectiveRole[],
  options?: { requireCanMessage?: boolean }
): Promise<WeddingAccess | null> {
  const wedding = await prisma.wedding.findUnique({
    where: { id: weddingId },
    select: {
      id: true,
      tenantId: true,
      title: true,
      slug: true,
    },
  });

  if (!wedding) {
    res.status(404).json({ message: "Wedding not found" });
    return null;
  }

  const tenantAccess = await requireTenantAccess(
    res,
    authUser,
    wedding.tenantId,
    allowedRoles
  );
  if (!tenantAccess) return null;

  if (tenantAccess.role === "COORDINATOR") {
    const assignment = await prisma.weddingAssignment.findUnique({
      where: {
        weddingId_userId: {
          weddingId: wedding.id,
          userId: authUser.id,
        },
      },
      select: { canMessage: true },
    });

    if (!assignment) {
      res.status(403).json({
        message: "Forbidden: Coordinator is not assigned to this wedding",
      });
      return null;
    }

    if (options?.requireCanMessage && !assignment.canMessage) {
      res.status(403).json({
        message: "Forbidden: Messaging permission is disabled for this wedding assignment",
      });
      return null;
    }

    return {
      ...tenantAccess,
      wedding,
      canMessage: assignment.canMessage,
    };
  }

  return {
    ...tenantAccess,
    wedding,
    canMessage: true,
  };
}
