import { Router } from "express";
import {
  getSubmissions,
  loginAdmin,
  logoutAdmin,
  serveAdminPage,
  serveAdminScript,
  serveAdminStyles,
} from "../controllers/adminController.js";
import { requireAdminAuth } from "../middleware/adminAuth.js";
import { adminLoginRateLimiter } from "../middleware/rateLimiter.js";

export const adminViewRouter = Router();
adminViewRouter.get("/", serveAdminPage);
adminViewRouter.get("/styles.css", serveAdminStyles);
adminViewRouter.get("/app.js", serveAdminScript);

export const adminApiRouter = Router();
adminApiRouter.post("/login", adminLoginRateLimiter, loginAdmin);
adminApiRouter.post("/logout", logoutAdmin);
adminApiRouter.get("/submissions", requireAdminAuth, getSubmissions);
