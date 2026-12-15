import passport from "../config/passport.js";
import { signAuthToken } from "../utils/token.js";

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
        // hash fragment is never sent to servers / logs
        return res.redirect(`${clientUrl}/oauth-success#token=${token}`);
      } catch {
        return res.redirect(`${clientUrl}/login?error=oauth_failed`);
      }
    })(req, res, next);
  };
}

export function getMe(req, res) {
  return res.json({ user: req.user });
}

// Stateless JWT: the client just deletes its token
export function logout(_req, res) {
  return res.json({ ok: true });
}
