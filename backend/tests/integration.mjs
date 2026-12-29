import fs from "node:fs";

import path from "node:path";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { startReplica } from "./replica.mjs";
const cwd = process.cwd();
const dir = fs.mkdtempSync(path.join(cwd, "mh-test-"));
let server, db;
try {
  db = await startReplica(dir);
  for (const key of ["SMTP_HOST","SMTP_USER","SMTP_PASS","SMTP_FROM","ORDER_NOTIFY_EMAIL"])
    process.env[key] = "";
  process.chdir(dir);
  const email = "admin@example.com",
    password = crypto.randomUUID();
  Object.assign(process.env, {
    NODE_ENV: "production",
    SHIPPING_FLAT_PKR: "250",
    FREE_SHIPPING_FROM_PKR: "5000",
    CLIENT_URL: "https://shop.example.com",
    MONGODB_URI: db.uri,
    JWT_SECRET: crypto.randomUUID(),
    RUN_DISPOSABLE_TESTS: "YES",
    TEST_ADMIN_EMAIL: email,
    TEST_ADMIN_PASSWORD: password,
  });
  const app = (await import("../src/app.js")).default;
  const { connectDB } = await import("../src/config/database.js");
  await connectDB();
  await mongoose.model("User").create({
    name: "Admin",
    email,
    password: await bcrypt.hash(password, 10),
    role: "admin",
  });
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) =>
    server.once("listening", resolve).once("error", reject),
  );
  const root = "http://127.0.0.1:" + server.address().port;
  process.env.BASE_URL = root + "/api/v1";
  for (const url of ["/api/health", "/api/ready", "/api/products"])
    assert.equal((await fetch(root + url)).status, 200);
  await import("../../Test-Backend.mjs");
  await import("./mail.mjs");
  await mongoose.disconnect();
  assert.equal((await fetch(root + "/api/ready")).status, 503);
  console.log("PASS readiness, compatibility and database disconnect");
} finally {
  server?.close();
  await mongoose.disconnect();
  await db?.stop();
  process.chdir(cwd);
  if (path.dirname(dir) === cwd && path.basename(dir).startsWith("mh-test-"))
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
