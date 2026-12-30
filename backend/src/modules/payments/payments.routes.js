import express from "express";
import { z } from "zod";
import Payment from "./payments.model.js";
import Order from "../orders/orders.model.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import {
  parse,
  oid,
  found,
  send,
  transaction,
  idSchema,
} from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
const router = express.Router();
router.use(protect);
const owned = async (req, orderId) =>
  found(
    await Order.findOne({
      _id: oid(orderId),
      ...(req.user.role === "admin" ? {} : { user: req.user._id }),
    }),
    "Order not found",
  );
router.post("/initiate", async (req, res) => {
  const { orderId, method } = parse(
    z
      .object({ orderId: idSchema, method: z.literal("cod").default("cod") })
      .strict(),
    req.body,
  );
  await owned(req, orderId);
  send(
    res,
    found(await Payment.findOne({ order: orderId }), "Payment not found"),
  );
});
router.get("/order/:orderId", async (req, res) => {
  await owned(req, req.params.orderId);
  send(
    res,
    found(
      await Payment.findOne({ order: req.params.orderId }),
      "Payment not found",
    ),
  );
});
router.get("/:id", async (req, res) => {
  const p = found(
    await Payment.findById(oid(req.params.id)),
    "Payment not found",
  );
  await owned(req, String(p.order));
  send(res, p);
});
router.patch("/:id/confirm-cod", adminOnly, async (req, res) => {
  const payment = await transaction(async (session) => {
    const p = found(
      await Payment.findById(oid(req.params.id)).session(session),
      "Payment not found",
    );
    const order = found(
      await Order.findById(p.order).session(session),
      "Order not found",
    );
    if (p.status === "paid") return p;
    if (
      p.status !== "pending" ||
      order.status !== "delivered" ||
      order.paymentStatus !== "pending"
    )
      throw new ApiError(
        409,
        "Confirm COD only after delivery and receipt of cash",
      );
    p.status = "paid";
    p.receivedAt = new Date();
    p.receivedBy = req.user._id;
    await p.save({ session });
    order.paymentStatus = "paid";
    await order.save({ session });
    return p;
  });
  send(res, payment);
});
export default router;
