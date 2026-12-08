import { Router } from "express";
import { submitContact } from "../controllers/contactController.js";
import { getSubmissions } from "../controllers/adminController.js";
import { requireAdminAuth } from "../middleware/adminAuth.js";
import { contactRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/", contactRateLimiter, submitContact);
router.get("/", requireAdminAuth, getSubmissions);

export default router;
