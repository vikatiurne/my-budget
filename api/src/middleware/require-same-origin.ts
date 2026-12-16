import { NextFunction, Request, Response } from "express";

const normalizeOrigin = (value: string): string => value.replace(/\/$/, "");

const getOriginFromReferer = (referer?: string): string | undefined => {
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
};

const requireSameOrigin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    next();
    return;
  }

  const allowedOrigins = Object.entries(process.env)
    .filter(([key, value]) => key.startsWith("CLIENT_URL_") && value)
    .map(([, value]) => normalizeOrigin(String(value)));

  const origin = req.get("origin");
  const refererOrigin = getOriginFromReferer(req.get("referer"));
  const candidate = origin ? normalizeOrigin(origin) : refererOrigin;

  const isAllowed =
    (candidate && allowedOrigins.includes(candidate)) ||
    (!origin && !refererOrigin && process.env.NODE_ENV !== "production");

  if (!isAllowed) {
    console.warn("[requireSameOrigin] blocked", {
      method: req.method,
      path: req.originalUrl,
      origin: origin ?? null,
      refererOrigin: refererOrigin ?? null,
      hasSessionCookie: Boolean(req.headers.cookie?.includes("budget_session=")),
    });
    res.status(403).json({ message: "Invalid request origin" });
    return;
  }

  next();
};

export default requireSameOrigin;
