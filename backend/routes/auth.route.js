import { Router } from "express";
import passport from "../config/passport.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  handleOAuthCallback,
  getMe,
  logout,
} from "../controllers/auth.controller.js";

const router = Router();

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);
router.get("/google/callback", handleOAuthCallback("google"));

router.get(
  "/github",
  passport.authenticate("github", {
    scope: ["user:email"],
    session: false,
  }),
);
router.get("/github/callback", handleOAuthCallback("github"));

router.get("/me", requireAuth, getMe);
router.post("/logout", logout);

export default router;
