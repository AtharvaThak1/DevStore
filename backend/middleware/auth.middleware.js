import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { COOKIE_NAME, clearAuthCookie } from "../utils/token.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select("-__v").lean();

    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({ error: "Account not found" });
    }

    req.user = user;
    return next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}
