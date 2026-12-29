import { quote } from "./orders.service.js";
import { mail, requestCode, notifyOrder } from "./order-mail.js";
import { quoteSchema } from "./orders.validation.js";
import express from "express";
import { z } from "zod";
import Order from "./orders.model.js";
import { checkout, cancel, changeStatus } from "./orders.service.js";
import { checkoutSchema } from "./orders.validation.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import { parse, oid, found, paged, send, text } from "../../utils/commerce.js";
const router = express.Router();
router.use(protect);
router.post("/quote", async (req, res) =>
  send(res, { ...await quote(parse(quoteSchema, req.body)), otpRequired: mail.enabled }),
);
router.post("/otp", async (req, res) => {
  await requestCode(req.user);
  send(res, { sent: true });
});
router.post("/checkout", async (req, res) => {
  const data = parse(checkoutSchema, req.body);
  const key = parse(
    z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,100}$/, "Send a unique Idempotency-Key header"),
    req.get("Idempotency-Key"),
  );
  const out = await checkout(req.user._id, data, key, req.user.email);
  if (!out.replayed) await notifyOrder(out.order, req.user.email);
  send(res, out.order, out.replayed ? 200 : 201);
});
router.get("/my-orders", (req, res) =>
  paged(res, Order, { user: req.user._id }, req.query),
);
router.get("/:id", async (req, res) =>
  send(
    res,
    found(
      await Order.findOne({
        _id: oid(req.params.id),
        ...(req.user.role === "admin" ? {} : { user: req.user._id }),
      }),
      "Order not found",
    ),
  ),
);
router.patch("/:id/cancel", async (req, res) =>
  send(res, await cancel(oid(req.params.id), req.user)),
);
router.patch("/:id/status", adminOnly, async (req, res) => {
  const { status, carrier, trackingNumber } = parse(
    z
      .object({
        status: z.enum(["processing", "shipped", "delivered", "cancelled"]),
        carrier: text(100).optional(),
        trackingNumber: text(100).optional(),
      })
      .strict(),
    req.body,
  );
  return send(
    res,
    status === "cancelled"
      ? await cancel(oid(req.params.id), req.user)
      : await changeStatus(oid(req.params.id), status, {
          carrier,
          trackingNumber,
        }),
  );
});
export default router;
