import { NextFunction, Request, Response } from "express";

const requireSameOrigin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin");
  const allowedOrigins = Object.entries(process.env)
    .filter(([key, value]) => key.startsWith("CLIENT_URL_") && value)
    .map(([, value]) => value);

  if (!origin || !allowedOrigins.includes(origin)) {
    res.status(403).json({ message: "Invalid request origin" });
    return;
  }

  next();
};

export default requireSameOrigin;
