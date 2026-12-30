import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  register,
  login,
  getMe,
  refresh,
  logout,
  logoutAll,
} from "./auth.controller.js";

import {
  registerSchema,
  loginSchema,
  refreshSchema,
} from "./auth.validation.js";

import { validate } from "../../middleware/validate.middleware.js";

import { protect } from "../../middleware/auth.middleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many attempts. Please try again later.",
  },
});

router.post("/register", authLimiter, validate(registerSchema), register);

router.post("/login", authLimiter, validate(loginSchema), login);

router.post("/refresh", authLimiter, validate(refreshSchema), refresh);

router.get("/me", protect, getMe);

router.post("/logout", protect, logout);

router.post("/logout-all", protect, logoutAll);

export default router;
