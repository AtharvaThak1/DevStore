// backend/routes/reportRoutes.js
import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/requireAdmin.middleware.js";
import {
  createReport,
  listReports,
  moderateReport,
} from "../controllers/report.controller.js";

const router = Router();

router.post("/", createReport);
router.get("/", requireAuth, requireAdmin, listReports);
router.patch("/:reportId", requireAuth, requireAdmin, moderateReport);

export default router;
