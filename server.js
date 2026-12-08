import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { checkSupabaseHealth } from "./config/supabase.js";
import contactRoutes from "./routes/contactRoutes.js";
import { adminApiRouter, adminViewRouter } from "./routes/adminRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Required behind Vercel's reverse proxy for accurate rate limiting and secure cookies
app.set("trust proxy", 1);

function normalizeOrigin(origin) {
  return String(origin || "")
    .trim()
    .replace(/\/+$/, "");
}

const DEFAULT_ALLOWED_ORIGINS = [
  "https://portfolio-website-frontend-omega.vercel.app",
];

function getAllowedOrigins() {
  const configured = String(process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  configured.push(...DEFAULT_ALLOWED_ORIGINS);

  if (process.env.NODE_ENV !== "production") {
    configured.push("http://localhost:5173", "http://localhost:4173");
  }

  return Array.from(new Set(configured));
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      const allowedOrigins = getAllowedOrigins();
      const normalized = normalizeOrigin(origin);

      if (allowedOrigins.includes("*") || allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      const corsErr = new Error(`CORS policy: Origin ${origin} is not allowed`);
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);
app.use(express.json({ limit: "20kb" }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Portfolio Backend API is running",
    endpoints: {
      health: "/api/health",
      contact: "/api/contact",
      admin: "/admin",
    },
  });
});

app.get("/api/health", async (req, res) => {
  const health = await checkSupabaseHealth();
  res.json({
    success: true,
    status: "ok",
    database: health.connected ? "connected" : "disconnected",
    ...(health.detail ? { detail: health.detail } : {}),
  });
});

app.use("/api/contact", contactRoutes);
app.use("/admin", adminViewRouter);
app.use("/api/admin", adminApiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Portfolio API server running on http://localhost:${PORT}`);
  });
}

export default app;
