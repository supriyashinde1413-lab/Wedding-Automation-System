import type express from "express";
import { Prisma } from "../generated/prisma/client";

/**
 * Redacts secrets, JWTs, bearer tokens, credentials in database URLs,
 * and password-like fields from strings before writing server logs.
 */
export function sanitizeLogText(input: string): string {
  let out = input;

  const configuredSecret = (process.env.JWT_SECRET || "").trim();
  if (configuredSecret.length >= 8) {
    out = out.split(configuredSecret).join("[REDACTED_SECRET]");
  }

  out = out.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED_TOKEN]");
  out = out.replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[REDACTED_JWT]");
  out = out.replace(/((?:mysql|mariadb|postgres|postgresql):\/\/)[^:\s/@]+:[^@\s/@]+@/gi, "$1[REDACTED]@");
  out = out.replace(
    /\b(password|pass|pwd|jwt_secret|secret|token|authorization)\b\s*[:=]\s*("[^"]*"|'[^']*'|[^\s,;]+)/gi,
    "$1=[REDACTED]"
  );

  return out;
}

/**
 * Logs diagnostic details on the server without exposing credentials, tokens,
 * secrets, or request headers/bodies.
 */
export function logServerError(context: string, err: unknown, req?: express.Request): void {
  const errName = err instanceof Error ? err.name : typeof err;
  const rawCode =
    typeof err === "object" && err !== null && "code" in err
      ? (err as { code?: unknown }).code
      : undefined;
  const errCode = typeof rawCode === "string" || typeof rawCode === "number" ? rawCode : undefined;

  const rawMessage = err instanceof Error ? err.message : String(err);
  const safeMessage = sanitizeLogText(rawMessage);
  const safeStack =
    err instanceof Error && err.stack
      ? sanitizeLogText(err.stack.split(/\r?\n/).slice(0, 8).join("\n"))
      : undefined;

  console.error(
    JSON.stringify({
      level: "error",
      context,
      ...(req ? { method: req.method, path: req.path } : {}),
      error: {
        name: errName,
        ...(errCode !== undefined ? { code: errCode } : {}),
        message: safeMessage,
        ...(safeStack ? { stack: safeStack } : {}),
      },
    })
  );
}

/**
 * Maps known Prisma/database errors to safe, non-leaky HTTP responses.
 */
function resolveSafePrismaHttpError(err: unknown): { status: number; message: string } | null {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return { status: 409, message: "A conflicting record already exists" };
    }
    if (err.code === "P2025") {
      return { status: 404, message: "Requested record was not found" };
    }
    if (err.code === "P2003") {
      return { status: 400, message: "Invalid related resource reference" };
    }
    return { status: 500, message: "Internal server error" };
  }

  if (
    err instanceof Prisma.PrismaClientValidationError ||
    err instanceof Prisma.PrismaClientInitializationError ||
    err instanceof Prisma.PrismaClientUnknownRequestError ||
    err instanceof Prisma.PrismaClientRustPanicError
  ) {
    return { status: 500, message: "Internal server error" };
  }

  return null;
}

/**
 * Handles route-level caught errors by logging safely server-side and returning
 * a generic client response with zero internal error, SQL, or stack trace details.
 */
export function handleRouteError(
  res: express.Response,
  context: string,
  err: unknown,
  fallbackMessage = "Internal server error",
  req?: express.Request
): express.Response | void {
  logServerError(context, err, req);

  if (res.headersSent) {
    return;
  }

  const prismaHandled = resolveSafePrismaHttpError(err);
  if (prismaHandled && prismaHandled.status !== 500) {
    return res.status(prismaHandled.status).json({ message: prismaHandled.message });
  }

  return res.status(500).json({ message: fallbackMessage });
}

/**
 * Global Express error-handling middleware for unhandled route/middleware errors.
 */
export function globalErrorHandler(
  err: unknown,
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): express.Response | void {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof Error && err.message === "CORS origin denied") {
    return res.status(403).json({ message: "Forbidden: CORS origin not allowed" });
  }

  const bodyParserType =
    typeof err === "object" && err !== null && "type" in err
      ? (err as { type?: unknown }).type
      : undefined;
  const statusProp =
    typeof err === "object" && err !== null && "status" in err
      ? (err as { status?: unknown }).status
      : undefined;

  if (bodyParserType === "entity.parse.failed" || (err instanceof SyntaxError && statusProp === 400)) {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }

  if (bodyParserType === "entity.too.large") {
    return res.status(413).json({ message: "Request payload too large" });
  }

  return handleRouteError(res, "Unhandled server error", err, "Internal server error", req);
}
