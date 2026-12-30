import app from "./server/app.js";
import { env } from "./server/config/env.js";
import { connectDB } from "./server/config/database.js";
import mongoose from "mongoose";

let server;

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);

      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`API: http://localhost:${env.PORT}/api/v1`);
    });

    server.on("error", async (error) => {
      console.error("Server error:", error.message);
      await mongoose.disconnect();
      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.name,
      "Check MongoDB connectivity, replica set and indexes.",
    );
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      await mongoose.disconnect();
      console.log("Server and database connection closed");
      process.exit(0);
    });
  } else {
    await mongoose.disconnect();
    process.exit(0);
  }
};

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

startServer();
