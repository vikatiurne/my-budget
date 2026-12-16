import { randomBytes, randomUUID } from "crypto";
import mongoose from "mongoose";
import Expense from "../models/Expenses";
import TravelCost, {
  ITravelCosts,
  ITravelExpense,
  ITravelSharedLink,
  TravelShareAccess,
} from "../models/TravelCost";
import {
  adjustTravelTotals,
  clampExpenseCount,
  getTravelExpenseTotal,
  isGuestVisibleTravelExpense,
  isOwnerVisibleTravelExpense,
} from "../utils/travel-expense";

const notFound = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 404 });

const forbidden = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 403 });

const badRequest = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 400 });

const SHARE_ACCESS: TravelShareAccess[] = ["summary", "shared", "full"];
const EXPIRY_DAYS = [1, 7, 30];
const CURRENCIES = ["UAH", "EUR", "USD", "PLN"];
const EXPENSE_CATEGORIES = [
  "hotels",
  "transport",
  "insurance",
  "roadTax",
  "landmarks",
  "food",
  "activities",
  "other",
];

export interface CreateTravelSharePayload {
  access?: string;
  expires_in_days?: number | null;
}

export interface GuestExpensePayload {
  title?: string;
  category?: string;
  amount?: number;
  quantity?: number;
  is_daily?: boolean;
  days_count?: number;
  currency?: string;
  split_type?: string;
}

export interface PublicTravelShareLink {
  token: string;
  access: TravelShareAccess;
  allow_add_expenses: boolean;
  expires_at: string | null;
  created_at: string | null;
}

export interface SharedExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  quantity: number;
  is_daily: boolean;
  days_count: number;
  currency: string;
  split_type: "shared" | "individual";
  created_by: "owner" | "guest";
  guest_id?: string;
  guest_name?: string;
  is_published?: boolean;
  created_at?: string;
}

export interface SharedCategoryTotal {
  category: string;
  amount: number;
  share: number;
}

export interface SharedLinkedTransaction {
  _id: string;
  title: string;
  price: number;
  createdAt?: string;
}

export interface SharedExpenseEvent {
  type: "expense_added" | "expense_deleted";
  expense?: SharedExpense;
}

export interface SharedTravelPayload {
  _id: string;
  title: string;
  total: number;
  total_amount?: number;
  whole_total?: number;
  personal_total?: number;
  travelers?: number;
  days?: number;
  currency?: string;
  status?: "dream" | "planned" | "completed";
  planned_month?: string;
  created_at?: string;
  access: TravelShareAccess;
  allow_add_expenses: boolean;
  expires_at: string | null;
  category_totals: SharedCategoryTotal[];
  expenses?: SharedExpense[];
  linked_transactions?: SharedLinkedTransaction[];
  has_guest_changes: boolean;
  has_published_changes: boolean;
  has_unpublished_changes: boolean;
}

export interface GuestExpenseResult {
  expense: SharedExpense;
  travel: SharedTravelPayload;
}

export interface PublishGuestExpensesResult {
  travel: SharedTravelPayload;
  events: SharedExpenseEvent[];
}

const toIso = (value?: Date | null): string | null =>
  value ? new Date(value).toISOString() : null;

const toSharedExpense = (expense: ITravelExpense): SharedExpense => ({
  id: expense.id ?? randomUUID(),
  title: expense.title,
  category: expense.category,
  amount: expense.amount,
  quantity: clampExpenseCount(expense.quantity, 1),
  is_daily: Boolean(expense.is_daily),
  days_count: clampExpenseCount(expense.days_count, 1),
  currency: expense.currency,
  split_type: expense.split_type === "individual" ? "individual" : "shared",
  created_by: expense.created_by === "guest" ? "guest" : "owner",
  guest_id: expense.guest_id,
  guest_name: expense.guest_name,
  is_published: expense.is_published,
  created_at: toIso(expense.created_at) ?? undefined,
});

const toPublicLink = (link: ITravelSharedLink): PublicTravelShareLink => ({
  token: link.token,
  access: link.access,
  allow_add_expenses: link.access !== "summary",
  expires_at: toIso(link.expires_at),
  created_at: toIso(link.created_at),
});

const toPublicLinks = (trip: ITravelCosts): PublicTravelShareLink[] =>
  [...(trip.shared_links ?? [])]
    .sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    })
    .map(toPublicLink);

const isExpired = (link: ITravelSharedLink): boolean =>
  Boolean(link.expires_at && new Date(link.expires_at).getTime() <= Date.now());

const buildCategoryTotals = (
  trip: ITravelCosts,
  expenses: ITravelExpense[]
): SharedCategoryTotal[] => {
  const tripDays = trip.days ?? 1;
  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const expense of expenses) {
    const value = getTravelExpenseTotal(expense, tripDays);
    grandTotal += value;
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + value);
  }

  return [...totals.entries()]
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      share: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
};

const hasGuestChanges = (trip: ITravelCosts, guestId: string): boolean =>
  Boolean(guestId) &&
  (trip.expenses ?? []).some(
    (expense) =>
      expense.created_by === "guest" && expense.guest_id === guestId
  );

const hasPublishedChanges = (
  trip: ITravelCosts,
  guestId: string
): boolean =>
  Boolean(guestId) &&
  (trip.expenses ?? []).some(
    (expense) =>
      expense.created_by === "guest" &&
      expense.guest_id === guestId &&
      isOwnerVisibleTravelExpense(expense)
  );

const hasUnpublishedChanges = (
  trip: ITravelCosts,
  guestId: string
): boolean =>
  Boolean(guestId) &&
  (trip.expenses ?? []).some((expense) => {
    if (expense.created_by !== "guest" || expense.guest_id !== guestId) {
      return false;
    }
    if (expense.is_deleted) return expense.delete_published !== true;
    return expense.is_published === false;
  });

const getLinkedTransactions = async (
  trip: ITravelCosts
): Promise<SharedLinkedTransaction[]> => {
  const linked = await Expense.find({ travel_id: String(trip._id) })
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  return linked.map((expense) => ({
    _id: String(expense._id),
    title: expense.title,
    price: expense.price,
    createdAt: expense.createdAt
      ? new Date(expense.createdAt).toISOString()
      : undefined,
  }));
};

const toSharedTravel = async (
  trip: ITravelCosts,
  link: ITravelSharedLink,
  guestId = ""
): Promise<SharedTravelPayload> => {
  const visibleExpenses = (trip.expenses ?? []).filter((expense) =>
    isGuestVisibleTravelExpense(expense, guestId)
  );
  const personalTotal =
    trip.personal_total ??
    (trip.travelers && trip.travelers > 0
      ? trip.total / trip.travelers
      : trip.total);
  const base: SharedTravelPayload = {
    _id: String(trip._id),
    title: trip.title,
    total: Math.round(personalTotal),
    total_amount: trip.total_amount,
    whole_total: Number.isFinite(trip.total) ? Math.round(trip.total) : undefined,
    personal_total: Math.round(personalTotal),
    travelers: trip.travelers,
    days: trip.days,
    currency: trip.currency,
    status: trip.status ?? "dream",
    planned_month: trip.planned_month,
    created_at: trip._id
      ? new mongoose.Types.ObjectId(String(trip._id))
          .getTimestamp()
          .toISOString()
      : undefined,
    access: link.access,
    allow_add_expenses: link.access !== "summary",
    expires_at: toIso(link.expires_at),
    category_totals: buildCategoryTotals(trip, visibleExpenses),
    has_guest_changes: hasGuestChanges(trip, guestId),
    has_published_changes: hasPublishedChanges(trip, guestId),
    has_unpublished_changes: hasUnpublishedChanges(trip, guestId),
    expenses: visibleExpenses.map(toSharedExpense),
  };

  if (link.access === "full") {
    base.linked_transactions = await getLinkedTransactions(trip);
  }

  return base;
};

const findSharedTravel = async (
  token: string
): Promise<{ trip: ITravelCosts; link: ITravelSharedLink }> => {
  const trip = await TravelCost.findOne({ "shared_links.token": token });
  if (!trip) throw notFound("Посилання недійсне");

  const link = (trip.shared_links ?? []).find((item) => item.token === token);
  if (!link || isExpired(link)) throw notFound("Посилання недійсне");

  return { trip, link };
};

class TravelShareService {
  createShareLink = async (
    travelId: string,
    userId: string,
    input: CreateTravelSharePayload
  ): Promise<{
    link: PublicTravelShareLink;
    shared_links: PublicTravelShareLink[];
  }> => {
    const access = SHARE_ACCESS.includes(input.access as TravelShareAccess)
      ? (input.access as TravelShareAccess)
      : undefined;
    if (!access) throw badRequest("Невірний рівень доступу");

    let expiresAt: Date | null = null;
    if (input.expires_in_days !== null) {
      const days = input.expires_in_days ?? 7;
      if (!EXPIRY_DAYS.includes(days)) {
        throw badRequest("Невірний термін дії посилання");
      }
      expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }

    const trip = await TravelCost.findOne({ _id: travelId, user_id: userId });
    if (!trip) throw notFound("Подорож не знайдена");

    const now = Date.now();
    const link: ITravelSharedLink = {
      token: randomBytes(24).toString("base64url"),
      access,
      allow_add_expenses: access !== "summary",
      expires_at: expiresAt,
      created_at: new Date(),
    };

    trip.shared_links = [
      ...(trip.shared_links ?? []).filter(
        (item) => !item.expires_at || new Date(item.expires_at).getTime() > now
      ),
      link,
    ];
    await trip.save();

    return {
      link: toPublicLink(link),
      shared_links: toPublicLinks(trip),
    };
  };

  revokeShareLink = async (
    travelId: string,
    userId: string,
    token: string
  ): Promise<{ shared_links: PublicTravelShareLink[] }> => {
    const trip = await TravelCost.findOne({ _id: travelId, user_id: userId });
    if (!trip) throw notFound("Подорож не знайдена");

    const before = trip.shared_links?.length ?? 0;
    trip.shared_links = (trip.shared_links ?? []).filter(
      (item) => item.token !== token
    );
    if ((trip.shared_links?.length ?? 0) === before) {
      throw notFound("Посилання не знайдено");
    }

    await trip.save();
    return { shared_links: toPublicLinks(trip) };
  };

  getSharedTravel = async (
    token: string,
    guestId = ""
  ): Promise<SharedTravelPayload> => {
    const { trip, link } = await findSharedTravel(token);
    return toSharedTravel(trip, link, guestId.trim());
  };

  getSharedLinkInfo = async (
    token: string
  ): Promise<{ travelId: string; expiresAt: string | null }> => {
    const { trip, link } = await findSharedTravel(token);
    return {
      travelId: String(trip._id),
      expiresAt: toIso(link.expires_at),
    };
  };

  addGuestExpense = async (
    token: string,
    guestId: string,
    guestName: string,
    input: GuestExpensePayload
  ): Promise<GuestExpenseResult> => {
    if (!guestId.trim()) throw badRequest("Не вдалося ідентифікувати гостя");

    const { trip, link } = await findSharedTravel(token);
    if (link.access === "summary") {
      throw forbidden("Додавання витрат вимкнено");
    }

    const title = String(input.title ?? "").trim().slice(0, 120);
    const amount = Number(input.amount);
    if (!title || !Number.isFinite(amount) || amount <= 0) {
      throw badRequest("Вкажіть назву та суму витрати");
    }

    const category = EXPENSE_CATEGORIES.includes(String(input.category))
      ? String(input.category)
      : "other";
    const currency = CURRENCIES.includes(String(input.currency).toUpperCase())
      ? String(input.currency).toUpperCase()
      : trip.currency || "UAH";
    const expense: ITravelExpense = {
      id: randomUUID(),
      title,
      category,
      amount: Number(amount.toFixed(2)),
      quantity: clampExpenseCount(input.quantity, 1),
      is_daily: Boolean(input.is_daily),
      days_count: clampExpenseCount(input.days_count, 1),
      currency,
      split_type: input.split_type === "individual" ? "individual" : "shared",
      created_by: "guest",
      guest_id: guestId.trim(),
      guest_name: guestName.trim() || "Гість",
      is_published: false,
      is_deleted: false,
      delete_published: false,
      created_at: new Date(),
    };

    trip.expenses = [...(trip.expenses ?? []), expense];
    await trip.save();

    return {
      expense: toSharedExpense(expense),
      travel: await toSharedTravel(trip, link, guestId.trim()),
    };
  };

  deleteGuestExpense = async (
    token: string,
    guestId: string,
    expenseId: string
  ): Promise<SharedTravelPayload> => {
    const normalizedGuestId = guestId.trim();
    if (!normalizedGuestId) {
      throw badRequest("Не вдалося ідентифікувати гостя");
    }

    const { trip, link } = await findSharedTravel(token);
    if (link.access === "summary") {
      throw forbidden("Керування витратами вимкнено");
    }

    const expense = (trip.expenses ?? []).find(
      (item) => item.id === expenseId
    );
    if (!expense) throw notFound("Витрату не знайдено");
    if (
      expense.created_by !== "guest" ||
      expense.guest_id !== normalizedGuestId
    ) {
      throw forbidden("Можна видаляти лише власні витрати");
    }

    if (expense.is_published === false && expense.is_deleted !== true) {
      trip.expenses = (trip.expenses ?? []).filter(
        (item) => item.id !== expenseId
      );
    } else {
      expense.is_deleted = true;
      expense.delete_published = false;
    }

    await trip.save();
    return toSharedTravel(trip, link, normalizedGuestId);
  };

  setGuestExpensesPublished = async (
    token: string,
    guestId: string,
    published: boolean
  ): Promise<PublishGuestExpensesResult> => {
    const normalizedGuestId = guestId.trim();
    if (!normalizedGuestId) {
      throw badRequest("Не вдалося ідентифікувати гостя");
    }

    const { trip, link } = await findSharedTravel(token);
    if (link.access === "summary") {
      throw forbidden("Керування витратами вимкнено");
    }

    const events: SharedExpenseEvent[] = [];
    const removedIds = new Set<string>();

    for (const expense of trip.expenses ?? []) {
      if (
        expense.created_by !== "guest" ||
        expense.guest_id !== normalizedGuestId
      ) {
        continue;
      }

      if (
        published &&
        expense.is_deleted &&
        expense.is_published === false
      ) {
        if (expense.id) removedIds.add(expense.id);
        continue;
      }

      const wasVisible = isOwnerVisibleTravelExpense(expense);

      if (published) {
        if (expense.is_deleted) {
          expense.delete_published = true;
        } else {
          expense.is_published = true;
        }
      } else if (expense.is_deleted) {
        expense.delete_published = false;
      } else {
        expense.is_published = false;
      }

      const isVisible = isOwnerVisibleTravelExpense(expense);
      if (wasVisible === isVisible) continue;

      adjustTravelTotals(trip, expense, isVisible ? 1 : -1);
      events.push({
        type: isVisible ? "expense_added" : "expense_deleted",
        expense: toSharedExpense(expense),
      });
    }

    if (removedIds.size > 0) {
      trip.expenses = (trip.expenses ?? []).filter(
        (item) => !item.id || !removedIds.has(item.id)
      );
    }

    await trip.save();

    return {
      travel: await toSharedTravel(trip, link, normalizedGuestId),
      events,
    };
  };
}

export default new TravelShareService();
