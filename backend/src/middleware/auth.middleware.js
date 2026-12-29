import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { ROLES } from "../constants/roles.js";

import ApiError from "../utils/ApiError.js";

import { findUserById } from "../modules/users/users.repository.js";

import Session from "../modules/auth/session.model.js";

// Validate MongoDB ObjectId
const isValidId = (id) => {
  return typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
};

// Protect authenticated routes
export const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;

  // Check authorization header
  if (!authorization || !authorization.startsWith("Bearer ")) {
    throw new ApiError(401, "Please log in");
  }

  const token = authorization.split(" ")[1];

  if (!token) {
    throw new ApiError(401, "Please log in");
  }

  // Verify access token
  let decoded;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Access token expired");
    }

    throw new ApiError(401, "Invalid access token");
  }

  // Validate user ID and session ID
  if (!isValidId(decoded.id) || !isValidId(decoded.sid)) {
    throw new ApiError(401, "Invalid authentication session");
  }

  // Find an active session belonging to the user
  const session = await Session.findOne({
    _id: decoded.sid,
    user: decoded.id,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new ApiError(401, "Session expired or revoked. Please log in again");
  }

  // Find authenticated user
  const user = await findUserById(decoded.id);

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  // Check account status
  if (user.isActive === false) {
    throw new ApiError(403, "Your account is disabled");
  }

  // Attach user and session to request
  req.user = user;
  req.session = session;

  next();
};

// Role-based authorization
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new ApiError(401, "Please log in");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ApiError(403, "You are not authorized to access this resource");
    }

    next();
  };
};

// Administrator-only middleware
export const adminOnly = authorize(ROLES.ADMIN);
