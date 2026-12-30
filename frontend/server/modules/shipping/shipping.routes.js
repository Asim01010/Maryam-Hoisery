import express from "express";
import { z } from "zod";
import Shipping from "./shipping.model.js";
import Order from "../orders/orders.model.js";
import { changeStatus } from "../orders/orders.service.js";
import { getCart, cartData } from "../cart/cart.service.js";
import { discountFor } from "../coupons/coupons.service.js";
import { shippingFeeFor } from "./shipping.service.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import {
  parse,
  oid,
  found,
  send,
  paisa,
  rupees,
  text,
} from "../../utils/commerce.js";
const router = express.Router();
router.use(protect);
router.post("/calculate", async (req, res) => {
  const { couponCode } = parse(
    z.object({ couponCode: z.string().trim().max(40).optional() }).strict(),
    req.body || {},
  );
  const cart = await cartData(await getCart(req.user._id));
  const subtotal = paisa(cart.subtotal);
  const { discount } = await discountFor(couponCode, subtotal);
  send(res, {
    currency: "PKR",
    subtotal: cart.subtotal,
    discount: rupees(discount),
    shippingFee: rupees(shippingFeeFor(subtotal - discount)),
  });
});
router.get("/track/:id", async (req, res) => {
  const order = found(
    await Order.findOne({
      _id: oid(req.params.id),
      ...(req.user.role === "admin" ? {} : { user: req.user._id }),
    }),
    "Order not found",
  );
  send(
    res,
    found(await Shipping.findOne({ order: order._id }), "Shipment not found"),
  );
});
router.patch("/:id/status", adminOnly, async (req, res) => {
  const ship = found(
    await Shipping.findById(oid(req.params.id)),
    "Shipment not found",
  );
  const { status, carrier, trackingNumber } = parse(
    z
      .object({
        status: z.enum(["shipped", "delivered"]),
        carrier: text().optional(),
        trackingNumber: text().optional(),
      })
      .strict(),
    req.body,
  );
  await changeStatus(String(ship.order), status, { carrier, trackingNumber });
  send(res, await Shipping.findById(ship._id));
});
export default router;
