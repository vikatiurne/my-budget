import { NextFunction, Request, Response } from "express";
import { findSession, getSessionToken } from "../services/session-service";

const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getSessionToken(req);
    if (!token) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const session = await findSession(token);
    if (!session) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    res.locals.userId = session.user_id.toString();
    next();
  } catch (error) {
    next(error);
  }
};

export default requireAuth;
