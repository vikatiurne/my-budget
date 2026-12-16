import travelShareController from "../controllers/travel-share-controller";
import optionalAuth from "../middleware/optional-auth";

const { Router } = require("express");

const router = new Router();

router.get(
  "/:token/events",
  travelShareController.streamGuestEvents
);
router.get(
  "/:token",
  optionalAuth,
  travelShareController.getSharedTravel
);
router.post(
  "/:token/expenses",
  optionalAuth,
  travelShareController.addGuestExpense
);
router.delete(
  "/:token/expenses/:expenseId",
  optionalAuth,
  travelShareController.deleteGuestExpense
);
router.post(
  "/:token/publish",
  optionalAuth,
  travelShareController.publishGuestExpenses
);
router.post(
  "/:token/hide",
  optionalAuth,
  travelShareController.hideGuestExpenses
);
router.patch(
  "/:token/expenses/publish",
  optionalAuth,
  travelShareController.updateGuestVisibility
);

export default router;
