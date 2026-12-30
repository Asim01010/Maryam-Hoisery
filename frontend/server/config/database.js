import { supportsTransactions } from "./readiness.js";

import mongoose from "mongoose";
import "colors";
import { env } from "./env.js";

export const connectDB = async () => {
  const connection = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Connected: ${connection.connection.host}`.green.bold);

  console.log(`Database Name: ${connection.connection.name}`.cyan);

  if (!(await supportsTransactions())) {
    const msg =
      "MongoDB transactions unavailable. Configure a writable replica set or run npm run dev:replica.";
    if (env.NODE_ENV === "production") throw new Error(msg);
    console.warn(msg);
  }
  await Promise.all(
    Object.values(connection.models).map((model) => model.init()),
  );
  await mongoose.connection.collection("productimages").createIndex({ name: 1 }, { unique: true });
  return connection;
};
