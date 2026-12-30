// Run after next build. The disposable replica is isolated from store data.
import fs from "node:fs";
import path from "node:path";
import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { startReplica } from "./replica.mjs";

const dir = fs.mkdtempSync(path.resolve("mh-test-"));
let db, server, app;
try {
  db = await startReplica(dir);
  const password = crypto.randomUUID();
  Object.assign(process.env, {
    NODE_ENV: "production", TEST_NEXT: "YES", MONGODB_URI: db.uri, JWT_SECRET: crypto.randomUUID(),
    CLIENT_URL: "https://store.example.com", SHIPPING_FLAT_PKR: "250",
    FREE_SHIPPING_FROM_PKR: "5000", RUN_DISPOSABLE_TESTS: "YES",
    TEST_ADMIN_EMAIL: "admin@example.com", TEST_ADMIN_PASSWORD: password,
    SMTP_HOST: "", SMTP_USER: "", SMTP_PASS: "", ORDER_NOTIFY_EMAIL: "",
  });
  const next = (await import("next")).default;
  app = next({ dev: false, dir: process.cwd() });
  await app.prepare();
  server = createServer(app.getRequestHandler()).listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port;
  process.env.BASE_URL = root + "/api/v1";
  const ready = await fetch(root + "/api/ready");
  assert.equal(ready.status, 200, await ready.text());
  await mongoose.connect(db.uri);
  await mongoose.connection.collection("users").insertOne({
    email: process.env.TEST_ADMIN_EMAIL, name: "Admin", role: "admin",
    isActive: true, password: await bcrypt.hash(password, 10), tokenVersion: 0,
  });
  for (const route of ["/", "/account", "/admin", "/products", "/cart", "/checkout", "/login", "/register"]) {
    const page = await fetch(root + route);
    assert.equal(page.status, 200, route);
    assert.match(await page.text(), /Maryam Undergarments/);
  }
  await import("../../Test-Backend.mjs");
  console.log("PASS production Next.js routes and API");
} finally {
  server?.close();
  await app?.close();
  await mongoose.disconnect();
  await db?.stop();
  if (path.dirname(dir) === process.cwd() && path.basename(dir).startsWith("mh-test-"))
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
