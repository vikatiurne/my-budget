import { describe, it, expect } from "vitest";
import {
  round2,
  convertToBase,
  buildEqualShares,
  validateCustomShares,
  computeBalances,
  computeSettlements,
  applyPaidSettlements,
} from "../lib/calc";
import type { Balance, Expense, Participant } from "../types";

const me: Participant = { id: "me", name: "Я" };
const alina: Participant = { id: "alina", name: "Алина" };
const lena: Participant = { id: "lena", name: "Лена" };
const participants: Participant[] = [me, alina, lena];

const rates = { UAH: 1, EUR: 46.2, USD: 42.5, PLN: 10.6 };

describe("calc", () => {
  describe("round2", () => {
    it("rounds to 2 decimals", () => {
      expect(round2(1.005)).toBe(1.01);
      expect(round2(2.004)).toBe(2);
      expect(round2(0)).toBe(0);
    });
  });

  describe("convertToBase", () => {
    it("converts using rates", () => {
      expect(convertToBase(100, "USD", "UAH", rates)).toBe(4250);
      expect(convertToBase(100, "UAH", "UAH", rates)).toBe(100);
    });
    it("throws on missing rate", () => {
      expect(() => convertToBase(100, "GBP", "UAH", rates)).toThrow();
    });
  });

  describe("buildEqualShares", () => {
    it("splits equally and assigns remainder to first", () => {
      const shares = buildEqualShares(participants, 100);
      expect(shares).toHaveLength(3);
      expect(shares.map((s) => s.amount).sort((a, b) => a - b)).toEqual([
        33.33, 33.33, 33.34,
      ]);
      expect(round2(shares.reduce((s, sh) => s + sh.amount, 0))).toBe(100);
    });
    it("returns empty for no participants and zero amount", () => {
      expect(buildEqualShares([], 0)).toEqual([]);
    });
    it("throws when splitting non-zero amount with no participants", () => {
      expect(() => buildEqualShares([], 100)).toThrow();
    });
  });

  describe("validateCustomShares", () => {
    it("accepts valid shares", () => {
      const r = validateCustomShares(
        [
          { participantId: me.id, amount: 50 },
          { participantId: alina.id, amount: 30 },
          { participantId: lena.id, amount: 20 },
        ],
        participants,
        100
      );
      expect(r.valid).toBe(true);
    });
    it("rejects unknown participant", () => {
      const r = validateCustomShares(
        [{ participantId: "unknown", amount: 100 }],
        participants,
        100
      );
      expect(r.valid).toBe(false);
      expect(r.error).toContain("unknown");
    });
    it("rejects wrong sum", () => {
      const r = validateCustomShares(
        [{ participantId: me.id, amount: 100 }],
        participants,
        90
      );
      expect(r.valid).toBe(false);
    });
  });

  describe("computeBalances", () => {
    it("photo 9 scenario: balances", () => {
      // Я оплатив 5050 усього; Алина позичує 400; Лена позичує 4650
      const expenses: Expense[] = [
        {
          id: "e1",
          title: "Апартаменти",
          amount: 4650,
          currency: "UAH",
          paidBy: me.id,
          splitMode: "custom",
          shares: [
            { participantId: me.id, amount: 0 },
            { participantId: alina.id, amount: 0 },
            { participantId: lena.id, amount: 4650 },
          ],
          amountBase: 4650,
        },
        {
          id: "e2",
          title: "Страховка",
          amount: 400,
          currency: "UAH",
          paidBy: me.id,
          splitMode: "custom",
          shares: [
            { participantId: me.id, amount: 0 },
            { participantId: alina.id, amount: 400 },
            { participantId: lena.id, amount: 0 },
          ],
          amountBase: 400,
        },
      ];
      const balances = computeBalances({ currency: "UAH", participants, expenses });
      const byId = Object.fromEntries(balances.map((b) => [b.participantId, b]));
      expect(byId[me.id].net).toBe(5050);
      expect(byId[alina.id].net).toBe(-400);
      expect(byId[lena.id].net).toBe(-4650);
      // selfShare: me paid both expenses but his share is 0 in both -> 0
      expect(byId[me.id].selfShare).toBe(0);
      expect(byId[alina.id].selfShare).toBe(0);
      expect(byId[lena.id].selfShare).toBe(0);
      expect(round2(byId[me.id].net + byId[alina.id].net + byId[lena.id].net)).toBe(0);
    });

    it("selfShare: share in expenses the participant paid for themselves", () => {
      // Expense 1: dinner 1000, paid by me, equal split [me, alina]
      // Expense 2: lunch 600, paid by alina, equal split [me, alina, lena]
      const expenses: Expense[] = [
        {
          id: "e1",
          title: "Dinner",
          amount: 1000,
          currency: "UAH",
          paidBy: me.id,
          splitMode: "equal",
          shares: [],
          amountBase: 1000,
        },
        {
          id: "e2",
          title: "Lunch",
          amount: 600,
          currency: "UAH",
          paidBy: alina.id,
          splitMode: "equal",
          shares: [],
          amountBase: 600,
        },
      ];
      const balances = computeBalances({ currency: "UAH", participants, expenses });
      const byId = Object.fromEntries(balances.map((b) => [b.participantId, b]));
      // me: paid 1000, share 333.34+200=533.34, selfShare 333.34 (his share in e1 which he paid)
      expect(byId[me.id].paidTotal).toBe(1000);
      expect(byId[me.id].totalShare).toBe(533.34);
      expect(byId[me.id].net).toBe(466.66);
      expect(byId[me.id].selfShare).toBe(333.34);
      // alina: paid 600, share 333.33+200=533.33, selfShare 200 (her share in e2 which she paid)
      expect(byId[alina.id].paidTotal).toBe(600);
      expect(byId[alina.id].totalShare).toBe(533.33);
      expect(byId[alina.id].net).toBe(66.67);
      expect(byId[alina.id].selfShare).toBe(200);
      // lena: paid 0, share 333.33+200=533.33, selfShare 0
      expect(byId[lena.id].paidTotal).toBe(0);
      expect(byId[lena.id].totalShare).toBe(533.33);
      expect(byId[lena.id].net).toBe(-533.33);
      expect(byId[lena.id].selfShare).toBe(0);
    });
  });

  describe("computeSettlements", () => {
    it("photo 9 scenario: transfers Лена→Я 4650, Алина→Я 400", () => {
      const balances: Balance[] = [
        { participantId: me.id, name: "Я", paidTotal: 5050, totalShare: 0, net: 5050, selfShare: 0 },
        { participantId: alina.id, name: "Алина", paidTotal: 0, totalShare: 400, net: -400, selfShare: 0 },
        { participantId: lena.id, name: "Лена", paidTotal: 0, totalShare: 4650, net: -4650, selfShare: 0 },
      ];
      const settlements = computeSettlements(balances);
      expect(settlements).toEqual([
        { fromParticipantId: "lena", toParticipantId: "me", amount: 4650 },
        { fromParticipantId: "alina", toParticipantId: "me", amount: 400 },
      ]);
    });
    it("returns empty when settled", () => {
      const balances: Balance[] = [
        { participantId: "a", name: "A", paidTotal: 0, totalShare: 0, net: 0, selfShare: 0 },
        { participantId: "b", name: "B", paidTotal: 0, totalShare: 0, net: 0, selfShare: 0 },
      ];
      expect(computeSettlements(balances)).toEqual([]);
    });
  });

  describe("applyPaidSettlements", () => {
    it("applies transfers to balances", () => {
      const balances: Balance[] = [
        { participantId: me.id, name: "Я", paidTotal: 400, totalShare: 0, net: 400, selfShare: 0 },
        { participantId: alina.id, name: "Алина", paidTotal: 0, totalShare: 400, net: -400, selfShare: 0 },
      ];
      const settlements = [
        { fromParticipantId: alina.id, toParticipantId: me.id, amount: 400 },
      ];
      const updated = applyPaidSettlements(balances, settlements);
      const byId = Object.fromEntries(updated.map((b) => [b.participantId, b]));
      expect(byId[me.id].net).toBe(0);
      expect(byId[alina.id].net).toBe(0);
    });
  });
});
