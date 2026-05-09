import { getAllowedOrigins } from "../config/auth.js";
import { createAuditLog } from "../services/auditLogService.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function getHeaderOrigin(value) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function normalizeAllowedOrigins(origins) {
  return origins.map(getHeaderOrigin).filter(Boolean);
}

export function verifyOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;
  const requestOrigin = getHeaderOrigin(originHeader) || getHeaderOrigin(refererHeader);
  const allowedOrigins = normalizeAllowedOrigins(getAllowedOrigins());

  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    void createAuditLog({
      category: "security",
      eventType: "security.origin.blocked",
      status: "failed",
      message: "Blocked request from disallowed origin",
      ip: req.socket?.remoteAddress || null,
      userAgent: req.get("user-agent") || null,
      metadata: {
        origin: originHeader || null,
        referer: refererHeader || null,
        resolvedOrigin: requestOrigin,
        path: req.originalUrl,
      },
    }).catch(() => {});
    return res.status(403).json({ success: false, message: "Origin not allowed" });
  }

  next();
}
