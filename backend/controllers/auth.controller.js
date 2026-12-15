import passport from "../config/passport.js";
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} from "../utils/token.js";

export function handleOAuthCallback(provider) {
  return (req, res, next) => {
    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");

    passport.authenticate(provider, { session: false }, (err, user) => {
      if (err) console.error(`[${provider} oauth]`, err);
      if (err?.code === "EMAIL_EXISTS") {
        return res.redirect(`${clientUrl}/login?error=email_exists`);
      }

      if (err || !user) {
        return res.redirect(`${clientUrl}/login?error=oauth_failed`);
      }

      try {
        const token = signAuthToken(user);
        setAuthCookie(res, token);
        return res.redirect(clientUrl);
      } catch {
        return res.redirect(`${clientUrl}/login?error=oauth_failed`);
      }
    })(req, res, next);
  };
}

export function getMe(req, res) {
  return res.json({ user: req.user });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  return res.json({ ok: true });
}
