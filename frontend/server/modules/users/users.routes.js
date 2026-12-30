import express from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import User from "./users.model.js";
import Session from "../auth/session.model.js";
import { protect } from "../../middleware/auth.middleware.js";
import { parse, send, found, text, transaction } from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
const router = express.Router();
router.use(protect);
const safe = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone || "",
  createdAt: u.createdAt,
  lastLogin: u.lastLogin,
});
router.get("/profile", (req, res) => send(res, safe(req.user)));
router.patch("/profile", async (req, res) => {
  const data = parse(
    z
      .object({
        name: text(100).optional(),
        phone: z
          .string()
          .trim()
          .max(25)
          .regex(/^[+0-9 ()-]*$/)
          .optional(),
      })
      .strict()
      .refine((v) => Object.keys(v).length > 0),
    req.body,
  );
  send(
    res,
    safe(
      found(
        await User.findByIdAndUpdate(
          req.user._id,
          { $set: data },
          { returnDocument: "after", runValidators: true },
        ),
      ),
    ),
  );
});
const password = z
  .string()
  .min(8)
  .refine(
    (v) => Buffer.byteLength(v, "utf8") <= 72,
    "Password must not exceed 72 bytes",
  );
router.patch("/password", async (req, res) => {
  const { currentPassword, newPassword } = parse(
    z
      .object({
        currentPassword: z.string().min(1).max(72),
        newPassword: password,
      })
      .strict(),
    req.body,
  );
  const u = found(await User.findById(req.user._id).select("+password"));
  if (!(await bcrypt.compare(currentPassword, u.password)))
    throw new ApiError(401, "Incorrect current password");
  const hashed = await bcrypt.hash(newPassword, 12);
  await transaction(async (session) => {
    const result = await User.updateOne(
      { _id: u._id, password: u.password },
      { $set: { password: hashed } },
      { session },
    );
    if (!result.modifiedCount)
      throw new ApiError(409, "Password changed concurrently");
    await Session.updateMany(
      { user: u._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { session },
    );
  });
  send(res, { message: "Password changed. Please login again." });
});
export default router;
