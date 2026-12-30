import type { NextApiRequest, NextApiResponse } from "next";
import type { Express } from "express";
export const config = { api: { bodyParser: false, externalResolver: true } };

let pending: Promise<Express> | undefined;
async function initialize() {
  const { default: app } = await import("../../server/app.js");
  const { connectDB } = await import("../../server/config/database.js");
  await connectDB();
  return app;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    pending ??= initialize();
    const app = await pending;
    // Let Express parse the URL and use its own response methods.
    for (const key of ["query", "body", "cookies"]) Reflect.deleteProperty(req, key);
    for (const key of ["status", "send", "json", "redirect"]) Reflect.deleteProperty(res, key);
    app(req, res);
  } catch (error) {
    pending = undefined;
    console.error("API initialization failed", error instanceof Error ? error.name : "unknown");
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: false, message: "Store service unavailable. Please try again later." }));
  }
}
