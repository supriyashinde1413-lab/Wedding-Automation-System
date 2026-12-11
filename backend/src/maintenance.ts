import type express from "express";
import { prisma } from "./prisma";
import { getAuthContext } from "./rbac";

export const MAINTENANCE_MODE_MESSAGE =
  "Platform is currently undergoing scheduled maintenance. Please try again later.";

const MAINTENANCE_EXEMPT_PATHS = new Set(["/", "/health", "/auth/login", "/auth/logout"]);

/**
 * Checks whether the current PlatformConfig has maintenanceMode enabled.
 */
export async function isMaintenanceModeEnabled(): Promise<boolean> {
  const config = await prisma.platformConfig.findUnique({
    where: { id: "default" },
    select: { maintenanceMode: true },
  });
  return Boolean(config?.maintenanceMode);
}

/**
 * Returns true only when the request carries a valid, non-revoked JWT belonging
 * to an active platform Super Admin.
 */
async function isActiveSuperAdminRequest(
  req: express.Request,
  jwtSecret: string
): Promise<boolean> {
  const tokenCtx = getAuthContext(req, jwtSecret);
  if (!tokenCtx) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: tokenCtx.userId },
    select: {
      isActive: true,
      isPlatformAdmin: true,
      tokenVersion: true,
      tenantUsers: { select: { role: true } },
    },
  });

  if (!user || !user.isActive || user.tokenVersion !== tokenCtx.tokenVersion) {
    return false;
  }

  return user.isPlatformAdmin || user.tenantUsers.some((tu) => tu.role === "SUPER_ADMIN");
}

/**
 * Express middleware that blocks non-Super-Admin application and public traffic
 * with HTTP 503 when PlatformConfig.maintenanceMode is enabled, while preserving
 * health/operational endpoints and Super Admin access.
 */
export function createMaintenanceMiddleware(jwtSecret: string): express.RequestHandler {
  return async (req, res, next) => {
    try {
      const normalizedPath =
        req.path.length > 1 && req.path.endsWith("/") ? req.path.slice(0, -1) : req.path;

      if (
        MAINTENANCE_EXEMPT_PATHS.has(normalizedPath) ||
        normalizedPath === "/admin" ||
        normalizedPath.startsWith("/admin/")
      ) {
        return next();
      }

      const maintenanceEnabled = await isMaintenanceModeEnabled();
      if (!maintenanceEnabled) {
        return next();
      }

      if (await isActiveSuperAdminRequest(req, jwtSecret)) {
        return next();
      }

      return res.status(503).json({ message: MAINTENANCE_MODE_MESSAGE });
    } catch (err) {
      return next(err);
    }
  };
}
