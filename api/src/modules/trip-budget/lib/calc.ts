
import type {
  Balance,
  CalculatedSettlement,
  Expense,
  ExpenseShare,
  Participant,
  TripInput,
} from "../types";

const CENT = 100;

/* -------------------------------------------------------------------------- */
/*                              Money utilities                               */
/* -------------------------------------------------------------------------- */

/**
 * Rounds a number to 2 decimal places.
 */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return value;

  return (
    Math.round((value + Math.sign(value) * Number.EPSILON) / 1 * CENT) /
    CENT
  );
}

/**
 * Converts a monetary amount into integer minor units (cents).
 * All internal financial calculations use integer arithmetic.
 */
function toCents(value: number, field = "amount"): number {
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid ${field}: value must be finite`);
  }

  const cents = Math.round(
    (value + Math.sign(value) * Number.EPSILON) * CENT
  );

  if (!Number.isSafeInteger(cents)) {
    throw new Error(`Invalid ${field}: amount exceeds safe integer range`);
  }

  return cents;
}

/**
 * Converts integer minor units back to a monetary amount.
 */
function fromCents(cents: number): number {
  return cents / CENT;
}

/**
 * Checks whether a monetary amount is finite and non-negative.
 */
function isValidAmount(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/**
 * Safely adds integer monetary values.
 */
function addCents(a: number, b: number): number {
  const result = a + b;

  if (!Number.isSafeInteger(result)) {
    throw new Error("Financial calculation exceeds safe integer range");
  }

  return result;
}

/* -------------------------------------------------------------------------- */
/*                              Participant validation                        */
/* -------------------------------------------------------------------------- */

function validateParticipants(participants: Participant[]): void {
  const ids = new Set<string>();

  for (const participant of participants) {
    if (!participant.id) {
      throw new Error("Participant ID cannot be empty");
    }

    if (ids.has(participant.id)) {
      throw new Error(`Duplicate participant ID: ${participant.id}`);
    }

    ids.add(participant.id);
  }
}

/* -------------------------------------------------------------------------- */
/*                              Currency conversion                            */
/* -------------------------------------------------------------------------- */

/**
 * Converts an amount between currencies through a common reference currency.
 *
 * rates must represent the value of one unit of each currency
 * in the same reference currency.
 *
 * Example:
 * rates = {
 *   USD: 1,
 *   EUR: 1.08,
 *   UAH: 0.024
 * }
 */
export function convertToBase(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number {
  if (!Number.isFinite(amount)) {
    throw new Error("Amount must be a finite number");
  }

  if (fromCurrency === toCurrency) {
    return round2(amount);
  }

  const fromRate = rates[fromCurrency];
  const toRate = rates[toCurrency];

  if (
    !Number.isFinite(fromRate) ||
    !Number.isFinite(toRate) ||
    fromRate <= 0 ||
    toRate <= 0
  ) {
    throw new Error(
      `Missing or invalid rate for ${fromCurrency}->${toCurrency}`
    );
  }

  const result = (amount * fromRate) / toRate;

  if (!Number.isFinite(result)) {
    throw new Error(
      `Currency conversion failed for ${fromCurrency}->${toCurrency}`
    );
  }

  return round2(result);
}

/* -------------------------------------------------------------------------- */
/*                              Expense splitting                              */
/* -------------------------------------------------------------------------- */

/**
 * Splits an amount equally between participants.
 *
 * Remaining cents are distributed one by one,
 * starting with the first participant.
 *
 * Example:
 * 100.00 / 3 = 33.34 + 33.33 + 33.33
 */
export function buildEqualShares(
  participants: Participant[],
  totalAmount: number
): ExpenseShare[] {
  if (!isValidAmount(totalAmount)) {
    throw new Error("Total amount must be a finite non-negative number");
  }

  validateParticipants(participants);

  const totalCents = toCents(totalAmount);

  if (participants.length === 0) {
    if (totalCents !== 0) {
      throw new Error("Cannot split an expense without participants");
    }

    return [];
  }

  const baseCents = Math.floor(totalCents / participants.length);
  const remainder = totalCents % participants.length;

  return participants.map((participant, index) => ({
    participantId: participant.id,
    amount: fromCents(baseCents + (index < remainder ? 1 : 0)),
  }));
}

/**
 * Validates custom expense shares.
 *
 * Every share must reference an existing participant.
 * Duplicate participant shares are not allowed.
 * The total of all shares must equal the expense amount.
 *
 * Participants without an explicit share are considered
 * to have a zero share.
 */
export function validateCustomShares(
  shares: ExpenseShare[],
  participants: Participant[],
  totalAmount: number
): { valid: boolean; error?: string } {
  if (!isValidAmount(totalAmount)) {
    return {
      valid: false,
      error: "Total amount must be a finite non-negative number",
    };
  }

  const participantIds = new Set<string>();

  for (const participant of participants) {
    if (!participant.id || participantIds.has(participant.id)) {
      return {
        valid: false,
        error: `Invalid or duplicate participant ID: ${participant.id}`,
      };
    }

    participantIds.add(participant.id);
  }

  const seenIds = new Set<string>();
  let totalSharesCents = 0;

  try {
    for (const share of shares) {
      if (!participantIds.has(share.participantId)) {
        return {
          valid: false,
          error: `Unknown participant ${share.participantId}`,
        };
      }

      if (seenIds.has(share.participantId)) {
        return {
          valid: false,
          error: `Duplicate participant ${share.participantId}`,
        };
      }

      seenIds.add(share.participantId);

      if (!isValidAmount(share.amount)) {
        return {
          valid: false,
          error: `Invalid amount for ${share.participantId}`,
        };
      }

      totalSharesCents = addCents(
        totalSharesCents,
        toCents(share.amount, "share amount")
      );
    }

    const expectedCents = toCents(totalAmount);

    if (totalSharesCents !== expectedCents) {
      return {
        valid: false,
        error: `Shares sum ${fromCents(totalSharesCents)} does not equal total ${fromCents(expectedCents)}`,
      };
    }
  } catch (error) {
    return {
      valid: false,
      error:
        error instanceof Error ? error.message : "Invalid shares",
    };
  }

  return { valid: true };
}

/**
 * Resolves expense shares.
 *
 * Priority:
 * 1. Explicit shares, if provided.
 * 2. Individual expense: the payer is responsible for the expense.
 * 3. Equal split between all participants.
 *
 * IMPORTANT:
 * When one participant pays for another, explicit shares
 * must be provided by the expense form.
 */
function ensureShares(
  expense: Expense,
  participants: Participant[]
): ExpenseShare[] {
  if (expense.shares && expense.shares.length > 0) {
    return expense.shares;
  }

  if (expense.splitMode === "individual") {
    return participants.map((participant) => ({
      participantId: participant.id,
      amount:
        participant.id === expense.paidBy
          ? expense.amountBase
          : 0,
    }));
  }

  return buildEqualShares(participants, expense.amountBase);
}

/* -------------------------------------------------------------------------- */
/*                              Balance calculation                           */
/* -------------------------------------------------------------------------- */

/**
 * Calculates the financial balance of every participant.
 *
 * paidTotal = total amount actually paid for expenses.
 * totalShare = participant's responsibility for expenses.
 * net = paidTotal - totalShare.
 *
 * Positive net: participant should receive money.
 * Negative net: participant owes money.
 * Zero net: participant has no outstanding balance.
 */
export function computeBalances(
  trip: Pick<TripInput, "currency" | "participants" | "expenses">
): Balance[] {
  const { participants, expenses } = trip;

  validateParticipants(participants);

  const participantIds = new Set(
    participants.map((participant) => participant.id)
  );

  const paidCents = new Map<string, number>();
  const shareCents = new Map<string, number>();
  const selfShareCents = new Map<string, number>();

  for (const participant of participants) {
    paidCents.set(participant.id, 0);
    shareCents.set(participant.id, 0);
    selfShareCents.set(participant.id, 0);
  }

  for (const expense of expenses) {
    if (!isValidAmount(expense.amountBase)) {
      throw new Error(
        `Invalid expense amount for expense ${expense.id}`
      );
    }

    if (!participantIds.has(expense.paidBy)) {
      throw new Error(
        `Unknown payer ${expense.paidBy} in expense ${expense.id}`
      );
    }

    const expenseCents = toCents(expense.amountBase);
    const shares = ensureShares(expense, participants);

    const validation = validateCustomShares(
      shares,
      participants,
      expense.amountBase
    );

    if (!validation.valid) {
      throw new Error(
        `Invalid shares in expense ${expense.id}: ${validation.error}`
      );
    }

    paidCents.set(
      expense.paidBy,
      addCents(
        paidCents.get(expense.paidBy) ?? 0,
        expenseCents
      )
    );

    for (const share of shares) {
      shareCents.set(
        share.participantId,
        addCents(
          shareCents.get(share.participantId) ?? 0,
          toCents(share.amount)
        )
      );

      // selfShare: share amount in expenses the participant paid for themselves
      if (share.participantId === expense.paidBy) {
        selfShareCents.set(
          share.participantId,
          addCents(
            selfShareCents.get(share.participantId) ?? 0,
            toCents(share.amount)
          )
        );
      }
    }
  }

  const balances: Balance[] = participants.map((participant) => {
    const paid = paidCents.get(participant.id) ?? 0;
    const share = shareCents.get(participant.id) ?? 0;
    const selfShare = selfShareCents.get(participant.id) ?? 0;

    return {
      participantId: participant.id,
      name: participant.name,
      paidTotal: fromCents(paid),
      totalShare: fromCents(share),
      net: fromCents(paid - share),
      selfShare: fromCents(selfShare),
    };
  });

  // Every expense must be fully distributed.
  // The sum of all balances must always equal zero.
  const totalNetCents = balances.reduce(
    (sum, balance) => addCents(sum, toCents(balance.net)),
    0
  );

  if (totalNetCents !== 0) {
    throw new Error(
      `Financial imbalance detected: ${fromCents(totalNetCents)}`
    );
  }

  return balances;
}

/* -------------------------------------------------------------------------- */
/*                            Settlement calculation                          */
/* -------------------------------------------------------------------------- */

/**
 * Calculates transfers required to settle all outstanding balances.
 *
 * Uses a greedy algorithm:
 * - Largest creditors are processed first.
 * - Largest debtors are processed first.
 * - Each transfer settles as much debt as possible.
 *
 * This is efficient and minimizes transfers in common cases,
 * but does not guarantee a globally minimum number of transfers.
 */
export function computeSettlements(
  balances: Balance[]
): CalculatedSettlement[] {
  const creditors: {
    id: string;
    amountCents: number;
  }[] = [];

  const debtors: {
    id: string;
    amountCents: number;
  }[] = [];

  const ids = new Set<string>();
  let totalNetCents = 0;

  for (const balance of balances) {
    if (!balance.participantId || ids.has(balance.participantId)) {
      throw new Error(
        `Invalid or duplicate participant balance: ${balance.participantId}`
      );
    }

    ids.add(balance.participantId);

    const netCents = toCents(balance.net, "balance");

    totalNetCents = addCents(totalNetCents, netCents);

    if (netCents > 0) {
      creditors.push({
        id: balance.participantId,
        amountCents: netCents,
      });
    } else if (netCents < 0) {
      debtors.push({
        id: balance.participantId,
        amountCents: -netCents,
      });
    }
  }

  if (totalNetCents !== 0) {
    throw new Error(
      `Cannot calculate settlements: balances differ by ${fromCents(totalNetCents)}`
    );
  }

  creditors.sort(
    (a, b) =>
      b.amountCents - a.amountCents ||
      a.id.localeCompare(b.id)
  );

  debtors.sort(
    (a, b) =>
      b.amountCents - a.amountCents ||
      a.id.localeCompare(b.id)
  );

  const settlements: CalculatedSettlement[] = [];

  let creditorIndex = 0;
  let debtorIndex = 0;

  while (
    creditorIndex < creditors.length &&
    debtorIndex < debtors.length
  ) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];

    const amountCents = Math.min(
      creditor.amountCents,
      debtor.amountCents
    );

    if (amountCents <= 0) {
      throw new Error("Invalid settlement amount");
    }

    settlements.push({
      fromParticipantId: debtor.id,
      toParticipantId: creditor.id,
      amount: fromCents(amountCents),
    });

    creditor.amountCents -= amountCents;
    debtor.amountCents -= amountCents;

    if (creditor.amountCents === 0) {
      creditorIndex++;
    }

    if (debtor.amountCents === 0) {
      debtorIndex++;
    }
  }

  if (
    creditorIndex !== creditors.length ||
    debtorIndex !== debtors.length
  ) {
    throw new Error("Failed to settle all participant balances");
  }

  return settlements;
}

/* -------------------------------------------------------------------------- */
/*                              Paid settlements                              */
/* -------------------------------------------------------------------------- */

/**
 * Applies actual payments between participants to their balances.
 *
 * IMPORTANT:
 * - Does not modify paidTotal or totalShare.
 * - Only changes outstanding net balances.
 * - Supports partial payments.
 * - Prevents overpayment.
 * - Validates debtor and creditor balances.
 *
 * `settlements` must contain payments that have actually been made,
 * not merely proposed transfers from computeSettlements().
 *
 * For multiple payment operations, pass all recorded payments.
 */
export function applyPaidSettlements(
  balances: Balance[],
  settlements: CalculatedSettlement[]
): Balance[] {
  const remainingCents = new Map<string, number>();
  let totalNetCents = 0;

  for (const balance of balances) {
    if (
      !balance.participantId ||
      remainingCents.has(balance.participantId)
    ) {
      throw new Error(
        `Invalid or duplicate participant balance: ${balance.participantId}`
      );
    }

    const cents = toCents(balance.net, "balance");

    remainingCents.set(balance.participantId, cents);
    totalNetCents = addCents(totalNetCents, cents);
  }

  if (totalNetCents !== 0) {
    throw new Error(
      `Cannot apply payments: balances differ by ${fromCents(totalNetCents)}`
    );
  }

  for (const settlement of settlements) {
    const {
      fromParticipantId,
      toParticipantId,
      amount,
    } = settlement;

    if (
      !fromParticipantId ||
      !toParticipantId ||
      fromParticipantId === toParticipantId
    ) {
      throw new Error("Invalid settlement participants");
    }

    if (!isValidAmount(amount) || amount === 0) {
      throw new Error("Settlement amount must be positive");
    }

    const amountCents = toCents(amount, "settlement amount");

    if (amountCents <= 0) {
      throw new Error("Settlement amount must be at least one cent");
    }

    const debtorNet = remainingCents.get(fromParticipantId);
    const creditorNet = remainingCents.get(toParticipantId);

    if (debtorNet === undefined) {
      throw new Error(`Unknown debtor ${fromParticipantId}`);
    }

    if (creditorNet === undefined) {
      throw new Error(`Unknown creditor ${toParticipantId}`);
    }

    if (debtorNet >= 0) {
      throw new Error(
        `Participant ${fromParticipantId} has no outstanding debt`
      );
    }

    if (creditorNet <= 0) {
      throw new Error(
        `Participant ${toParticipantId} has no outstanding credit`
      );
    }

    if (amountCents > -debtorNet) {
      throw new Error(
        `Payment exceeds outstanding debt of ${fromCents(-debtorNet)}`
      );
    }

    if (amountCents > creditorNet) {
      throw new Error(
        `Payment exceeds outstanding credit of ${fromCents(creditorNet)}`
      );
    }

    remainingCents.set(
      fromParticipantId,
      debtorNet + amountCents
    );

    remainingCents.set(
      toParticipantId,
      creditorNet - amountCents
    );
  }

  return balances.map((balance) => ({
    ...balance,
    net: fromCents(
      remainingCents.get(balance.participantId) ?? 0
    ),
  }));
}

/* -------------------------------------------------------------------------- */
/*                                  Formatting                                */
/* -------------------------------------------------------------------------- */

/**
 * Formats participant names into a comma-separated string.
 */
export function formatParticipantsInline(
  participants: Participant[]
): string {
  return participants.map((participant) => participant.name).join(", ");
}

export type { TripInput };
