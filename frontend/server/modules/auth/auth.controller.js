import * as authService from "./auth.service.js";

export const register = async (req, res) => {
  const result = await authService.register(req.body);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    ...result,
  });
};

export const login = async (req, res) => {
  const result = await authService.login(req.body);

  res.status(200).json({
    success: true,
    message: "Login successful",
    ...result,
  });
};

export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: authService.publicUser(req.user),
  });
};

// Refresh authentication tokens
export const refresh = async (req, res) => {
  const result = await authService.refresh(req.body);

  res.status(200).json({
    success: true,
    message: "Token refreshed successfully",
    ...result,
  });
};

export const logout = async (req, res) => {
  await authService.logout(req.user._id, req.session._id);

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

export const logoutAll = async (req, res) => {
  const revokedSessions = await authService.logoutAll(req.user._id);

  res.status(200).json({
    success: true,
    message: "Logged out from all devices successfully",
    revokedSessions,
  });
};
