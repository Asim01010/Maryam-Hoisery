import express from "express";
import { z } from "zod";
import Coupon from "./coupons.model.js";
import { discountFor } from "./coupons.service.js";
import { getCart, cartData } from "../cart/cart.service.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import {
  parse,
  oid,
  paisa,
  rupees,
  cash,
  send,
  found,
  paged,
} from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
const router = express.Router();
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,40}$/);
const schema = z
  .object({
    code,
    type: z.enum(["percent", "fixed"]),
    value: cash,
    minSubtotal: cash.optional(),
    maxDiscount: cash.nullable().optional(),
    expiresAt: z.iso.datetime({ offset: true }),
    usageLimit: z.number().int().min(1).max(1000000),
    isActive: z.boolean().optional(),
  })
  .strict();
function check(c) {
  if (c.value <= 0 || (c.type === "percent" && c.value > 100))
    throw new ApiError(400, "Invalid discount value");
}
router.post("/validate", protect, async (req, res) => {
  const data = parse(z.object({ code }).strict(), req.body);
  const cart = await cartData(await getCart(req.user._id));
  const { discount } = await discountFor(data.code, paisa(cart.subtotal));
  send(res, {
    code: data.code,
    subtotal: cart.subtotal,
    discount: rupees(discount),
  });
});
router.use(protect, adminOnly);
router.get("/", (req, res) => paged(res, Coupon, {}, req.query));
router.post("/", async (req, res) => {
  const data = parse(schema, req.body);
  check(data);
  send(res, await Coupon.create(data), 201);
});
router.patch("/:id", async (req, res) => {
  const coupon = found(await Coupon.findById(oid(req.params.id)));
  coupon.set(
    parse(
      schema.partial().refine((v) => Object.keys(v).length > 0),
      req.body,
    ),
  );
  check(coupon);
  if (coupon.usageLimit < coupon.usedCount)
    throw new ApiError(409, "Usage limit below existing uses");
  await coupon.save();
  send(res, coupon);
});
router.delete("/:id", async (req, res) =>
  send(
    res,
    found(
      await Coupon.findByIdAndUpdate(
        oid(req.params.id),
        { $set: { isActive: false } },
        { returnDocument: "after" },
      ),
    ),
  ),
);
export default router;
