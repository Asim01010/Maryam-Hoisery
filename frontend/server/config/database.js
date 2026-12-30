import { supportsTransactions } from "./readiness.js";

import mongoose from "mongoose";
import { env } from "./env.js";

// Only log fixed categories and numeric codes. Driver messages can include
// connection strings, document contents and other sensitive data.
export function databaseFailure(error) {
  const code = Number.isInteger(error?.code) ? error.code : null;
  const message = String(error?.message ?? "");
  let reason = "unknown";
  if (code === 18 || /bad auth|authentication failed/i.test(message)) reason = "authentication";
  else if (code === 13 || /not authorized|unauthorized/i.test(message)) reason = "permissions";
  else if ([85, 86, 11000].includes(code)) reason = "index-conflict";
  else if (/ServerSelection|Network/.test(error?.name ?? "")) reason = "connectivity";
  else if (error?.name === "MongoParseError") reason = "connection-string";
  return { code, reason };
}

export const connectDB = async () => {
  let stage = "connect";
  try {
    return await initializeDatabase((next) => { stage = next; });
  } catch (error) {
    console.error("MongoDB startup failed", JSON.stringify({ stage, ...databaseFailure(error) }));
    throw error;
  }
};

async function initializeDatabase(setStage) {
  const connection = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  setStage("replica-check");
  if (!(await supportsTransactions())) {
    const msg =
      "MongoDB transactions unavailable. Configure a writable replica set or run npm run dev:replica.";
    if (env.NODE_ENV === "production") throw new Error(msg);
    console.warn(msg);
  }
  setStage("model-indexes");
  await Promise.all(
    Object.values(connection.models).map((model) => model.init()),
  );
  setStage("image-index");
  await mongoose.connection.collection("productimages").createIndex({ name: 1 }, { unique: true });
  return connection;
}
