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
  "https://portfolio-website-backend-lovat.vercel.app",
];

function getAllowedOrigins() {
  const configured = String(process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map(normalizeOrigin)
    .filter((origin) => origin && origin !== "*");

  configured.push(...DEFAULT_ALLOWED_ORIGINS);

  if (process.env.NODE_ENV !== "production") {
    configured.push(
      "http://localhost:5173",
      "http://localhost:4173",
      `http://localhost:${PORT}`,
      `http://127.0.0.1:${PORT}`
    );
  }

  return Array.from(new Set(configured));
}

function getRequestSelfOrigin(req) {
  const hostHeader = String(
    req.headers?.["x-forwarded-host"] || req.headers?.host || ""
  )
    .split(",")[0]
    .trim();
  if (!hostHeader) return "";

  const protoHeader = String(
    req.headers?.["x-forwarded-proto"] || req.protocol || "https"
  )
    .split(",")[0]
    .trim();

  return normalizeOrigin(`${protoHeader}://${hostHeader}`);
}

app.use(helmet());
app.use(
  cors((req, callback) => {
    const originHeader = req.headers?.origin;
    const baseOptions = {
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: true,
    };

    if (!originHeader) {
      return callback(null, { ...baseOptions, origin: false });
    }

    const normalizedOrigin = normalizeOrigin(originHeader);
    const allowedOrigins = getAllowedOrigins();
    const selfOrigin = getRequestSelfOrigin(req);

    if (
      allowedOrigins.includes(normalizedOrigin) ||
      (selfOrigin && normalizedOrigin === selfOrigin)
    ) {
      return callback(null, { ...baseOptions, origin: normalizedOrigin });
    }

    const corsErr = new Error(
      `CORS policy: Origin ${originHeader} is not allowed`
    );
    corsErr.statusCode = 403;
    return callback(corsErr);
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
