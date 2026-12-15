import { App } from "../models/app.model.js";
import { Release } from "../models/release.model.js";

import mongoose from "mongoose";

function normalizeSlug(raw) {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function escapeRegex(raw) {
  return String(raw).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function parseSizeBytes(raw) {
  if (raw === undefined || raw === null) {
    return { value: null };
  }
  if (typeof raw === "string" && raw.trim() === "") {
    return { value: null };
  }
  if (typeof raw === "boolean") {
    return { error: "sizeBytes must be a positive whole number" };
  }

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { error: "sizeBytes must be a positive whole number" };
  }

  return { value: parsed };
}

function parseScreenshots(raw) {
  if (raw === undefined || raw === null) {
    return { value: [] };
  }
  if (!Array.isArray(raw)) {
    return { error: "screenshots must be an array of https:// URLs" };
  }

  const cleaned = raw
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);

  for (const url of cleaned) {
    if (!isValidHttpsUrl(url)) {
      return { error: "Every screenshot URL must be a valid https:// URL" };
    }
  }

  return { value: cleaned };
}

export async function getApps(req, res) {
  try {
    const { category, q, sort } = req.query;
    const filter = { status: "published" };

    if (
      typeof category === "string" &&
      category.trim() &&
      category.trim() !== "All"
    ) {
      filter.category = category.trim();
    }

    if (typeof q === "string" && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), "i");
      filter.$or = [
        { title: regex },
        { summary: regex },
        { packageName: regex },
      ];
    }

    const sortOption =
      sort === "newest"
        ? { createdAt: -1 }
        : { totalDownloads: -1, createdAt: -1 };

    const apps = await App.find(filter)
      .sort(sortOption)
      .populate(
        "latestReleaseId",
        "version downloadUrl sizeBytes minAndroidVersion",
      )
      .populate("developerId", "displayName username avatarUrl provider")
      .lean();

    return res.json({ apps });
  } catch (err) {
    console.error("[getApps]", err);
    return res.status(500).json({ error: "Failed to load apps" });
  }
}

export async function getMyApps(req, res) {
  try {
    const apps = await App.find({ developerId: req.user._id })
      .sort({ createdAt: -1 })
      .populate("latestReleaseId")
      .lean();

    return res.json({ apps });
  } catch (err) {
    console.error("[getMyApps]", err);
    return res.status(500).json({ error: "Failed to load your apps" });
  }
}

export async function getAppBySlug(req, res) {
  try {
    const slug = String(req.params.appSlug || "")
      .trim()
      .toLowerCase();

    const app = await App.findOne({ appSlug: slug, status: "published" })
      .populate("developerId", "displayName username avatarUrl provider")
      .lean();

    if (!app) {
      return res.status(404).json({ error: "App not found" });
    }

    const releases = await Release.find({ appId: app._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ app, releases });
  } catch (err) {
    console.error("[getAppBySlug]", err);
    return res.status(500).json({ error: "Failed to load app details" });
  }
}

export async function publishApp(req, res) {
  let createdAppId = null;

  try {
    const {
      appId,
      title,
      appSlug,
      packageName,
      summary,
      description,
      category,
      iconUrl,
      screenshots,
      status,
      version,
      changelog,
      minAndroidVersion,
      downloadUrl,
      sizeBytes,
    } = req.body || {};

    const cleanVersion = typeof version === "string" ? version.trim() : "";
    const cleanDownloadUrl =
      typeof downloadUrl === "string" ? downloadUrl.trim() : "";

    if (!cleanVersion || !cleanDownloadUrl) {
      return res
        .status(400)
        .json({ error: "version and downloadUrl are required" });
    }

    const sizeResult = parseSizeBytes(sizeBytes);
    if (sizeResult.error) {
      return res.status(400).json({ error: sizeResult.error });
    }

    let app;

    if (appId) {
      app = await App.findById(appId);
      if (!app) {
        return res.status(404).json({ error: "App not found" });
      }

      if (app.developerId.toString() !== req.user._id.toString()) {
        return res
          .status(403)
          .json({ error: "You do not have permission to update this app" });
      }
    } else {
      const cleanTitle = typeof title === "string" ? title.trim() : "";
      const slug = normalizeSlug(appSlug || cleanTitle);

      if (!cleanTitle || !slug) {
        return res
          .status(400)
          .json({ error: "title and a valid appSlug are required" });
      }

      const cleanIconUrl =
        typeof iconUrl === "string" && iconUrl.trim()
          ? iconUrl.trim()
          : undefined;

      if (cleanIconUrl && !isValidHttpsUrl(cleanIconUrl)) {
        return res
          .status(400)
          .json({ error: "iconUrl must be a valid https:// URL" });
      }

      const screenshotsResult = parseScreenshots(screenshots);
      if (screenshotsResult.error) {
        return res.status(400).json({ error: screenshotsResult.error });
      }

      let safeStatus = "published";
      if (status !== undefined && status !== null && status !== "") {
        if (status !== "published" && status !== "draft") {
          return res
            .status(400)
            .json({ error: "status must be either published or draft" });
        }
        safeStatus = status;
      }

      app = await App.create({
        developerId: req.user._id,
        title: cleanTitle,
        appSlug: slug,
        ...(typeof packageName === "string" && packageName.trim()
          ? { packageName: packageName.trim() }
          : {}),
        ...(typeof summary === "string" ? { summary: summary.trim() } : {}),
        ...(typeof description === "string"
          ? { description: description.trim() }
          : {}),
        ...(typeof category === "string" && category.trim()
          ? { category: category.trim() }
          : {}),
        ...(cleanIconUrl ? { iconUrl: cleanIconUrl } : {}),
        screenshots: screenshotsResult.value,
        status: safeStatus,
      });

      createdAppId = app._id;
    }

    const release = await Release.create({
      appId: app._id,
      version: cleanVersion,
      ...(typeof changelog === "string" ? { changelog: changelog.trim() } : {}),
      ...(typeof minAndroidVersion === "string" && minAndroidVersion.trim()
        ? { minAndroidVersion: minAndroidVersion.trim() }
        : {}),
      downloadUrl: cleanDownloadUrl,
      sizeBytes: sizeResult.value,
    });

    app.latestReleaseId = release._id;
    await app.save();

    return res.status(201).json({ app, release });
  } catch (err) {
    if (createdAppId) {
      try {
        await App.findByIdAndDelete(createdAppId);
      } catch (cleanupErr) {
        console.error("[publishApp cleanup]", cleanupErr);
      }
    }

    if (err?.name === "ValidationError") {
      const message = Object.values(err.errors || {})
        .map((entry) => entry.message)
        .join(", ");
      return res
        .status(400)
        .json({ error: message || "Invalid app or release data" });
    }

    if (err?.name === "CastError") {
      return res.status(400).json({ error: "Invalid appId format" });
    }

    if (err?.code === 11000) {
      if (err.keyPattern?.appSlug || err.keyValue?.appSlug) {
        return res.status(409).json({ error: "That appSlug is already taken" });
      }
      if (
        err.keyPattern?.version ||
        err.keyPattern?.appId ||
        err.keyValue?.version
      ) {
        return res
          .status(409)
          .json({ error: "That version already exists for this app" });
      }
      return res.status(409).json({ error: "Duplicate record already exists" });
    }

    console.error("[publishApp]", err);
    return res.status(500).json({ error: "Failed to publish app" });
  }
}

export async function recordDownload(req, res) {
  try {
    const slug = String(req.params.appSlug || "")
      .trim()
      .toLowerCase();
    const { releaseId } = req.params;

    if (!mongoose.isValidObjectId(releaseId)) {
      return res.status(400).json({ error: "Invalid releaseId" });
    }

    const app = await App.findOne({ appSlug: slug, status: "published" })
      .select("_id")
      .lean();

    if (!app) {
      return res.status(404).json({ error: "App not found" });
    }

    const release = await Release.findOneAndUpdate(
      { _id: releaseId, appId: app._id },
      { $inc: { downloadCount: 1 } },
      { new: true },
    )
      .select("downloadCount")
      .lean();

    if (!release) {
      return res.status(404).json({ error: "Release not found for this app" });
    }

    const updatedApp = await App.findByIdAndUpdate(
      app._id,
      { $inc: { totalDownloads: 1 } },
      { new: true },
    )
      .select("totalDownloads")
      .lean();

    return res.json({
      downloadCount: release.downloadCount,
      totalDownloads: updatedApp?.totalDownloads ?? 0,
    });
  } catch (err) {
    console.error("[recordDownload]", err);
    return res.status(500).json({ error: "Failed to record download" });
  }
}

const ALLOWED_CATEGORIES = new Set([
  "Utilities",
  "Tools",
  "Productivity",
  "Media",
  "Games",
  "Education",
]);

export async function updateMyApp(req, res) {
  try {
    const { appId } = req.params;
    if (!mongoose.isValidObjectId(appId)) {
      return res.status(400).json({ error: "Invalid appId" });
    }

    const app = await App.findById(appId);
    if (!app) {
      return res.status(404).json({ error: "App not found" });
    }

    if (app.developerId.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ error: "You do not have permission to edit this app" });
    }

    if (app.status === "removed") {
      return res.status(403).json({
        error: "This app was removed by moderation and cannot be republished",
      });
    }

    const {
      title,
      summary,
      description,
      category,
      iconUrl,
      screenshots,
      status,
    } = req.body || {};

    if (title !== undefined) {
      const cleanTitle = typeof title === "string" ? title.trim() : "";
      if (!cleanTitle) {
        return res.status(400).json({ error: "title cannot be empty" });
      }
      app.title = cleanTitle;
    }

    if (summary !== undefined) {
      app.summary = typeof summary === "string" ? summary.trim() : "";
    }

    if (description !== undefined) {
      app.description =
        typeof description === "string" ? description.trim() : "";
    }

    if (category !== undefined) {
      const cleanCategory = typeof category === "string" ? category.trim() : "";
      if (!ALLOWED_CATEGORIES.has(cleanCategory)) {
        return res.status(400).json({ error: "Invalid category" });
      }
      app.category = cleanCategory;
    }

    if (iconUrl !== undefined) {
      const cleanIcon = typeof iconUrl === "string" ? iconUrl.trim() : "";
      if (cleanIcon && !isValidHttpsUrl(cleanIcon)) {
        return res
          .status(400)
          .json({ error: "iconUrl must be a valid https:// URL" });
      }
      app.iconUrl = cleanIcon || undefined;
    }

    if (screenshots !== undefined) {
      const screenshotsResult = parseScreenshots(screenshots);
      if (screenshotsResult.error) {
        return res.status(400).json({ error: screenshotsResult.error });
      }
      app.screenshots = screenshotsResult.value;
    }

    if (status !== undefined) {
      if (status !== "published" && status !== "draft") {
        return res
          .status(400)
          .json({ error: "status must be either published or draft" });
      }
      app.status = status;
    }

    await app.save();
    await app.populate("latestReleaseId");

    return res.json({ app });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const message = Object.values(err.errors || {})
        .map((entry) => entry.message)
        .join(", ");
      return res.status(400).json({ error: message || "Invalid app update" });
    }
    console.error("[updateMyApp]", err);
    return res.status(500).json({ error: "Failed to update app" });
  }
}

export async function deleteMyApp(req, res) {
  try {
    const { appId } = req.params;
    if (!mongoose.isValidObjectId(appId)) {
      return res.status(400).json({ error: "Invalid appId" });
    }

    const app = await App.findById(appId);
    if (!app) {
      return res.status(404).json({ error: "App not found" });
    }

    if (app.developerId.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ error: "You do not have permission to delete this app" });
    }

    await Release.deleteMany({ appId: app._id });
    await App.findByIdAndDelete(app._id);

    return res.json({ deletedId: app._id });
  } catch (err) {
    console.error("[deleteMyApp]", err);
    return res.status(500).json({ error: "Failed to delete app" });
  }
}
