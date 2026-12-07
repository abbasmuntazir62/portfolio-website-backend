import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDatabase } from "./config/db.js";
import contactRoutes from "./routes/contactRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (like curl/server-to-server) or listed origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS policy: Origin not allowed"));
    },
    methods: ["GET", "POST"],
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
    },
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use("/api/contact", contactRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function initDatabase() {
  try {
    await connectDatabase();
  } catch (err) {
    console.error("[Database] Initial connection failed:", err.message);
    console.warn(
      "[Server] Configure MONGODB_URI in backend/.env to enable database writes."
    );
  }
}

initDatabase();

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Portfolio API server running on http://localhost:${PORT}`);
  });
}

export default app;
