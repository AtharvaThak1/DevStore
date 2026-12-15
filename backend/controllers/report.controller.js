// backend/controllers/reportController.js
import mongoose from "mongoose";
import { App } from "../models/app.model.js";
import { Report } from "../models/report.model.js";

const VALID_REASONS = new Set(["malware", "broken_link", "copyright", "other"]);

export async function createReport(req, res) {
  try {
    const { appId, reason, details } = req.body || {};

    if (!mongoose.isValidObjectId(appId)) {
      return res.status(400).json({ error: "Invalid appId" });
    }

    const cleanReason = typeof reason === "string" ? reason.trim() : "";
    if (!VALID_REASONS.has(cleanReason)) {
      return res.status(400).json({ error: "Invalid report reason" });
    }

    const app = await App.findById(appId).select("_id status").lean();
    if (!app || app.status === "removed") {
      return res.status(404).json({ error: "App not found" });
    }

    const report = await Report.create({
      appId: app._id,
      reason: cleanReason,
      details: typeof details === "string" ? details.trim().slice(0, 1000) : "",
    });

    return res.status(201).json({ report });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const message = Object.values(err.errors || {})
        .map((entry) => entry.message)
        .join(", ");
      return res.status(400).json({ error: message || "Invalid report" });
    }
    console.error("[createReport]", err);
    return res.status(500).json({ error: "Failed to submit report" });
  }
}

export async function listReports(req, res) {
  try {
    const { status } = req.query;
    const filter = {};
    if (status === "open" || status === "resolved" || status === "dismissed") {
      filter.status = status;
    }

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .populate("appId", "title appSlug packageName status totalDownloads")
      .lean();

    return res.json({ reports });
  } catch (err) {
    console.error("[listReports]", err);
    return res.status(500).json({ error: "Failed to load reports" });
  }
}

export async function moderateReport(req, res) {
  try {
    const { reportId } = req.params;
    const { action } = req.body || {};

    if (!mongoose.isValidObjectId(reportId)) {
      return res.status(400).json({ error: "Invalid reportId" });
    }

    if (
      action !== "dismiss" &&
      action !== "remove_app" &&
      action !== "restore_app"
    ) {
      return res.status(400).json({
        error: "action must be dismiss, remove_app, or restore_app",
      });
    }

    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    if (action === "dismiss") {
      report.status = "dismissed";
      await report.save();
    } else if (action === "remove_app") {
      await App.findByIdAndUpdate(report.appId, { status: "removed" });
      await Report.updateMany(
        { appId: report.appId },
        { $set: { status: "resolved" } },
      );
      report.status = "resolved";
    } else if (action === "restore_app") {
      await App.findByIdAndUpdate(report.appId, { status: "published" });
      report.status = "resolved";
      await report.save();
    }

    await report.populate(
      "appId",
      "title appSlug packageName status totalDownloads",
    );

    return res.json({ report });
  } catch (err) {
    console.error("[moderateReport]", err);
    return res
      .status(500)
      .json({ error: "Failed to process moderation action" });
  }
}
