import incomeController from "../controllers/income-controller";

const { Router } = require("express");

const router = new Router();

router.get("/getIncomes/:budgetId", incomeController.getIncomes);
router.get("/", incomeController.getIncomes);
router.post("/createIncome", incomeController.createIncome);
router.post("/", incomeController.createIncome);
router.put("/updateIncome/:incomeId", incomeController.updateIncomes);
router.delete("/:incomeId", incomeController.deleteIncome);

export default router;
