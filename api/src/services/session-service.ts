import { createHash, randomBytes } from "crypto";
import { CookieOptions, Request, Response } from "express";
import AuthSession from "../models/AuthSession";

export const SESSION_COOKIE_NAME = "budget_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api",
  maxAge: SESSION_TTL_MS,
};

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export const getSessionToken = (req: Request): string | undefined => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));

  return cookie?.slice(SESSION_COOKIE_NAME.length + 1);
};

export const createSession = async (
  userId: string,
  res: Response
): Promise<string> => {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await AuthSession.create({
    tokenHash: hashToken(token),
    user_id: userId,
    expiresAt,
  });
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions);
  return token;
};

export const deleteSession = async (req: Request): Promise<void> => {
  const token = getSessionToken(req);
  if (token) {
    await AuthSession.deleteOne({ tokenHash: hashToken(token) });
  }
};

export const clearSessionCookie = (res: Response): void => {
  const { maxAge: _maxAge, ...clearOptions } = cookieOptions;
  res.clearCookie(SESSION_COOKIE_NAME, clearOptions);
};

export const findSession = async (token: string) =>
  AuthSession.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
