import { getImage } from "./middleware/upload.middleware.js";
import { checkReadiness } from "./config/readiness.js";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";

import { env } from "./config/env.js";
import ApiResponse from "./utils/ApiResponse.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { notFound } from "./middleware/notFound.middleware.js";

import apiRoutes from "./routes/index.js";

const app = express();
if (process.env.VERCEL) app.set("trust proxy", 1);

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

// Request parsing
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

// Response compression
app.use(compression());

// Request logging
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// API rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Static files
app.get(["/api/images/:name", "/uploads/:name"], getImage);

// Root endpoint
app.get("/", (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, null, "Maryam Hosiery Ecommerce API"));
});

// Health check
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  const statusCode = connected ? 200 : 503;

  res.status(statusCode).json(
    new ApiResponse(
      statusCode,
      {
        environment: env.NODE_ENV,
        database: connected ? "connected" : "disconnected",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
      connected ? "Server is healthy" : "Database unavailable",
    ),
  );
});

app.get("/api/ready", async (req, res) => {
  const ready = await checkReadiness();
  res.status(ready ? 200 : 503).json({ success: ready });
});
// New versioned API
app.use("/api/v1", apiRoutes);

// Existing API compatibility
app.use("/api", apiRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
