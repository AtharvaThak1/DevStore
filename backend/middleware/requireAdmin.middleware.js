// backend/middleware/requireAdmin.js
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const adminEmails = String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const userEmail = String(req.user.email || "").toLowerCase();
  const isAdmin =
    req.user.role === "admin" || (userEmail && adminEmails.includes(userEmail));

  if (!isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }

  return next();
}
