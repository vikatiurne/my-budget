import User, { IUser } from "../models/User";
import bcrypt from "bcrypt";
import { randomBytes } from "crypto";

export class InvalidCredentialsError extends Error {}

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: number }).code === 11000;

export interface PublicUser {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
}

export const toPublicUser = (user: IUser): PublicUser => ({
  _id: String(user._id),
  name: user.name,
  email: user.email,
  image: user.image ?? null,
});

class UserService {
  loginUser = async (
    email: string,
    password: string
  ): Promise<IUser> => {
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new InvalidCredentialsError("Invalid email or password");
    }
    return user;
  };

  registrationUser = async (data: {
    name: string;
    email: string;
    password: string;
  }): Promise<IUser> => {
    const password = await bcrypt.hash(data.password, 10);
    const name = data.name?.trim() || data.email.split("@")[0] || "user";
    const user = new User({ ...data, name, email: data.email.trim(), password });
    await user.save();
    return user;
  };

  syncGoogleUser = async (data: {
    email: string;
    name?: string;
    image?: string;
  }): Promise<IUser> => {
    const email = data.email.trim();
    const existing = await User.findOne({ email });
    if (existing) {
      if (!existing.image && data.image) {
        existing.image = data.image;
        await existing.save();
      }
      return existing;
    }

    const password = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
    const name = data.name?.trim() || email.split("@")[0] || "user";

    try {
      return await new User({
        name,
        email,
        password,
        image: data.image,
      }).save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        const user = await User.findOne({ email });
        if (user) return user;
      }
      throw error;
    }
  };

  getUserById = async (id: string): Promise<IUser | null> =>
    User.findById(id);
}

export default new UserService();
