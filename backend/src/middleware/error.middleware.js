import { env } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error",
    errors = Array.isArray(err.errors) ? err.errors : [];
  if (err.name === "CastError") {
    status = 400;
    message = "Invalid resource ID";
  }
  if (err.name === "ValidationError") {
    status = 400;
    message = "Validation failed";
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }
  if (err.code === 11000) {
    status = 409;
    message = "Resource already exists or changed concurrently";
  }
  if (err.name === "VersionError") {
    status = 409;
    message = "Record changed concurrently. Reload and retry.";
  }
  if (err.name === "MulterError") {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Image exceeds 2 MB"
        : "Invalid file upload";
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired authentication token";
  }
  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;
  // Never log request credentials or full database error objects.
  if (status >= 500) {
    console.error("Request failed", req.method, req.path, err.name);
    if (env.NODE_ENV === "production") {
      message = "Internal server error";
      errors = [];
    }
  }
  res.status(status).json({
    success: false,
    statusCode: status,
    message,
    errors,
    ...(env.NODE_ENV === "development" && status >= 500
      ? { stack: err.stack }
      : {}),
  });
};
