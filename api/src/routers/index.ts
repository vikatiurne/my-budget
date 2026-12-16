import userRouter from "./user-router";
import budgetRouter from "./budget-router";
import expenseRouter from "./expense-router";
import travelCostRouter from "./travelcost-router";
import travelsRouter from "./travels-router";
import travelShareRouter from "./travel-share-router";
import incomeRouter from "./income-router";
import savingsRouter from "./savings-router";
import requireAuth from "../middleware/require-auth";

const { Router } = require("express");

const router = new Router();

router.use("/user", userRouter);
router.use("/share/travel", travelShareRouter);
router.use(requireAuth);
router.use("/budget", budgetRouter);
router.use("/expense", expenseRouter);
router.use("/calculation", travelCostRouter);
router.use("/travels", travelsRouter);
router.use("/income", incomeRouter);
router.use("/incomes", incomeRouter);
router.use("/savings", savingsRouter);

console.log("Budget routes registered: /api/budget/* (updateBudgetDetails, duplicateBudget, ...)");

export default router;
