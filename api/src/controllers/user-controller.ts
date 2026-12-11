import { NextFunction, Request, Response } from "express";
import userService, {
  InvalidCredentialsError,
  toPublicUser,
} from "../services/user-service";
import {
  clearSessionCookie,
  createSession,
  deleteSession,
} from "../services/session-service";

const hasErrorCode = (error: unknown, code: number): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === code;

class UserController {
  login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { email, password } = req.body;
      if (
        typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string" ||
        !password
      ) {
        return res
          .status(400)
          .json({ message: "Email and password are required" });
      }

      const user = await userService.loginUser(email, password);
      await createSession(String(user._id), res);
      return res.status(200).json(toPublicUser(user));
    } catch (error: unknown) {
      if (error instanceof InvalidCredentialsError) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      next(error);
    }
  };
  registration = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { data } = req.body;
      if (
        !data ||
        typeof data.email !== "string" ||
        !data.email.trim() ||
        typeof data.password !== "string" ||
        !data.password
      ) {
        return res
          .status(400)
          .json({ message: "Email and password are required" });
      }

      const email = data.email.trim();
      const rawName = typeof data.name === "string" ? data.name.trim() : "";
      const name = rawName || email.split("@")[0] || "user";

      const user = await userService.registrationUser({
        name,
        email,
        password: data.password,
      });
      await createSession(String(user._id), res);
      return res.status(201).json(toPublicUser(user));
    } catch (error: unknown) {
      if (hasErrorCode(error, 11000)) {
        return res.status(400).json({
          message: "User with such email already exist!",
        });
      }
      next(error);
    }
  };

  googleSync = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { email, name, image } = req.body ?? {};
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ message: "Email is required" });
      }

      const user = await userService.syncGoogleUser({
        email,
        name: typeof name === "string" ? name : undefined,
        image: typeof image === "string" ? image : undefined,
      });
      const accessToken = await createSession(String(user._id), res);

      return res.status(200).json({
        user: toPublicUser(user),
        access_token: accessToken,
      });
    } catch (error: unknown) {
      if (hasErrorCode(error, 11000)) {
        return res
          .status(400)
          .json({ message: "User with such email already exist!" });
      }
      next(error);
    }
  };

  me = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const user = await userService.getUserById(res.locals.userId);
      if (!user) {
        return res
          .status(401)
          .json({ message: "Authentication required" });
      }
      return res.status(200).json(toPublicUser(user));
    } catch (error) {
      next(error);
    }
  };

  logout = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      await deleteSession(req);
      clearSessionCookie(res);
      return res.status(204).end();
    } catch (error) {
      next(error);
    }
  };

  getUserById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      if (id !== res.locals.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const user = await userService.getUserById(id);
      if (!user) return res.status(404).json({ message: "User not found" });
      return res.status(200).json(toPublicUser(user));
    } catch (error) {
      next(error);
    }
  };
}

export default new UserController();
