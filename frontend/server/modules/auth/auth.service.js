import bcrypt from "bcryptjs";

import ApiError from "../../utils/ApiError.js";
import { ROLES } from "../../constants/roles.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from "../../utils/generateToken.js";

import {
  createUser,
  findUserByEmail,
  findUserById,
  updateLastLogin,
} from "../users/users.repository.js";

import Session from "./session.model.js";

// Return safe user information
export const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// Create an authentication session
const createSession = async (user) => {
  const refreshToken = generateRefreshToken();

  const session = await Session.create({
    user: user._id,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiry(),
  });

  const accessToken = generateAccessToken(user._id, session._id);

  return {
    user: publicUser(user),
    token: accessToken,
    refreshToken,
  };
};

// Register customer
export const register = async (data) => {
  const { name, email, password } = data;

  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new ApiError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await createUser({
    name,
    email,
    password: hashedPassword,
    role: ROLES.CUSTOMER,
  });

  return createSession(user);
};

// Login customer or administrator
export const login = async (data) => {
  const { email, password } = data;

  const user = await findUserByEmail(email, true);

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (user.isActive === false) {
    throw new ApiError(403, "Your account is disabled");
  }

  await updateLastLogin(user._id);

  return createSession(user);
};

// Refresh authentication tokens
export const refresh = async (data) => {
  const { refreshToken } = data;

  const tokenHash = hashRefreshToken(refreshToken);

  // Find active session
  const session = await Session.findOne({
    refreshTokenHash: tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  // Verify user account
  const user = await findUserById(session.user);

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  if (user.isActive === false) {
    throw new ApiError(403, "Your account is disabled");
  }

  // Generate replacement refresh token
  const newRefreshToken = generateRefreshToken();

  // Rotate refresh token atomically
  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: session._id,
      refreshTokenHash: tokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: hashRefreshToken(newRefreshToken),
        lastUsedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!updatedSession) {
    throw new ApiError(401, "Refresh token is no longer valid");
  }

  // Generate new access token
  const accessToken = generateAccessToken(user._id, updatedSession._id);

  return {
    user: publicUser(user),
    token: accessToken,
    refreshToken: newRefreshToken,
  };
};

export const logout = async (userId, sessionId) => {
  await Session.findOneAndUpdate(
    {
      _id: sessionId,
      user: userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
};

export const logoutAll = async (userId) => {
  const result = await Session.updateMany(
    {
      user: userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  return result.modifiedCount;
};
