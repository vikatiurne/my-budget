import mongoose, { Document, Schema } from "mongoose";

export interface IAuthSession extends Document {
  tokenHash: string;
  user_id: mongoose.Types.ObjectId;
  expiresAt: Date;
}

const AuthSessionSchema: Schema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  user_id: { type: mongoose.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true },
});

AuthSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AuthSession = mongoose.model<IAuthSession>(
  "AuthSession",
  AuthSessionSchema
);

export default AuthSession;
