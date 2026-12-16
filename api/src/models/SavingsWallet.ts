import mongoose, { Document, Schema } from "mongoose";

export interface ISavingsWallet extends Document {
  user_id: mongoose.Types.ObjectId;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

const SavingsWalletSchema: Schema = new Schema(
  {
    user_id: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    balance: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: "savings_wallet" }
);

const SavingsWallet = mongoose.model<ISavingsWallet>(
  "SavingsWallet",
  SavingsWalletSchema
);

export default SavingsWallet;
