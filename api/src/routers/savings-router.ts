import savingsController from "../controllers/savings-controller";

const { Router } = require("express");

const router = new Router();

router.get("/", savingsController.getWallet);
router.post("/deposit", savingsController.deposit);
router.post("/withdraw", savingsController.withdraw);

export default router;
