import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { env } from "../config/env.js";

// Generate a signed access token
export const generateAccessToken = (userId, sessionId) => {
  return jwt.sign(
    {
      id: userId.toString(),
      sid: sessionId.toString(),
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
      algorithm: "HS256",
    },
  );
};

// Generate a secure random refresh token
export const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

// Hash refresh token before storing in MongoDB
export const hashRefreshToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Calculate refresh token expiration date
export const getRefreshTokenExpiry = () => {
  return new Date(
    Date.now() + env.REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  );
};

// Temporary backward compatibility
const generateToken = (userId) => {
  return jwt.sign({ id: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: "HS256",
  });
};

export default generateToken;
