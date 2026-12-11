import userController from "../controllers/user-controller";
import requireAuth from "../middleware/require-auth";

const { Router } = require("express");

const router = new Router();

router.post("/login", userController.login);
router.post("/registration", userController.registration);
router.post("/google-sync", userController.googleSync);
router.get("/me", requireAuth, userController.me);
router.post("/logout", userController.logout);
router.get("/getUserById/:id", requireAuth, userController.getUserById);

export default router;
