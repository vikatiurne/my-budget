import travelCostController from "../controllers/travelcost-controller";
import travelShareController from "../controllers/travel-share-controller";

const { Router } = require("express");

const router = new Router();

router.post("/:id/share", travelShareController.createShareLink);
router.delete("/:id/share/:token", travelShareController.revokeShareLink);
router.get("/:id", travelCostController.getCalculationById);
router.get("/:id/events", travelShareController.streamEvents);
router.post("/:id/expenses", travelCostController.addExpense);
router.put("/:id/expenses/:expenseId", travelCostController.updateExpense);
router.delete("/:id/expenses/:expenseId", travelCostController.deleteExpense);

export default router;
