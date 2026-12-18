import {
  AuthCredentials,
  AuthUser,
  IBudget,
  IExpense,
  ITravelCosts,
  ICalculationInfo,
  IBudgetUpdate,
  Income,
  IncomeRecord,
  CreateIncomePayload,
  IMonthlyDashboardSummary,
  ISaveTravelPayload,
  ITravelCalculation,
  ITravelExpense,
  ITravelSharedLink,
  ISharedTravel,
  TravelMetaPayload,
  TravelShareAccess,
  SavingsWallet,
  SavingsDepositPayload,
  SavingsWithdrawPayload,
  Settlement,
} from "@/types/types";
import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

//user
export const login = async (
  email: string,
  password: string
): Promise<AuthUser> => {
  const res = await api.post("/user/login", { email, password });
  return res.data;
};
export const registration = async (
  data: AuthCredentials
): Promise<AuthUser> => {
  const res = await api.post("/user/registration", { data });
  return res.data;
};
export const getCurrentUser = async (): Promise<AuthUser> => {
  const res = await api.get("/user/me");
  return res.data;
};
export const logout = async (): Promise<void> => {
  await api.post("/user/logout");
};
export const syncBackendSession = async (): Promise<AuthUser> => {
  const res = await api.post("/auth/sync");
  return res.data;
};
export const getUser = async (id: string): Promise<AuthUser> => {
  const res = await api.get(`/user/getUserById/${id}`);
  return res.data;
};

//budget
export const createBudget = async (budgetdata: IBudget): Promise<IBudget[]> => {
  const res = await api.post("/budget/createBudget", { budgetdata });
  return res.data;
};
export const getBudget = async (
  userId: string,
  mounth: string,
  year: string
): Promise<IBudgetUpdate[]> => {
  const res = await api.get(
    `/budget/getBudget/${userId}?mounth=${mounth}&year=${year}`
  );
  return res.data;
};
export const getBudgetById = async (
  budgetId: string
): Promise<IBudgetUpdate> => {
  const res = await api.get(`/budget/getBudgetById/${budgetId}`);
  return res.data;
};
export const getBudgets = async (userId: string): Promise<IBudgetUpdate[]> => {
  const res = await api.get(`/budget/getAllBudgets/${userId}`);
  return res.data;
};
export const getDashboard = async (
  mounth: string,
  year: string
): Promise<IMonthlyDashboardSummary> => {
  const res = await api.get(
    `/budget/getDashboard?mounth=${mounth}&year=${year}`
  );
  return res.data;
};
export const updateBudget = async (
  budgetId: string,
  income: number
): Promise<IBudgetUpdate> => {
  const res = await api.put(`/budget/updateBudget/${budgetId}`, { income });
  return res.data;
};

export const updateBudgetDetails = async (
  budgetId: string,
  data: Partial<IBudget>
): Promise<IBudgetUpdate> => {
  const res = await api.put(`/budget/updateBudgetDetails/${budgetId}`, data);
  return res.data;
};
export const deleteBudget = async (
  budgetId: string
): Promise<IBudgetUpdate> => {
  const res = await api.delete(`/budget/deleteBudget/${budgetId}`);
  return res.data;
};

export const duplicateBudget = async (
  budgetId: string,
  target?: { targetMonth: number; targetYear: number }
): Promise<IBudgetUpdate> => {
  const res = await api.post(`/budget/duplicateBudget/${budgetId}`, target ?? {});
  return res.data;
};

//incomes
export const getIncomes = async (budgetId: string): Promise<Income[]> => {
  const res = await api.get(`/income/getIncomes/${budgetId}`);
  return res.data;
};

export const createIncome = async (incomedata: Income): Promise<Income[]> => {
  const res = await api.post("/income/createIncome", { incomedata });
  return res.data;
};

export const updateIncome = async (incomedata: Income): Promise<Income[]> => {
  const res = await api.put(
    `/income/updateIncome/${incomedata._id}`,
    { incomedata }
  );
  return res.data;
};

export const getIncomesByMonth = async (
  month: string
): Promise<IncomeRecord[]> => {
  const res = await api.get("/incomes", { params: { month } });
  return res.data;
};

export const createIncomeRecord = async (
  data: CreateIncomePayload
): Promise<IncomeRecord[]> => {
  const res = await api.post("/incomes", data);
  return res.data;
};

export const deleteIncomeRecord = async (
  id: string
): Promise<{ id: string; budgetId: string }> => {
  const res = await api.delete(`/incomes/${id}`);
  return res.data;
};

//savings
export const getSavingsWallet = async (): Promise<SavingsWallet> => {
  const res = await api.get("/savings");
  return res.data;
};

export const depositSavings = async (
  data: SavingsDepositPayload
): Promise<SavingsWallet> => {
  const res = await api.post("/savings/deposit", data);
  return res.data;
};

export const withdrawSavings = async (
  data: SavingsWithdrawPayload
): Promise<SavingsWallet> => {
  const res = await api.post("/savings/withdraw", data);
  return res.data;
};

//expense
export const getExpenses = async (
  budgetId: string,
  from: string,
  till: string,
  page: number,
  limit: number
): Promise<{ items: IExpense[]; hasMore: boolean }> => {
  const params = new URLSearchParams({
    from,
    till,
    page: String(page),
    limit: String(limit),
  });
  const res = await api.get<IExpense[]>(
    `/expense/getExpenses/${budgetId}?${params.toString()}`
  );
  return {
    items: res.data,
    hasMore: res.headers["x-has-more"] === "true",
  };
};
export const createExpense = async (data: IExpense): Promise<IExpense> => {
  const res = await api.post("/expense/createExpense", { data });
  return res.data;
};
export const updateExpense = async (
  id: string,
  budgetId: string,
  data: IExpense
): Promise<IExpense> => {
  const res = await api.put(`/expense/updateExpense/${id}/${budgetId}`, {
    data,
  });
  return res.data;
};
export const deleteExpense = async (id: string): Promise<IExpense> => {
  const res = await api.delete(`/expense/deleteExpense/${id}`);
  return res.data;
};
export const updateExpenseTravel = async (
  id: string,
  travelId: string | null
): Promise<IExpense> => {
  const res = await api.patch(`/expense/updateExpenseTravel/${id}`, {
    travel_id: travelId,
  });
  return res.data;
};
export const getExpensesByTravel = async (
  travelId: string
): Promise<IExpense[]> => {
  const res = await api.get(`/expense/getExpensesByTravel/${travelId}`);
  return res.data;
};

//travel
export const saveTravel = async (
  data: ISaveTravelPayload
): Promise<ICalculationInfo[]> => {
  const res = await api.post("/calculation/createCalculation", { data });
  return res.data;
};

export const createTravel = async (
  data: ITravelCosts
): Promise<ICalculationInfo[]> => {
  const res = await api.post("/calculation/createCalculation", { data });
  return res.data;
};

export const getTravelById = async (id: string): Promise<ITravelCalculation> => {
  const res = await api.get(`/calculation/getCalculation/${id}`);
  return res.data;
};

export const getList = async (): Promise<ICalculationInfo[]> => {
  const res = await api.get("/calculation/getAllCalculations");
  return res.data;
};

export const updateTravelCost = async (
  id: string,
  data: ISaveTravelPayload
): Promise<ITravelCalculation> => {
  const res = await api.put(`/calculation/updateCalculation/${id}`, { data });
  return res.data;
};

export const updateTravelMeta = async (
  id: string,
  data: TravelMetaPayload
): Promise<ITravelCalculation> => {
  const res = await api.put(`/calculation/updateCalculation/${id}`, { data });
  return res.data;
};

export const deleteTravelCost = async (
  id: string
): Promise<ICalculationInfo[]> => {
  const res = await api.delete(`/calculation/removeCalculation/${id}`);

  return res.data;
};

export const addTravelExpense = async (
  id: string,
  data: ITravelExpense
): Promise<ITravelCalculation> => {
  const res = await api.post(`/travels/${id}/expenses`, { data });
  return res.data;
};

export const updateTravelExpense = async (
  id: string,
  expenseId: string,
  data: ITravelExpense
): Promise<ITravelCalculation> => {
  const res = await api.put(`/travels/${id}/expenses/${expenseId}`, { data });
  return res.data;
};

export const deleteTravelExpense = async (
  id: string,
  expenseId: string
): Promise<ITravelCalculation> => {
  const res = await api.delete(`/travels/${id}/expenses/${expenseId}`);
  return res.data;
};

// trip-budget
export const getTripBudget = async (
  id: string
): Promise<ITravelCalculation> => {
  const res = await api.get(`/trip-budget/trips/${encodeURIComponent(id)}`);
  return res.data;
};

export const putParticipants = async (
  id: string,
  participants: { id: string; name: string }[]
): Promise<{ participants: { id: string; name: string }[] }> => {
  const res = await api.put(
    `/trip-budget/trips/${encodeURIComponent(id)}/participants`,
    { participants }
  );
  return res.data;
};

export const addParticipant = async (
  id: string,
  name: string
): Promise<{ participant: { id: string; name: string } }> => {
  const res = await api.post(
    `/trip-budget/trips/${encodeURIComponent(id)}/participants`,
    { name }
  );
  return res.data;
};

export const removeParticipant = async (
  id: string,
  pid: string
): Promise<{ participants: { id: string; name: string }[] }> => {
  const res = await api.delete(
    `/trip-budget/trips/${encodeURIComponent(id)}/participants/${encodeURIComponent(pid)}`
  );
  return res.data;
};

export const getRates = async (): Promise<{
  rates: Record<string, number>;
  source: string;
  fetchedAt: string;
}> => {
  const res = await api.get("/trip-budget/rates");
  return res.data;
};

export const getSettlements = async (
  id: string
): Promise<Settlement[]> => {
  const res = await api.get(
    `/trips/${encodeURIComponent(id)}/settlements`
  );
  return res.data;
};

export const paySettlement = async (
  id: string
): Promise<Settlement> => {
  const res = await api.patch(`/settlements/${encodeURIComponent(id)}`, {
    status: "paid",
  });
  return res.data;
};

export interface CreateTravelSharePayload {
  access: TravelShareAccess;
  expires_in_days: number | null;
}

export interface GuestExpenseInput {
  title: string;
  category: string;
  amount: number;
  quantity?: number;
  is_daily?: boolean;
  days_count?: number;
  currency: string;
  split_type: "shared" | "individual";
}

export const createTravelShareLink = async (
  id: string,
  data: CreateTravelSharePayload
): Promise<{ link: ITravelSharedLink; shared_links: ITravelSharedLink[] }> => {
  const res = await api.post(`/travels/${id}/share`, data);
  return res.data;
};

export const revokeTravelShareLink = async (
  id: string,
  token: string
): Promise<{ shared_links: ITravelSharedLink[] }> => {
  const res = await api.delete(`/travels/${id}/share/${token}`);
  return res.data;
};

export const getSharedTravel = async (
  token: string,
  guestId?: string
): Promise<ISharedTravel> => {
  const res = await api.get(`/share/travel/${token}`, {
    headers: guestId ? { "x-guest-id": guestId } : undefined,
  });
  return res.data;
};

export const addSharedExpense = async (
  token: string,
  guestId: string,
  data: GuestExpenseInput
): Promise<{ expense: ITravelExpense; travel: ISharedTravel }> => {
  const res = await api.post(`/share/travel/${token}/expenses`, data, {
    headers: { "x-guest-id": guestId },
  });
  return res.data;
};

export const deleteSharedExpense = async (
  token: string,
  expenseId: string,
  guestId: string
): Promise<ISharedTravel> => {
  const res = await api.delete(
    `/share/travel/${token}/expenses/${expenseId}`,
    { headers: { "x-guest-id": guestId } }
  );
  return res.data;
};

export const publishSharedExpenses = async (
  token: string,
  guestId: string,
  published: boolean
): Promise<ISharedTravel> => {
  const action = published ? "publish" : "hide";
  const res = await api.post(
    `/share/travel/${token}/${action}`,
    undefined,
    { headers: { "x-guest-id": guestId } }
  );
  return res.data;
};
