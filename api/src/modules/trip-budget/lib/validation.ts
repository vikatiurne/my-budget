import { z } from "zod";
import type { SplitMode, SettlementStatus } from "../types";

export const participantSchema = z.object({
  id: z.string().min(1),
  // Імена учасників у подорожах опційні (обов’язкові лише у взаєморозрахунках).
  name: z.string().min(1).max(120).optional().default(""),
});

export const expenseShareSchema = z.object({
  participantId: z.string().min(1),
  amount: z.number().nonnegative().finite(),
});

export const expenseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  amount: z.number().positive().finite(),
  currency: z.string().min(1),
  paidBy: z.string().min(1),
  splitMode: z.enum(["equal", "custom", "individual"]),
  shares: z.array(expenseShareSchema).default([]),
  amountBase: z.number().nonnegative().finite(),
});

export const tripInputSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  currency: z.string().min(1),
  travelers: z.number().int().positive().optional(),
  participants: z.array(participantSchema).default([]),
  expenses: z.array(expenseSchema).default([]),
});

export const settlementSchema = z.object({
  tripId: z.string().min(1),
  fromParticipantId: z.string().min(1),
  toParticipantId: z.string().min(1),
  amount: z.number().positive().finite(),
  currency: z.string().min(1),
  status: z.enum(["pending", "paid", "cancelled"]).default("pending"),
});

export const updateSettlementSchema = z.object({
  status: z.enum(["pending", "paid", "cancelled"]),
});

export type ParticipantInput = z.infer<typeof participantSchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;
export type TripInputCreate = z.infer<typeof tripInputSchema>;
export type SettlementCreate = z.infer<typeof settlementSchema>;
export type SettlementUpdate = z.infer<typeof updateSettlementSchema>;

export function validateTripInput(data: unknown) {
  return tripInputSchema.safeParse(data);
}

export function validateExpenseInput(data: unknown) {
  return expenseSchema.safeParse(data);
}

export function validateSettlementInput(data: unknown) {
  return settlementSchema.safeParse(data);
}

export function validateSettlementUpdate(data: unknown) {
  return updateSettlementSchema.safeParse(data);
}
