import mongoose from "mongoose";
import User from "../server/modules/users/users.model.js";
import Session from "../server/modules/auth/session.model.js";
const email = process.argv[2]?.trim().toLowerCase();
if (!email || process.env.NODE_ENV === "production")
  throw Error(
    "Use npm run dev:admin -- your-local-account-email in development only.",
  );
try {
  await mongoose.connect("mongodb://127.0.0.1:27028/maryam?replicaSet=mh", {
    serverSelectionTimeoutMS: 3000,
  });
  await mongoose.connection.transaction(async (session) => {
    const user = await User.findOneAndUpdate(
      { email, role: "customer", isActive: true },
      { $set: { role: "admin" } },
      { session },
    );
    if (!user)
      throw Error(
        "Register an active local customer first, or check whether this account already has admin access.",
      );
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { session },
    );
  });
  console.log("Local admin access enabled. Sign in again.");
} finally {
  await mongoose.disconnect();
}
