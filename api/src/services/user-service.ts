import User, { IUser } from "../models/User";
import bcrypt from "bcrypt";

export class InvalidCredentialsError extends Error {}

export interface PublicUser {
  _id: string;
  name: string;
  email: string;
}

export const toPublicUser = (user: IUser): PublicUser => ({
  _id: String(user._id),
  name: user.name,
  email: user.email,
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

  getUserById = async (id: string): Promise<IUser | null> =>
    User.findById(id);
}

export default new UserService();
