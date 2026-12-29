import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import User from "./users/users.model.js";
import { protect, adminOnly } from "../middleware/auth.middleware.js";
import { parse, oid, found, send, paged, text } from "../utils/commerce.js";

const schema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, required: true },
    message: { type: String, required: true },
    readAt: Date,
  },
  { timestamps: true },
);
schema.index({ recipient: 1, createdAt: -1 });
const Notice = mongoose.model("Notice", schema);
const router = express.Router();
router.use(protect);
router.get("/", (req, res) =>
  paged(
    res,
    Notice,
    { recipient: req.user._id },
    req.query,
    "message createdAt readAt",
  ),
);
router.patch("/:id/read", async (req, res) =>
  send(
    res,
    found(
      await Notice.findOneAndUpdate(
        { _id: oid(req.params.id), recipient: req.user._id },
        { $set: { readAt: new Date() } },
        { returnDocument: "after" },
      ),
    ),
  ),
);
router.post("/", adminOnly, async (req, res) => {
  const { recipient, message } = parse(
    z.object({ recipient: z.string(), message: text(1000) }).strict(),
    req.body,
  );
  found(
    await User.exists({
      _id: oid(recipient),
      role: "customer",
      isActive: true,
    }),
    "Active customer not found",
  );
  send(
    res,
    await Notice.create({ recipient, sender: req.user._id, message }),
    201,
  );
});
export default router;
