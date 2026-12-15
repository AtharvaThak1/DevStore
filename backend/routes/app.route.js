import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getApps,
  getMyApps,
  getAppBySlug,
  publishApp,
  recordDownload,
  updateMyApp,
  deleteMyApp,
} from "../controllers/app.controller.js";

const router = Router();

router.get("/", getApps);
router.get("/mine", requireAuth, getMyApps);
router.patch("/:appId", requireAuth, updateMyApp);
router.delete("/:appId", requireAuth, deleteMyApp);
router.get("/:appSlug", getAppBySlug);
router.post("/:appSlug/releases/:releaseId/download", recordDownload);
router.post("/", requireAuth, publishApp);

export default router;
