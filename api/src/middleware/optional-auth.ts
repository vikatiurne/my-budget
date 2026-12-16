import { NextFunction, Request, Response } from "express";
import { findSession, getSessionToken } from "../services/session-service";

const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getSessionToken(req);
    if (token) {
      const session = await findSession(token);
      if (session) {
        res.locals.userId = session.user_id.toString();
      }
    }
    next();
  } catch (error) {
    next(error);
  }
};

export default optionalAuth;
