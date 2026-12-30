import mongoose from "mongoose";
export async function supportsTransactions() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  return Boolean(
    (hello.setName || hello.msg === "isdbgrid") &&
      hello.isWritablePrimary &&
      hello.logicalSessionTimeoutMinutes != null,
  );
}
export async function checkReadiness() {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    return await supportsTransactions();
  } catch {
    return false;
  }
}
