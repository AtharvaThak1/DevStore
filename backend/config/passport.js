import dotenv from "dotenv";
dotenv.config();

import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import { User } from "../models/user.model.js";

function normalizeHandle(raw) {
  const cleaned = (raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 24);
  return cleaned || "dev";
}

function extractEmail(profile) {
  const emails = Array.isArray(profile.emails) ? profile.emails : [];
  const chosen =
    emails.find((entry) => entry?.primary && entry?.verified)?.value ||
    emails.find((entry) => entry?.verified)?.value ||
    emails[0]?.value;

  const trimmed = chosen?.trim().toLowerCase();
  return trimmed || undefined;
}

function buildEmailExistsError(provider) {
  const emailError = new Error(`This email is already linked to ${provider}`);
  emailError.code = "EMAIL_EXISTS";
  return emailError;
}

async function generateUniqueUsername(raw) {
  const base = normalizeHandle(raw);
  let candidate = base;
  let suffix = 1;

  while (await User.exists({ username: candidate })) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }

  return candidate;
}

async function findOrCreateOAuthUser(provider, profile) {
  const providerId = String(profile.id);
  const email = extractEmail(profile);
  const displayName =
    profile.displayName?.trim() ||
    profile.username?.trim() ||
    email?.split("@")[0] ||
    "Developer";
  const avatarUrl = profile.photos?.[0]?.value || undefined;

  const existing = await User.findOne({ provider, providerId });
  if (existing) {
    existing.displayName = displayName;
    if (avatarUrl) existing.avatarUrl = avatarUrl;

    if (email && !existing.email) {
      const emailOwner = await User.findOne({
        email,
        _id: { $ne: existing._id },
      })
        .select("_id provider")
        .lean();

      if (emailOwner) {
        throw buildEmailExistsError(emailOwner.provider);
      }
      existing.email = email;
    }

    try {
      await existing.save();
    } catch (err) {
      if (
        err.code === 11000 &&
        (err.keyPattern?.email || err.keyValue?.email)
      ) {
        throw buildEmailExistsError("another provider");
      }
      throw err;
    }

    return existing;
  }

  if (email) {
    const emailOwner = await User.findOne({ email })
      .select("_id provider")
      .lean();

    if (emailOwner) {
      throw buildEmailExistsError(emailOwner.provider);
    }
  }

  const rawHandle = profile.username || email?.split("@")[0] || displayName;
  const username = await generateUniqueUsername(rawHandle);

  try {
    return await User.create({
      provider,
      providerId,
      ...(email ? { email } : {}),
      displayName,
      username,
      ...(avatarUrl ? { avatarUrl } : {}),
    });
  } catch (err) {
    if (err.code === 11000 && (err.keyPattern?.email || err.keyValue?.email)) {
      const emailOwner = email
        ? await User.findOne({ email }).select("provider").lean()
        : null;
      throw buildEmailExistsError(emailOwner?.provider || "another provider");
    }
    throw err;
  }
}

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const user = await findOrCreateOAuthUser("google", profile);
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    },
  ),
);

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK_URL,
      scope: ["user:email"],
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const user = await findOrCreateOAuthUser("github", profile);
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    },
  ),
);

export default passport;
