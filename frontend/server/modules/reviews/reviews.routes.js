import express from "express";
import { z } from "zod";
import Review from "./reviews.model.js";
import Order from "../orders/orders.model.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import {
  parse,
  idSchema,
  oid,
  send,
  found,
  paged,
  text,
} from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
const router = express.Router();
const fields = z
  .object({ rating: z.number().int().min(1).max(5), comment: text(2000) })
  .strict();
router.get("/product/:id", (req, res) =>
  paged(
    res,
    Review,
    { product: oid(req.params.id), isVisible: true },
    req.query,
    "rating comment displayName createdAt updatedAt product",
  ),
);
router.post("/", protect, async (req, res) => {
  const data = parse(fields.extend({ productId: idSchema }), req.body);
  if (
    !(await Order.exists({
      user: req.user._id,
      status: "delivered",
      paymentStatus: "paid",
      "items.product": data.productId,
    }))
  )
    throw new ApiError(403, "Only verified paid purchases can be reviewed");
  send(
    res,
    await Review.create({
      user: req.user._id,
      product: data.productId,
      rating: data.rating,
      comment: data.comment,
      displayName: req.user.name,
    }),
    201,
  );
});
router.patch("/:id", protect, async (req, res) =>
  send(
    res,
    found(
      await Review.findOneAndUpdate(
        { _id: oid(req.params.id), user: req.user._id },
        {
          $set: parse(
            fields.partial().refine((v) => Object.keys(v).length > 0),
            req.body,
          ),
        },
        { returnDocument: "after", runValidators: true },
      ),
      "Review not found",
    ),
  ),
);
router.patch("/:id/moderate", protect, adminOnly, async (req, res) =>
  send(
    res,
    found(
      await Review.findByIdAndUpdate(
        oid(req.params.id),
        {
          $set: parse(z.object({ isVisible: z.boolean() }).strict(), req.body),
        },
        { returnDocument: "after" },
      ),
      "Review not found",
    ),
  ),
);
router.delete("/:id", protect, async (req, res) =>
  send(
    res,
    found(
      await Review.findOneAndDelete({
        _id: oid(req.params.id),
        ...(req.user.role === "admin" ? {} : { user: req.user._id }),
      }),
      "Review not found",
    ),
  ),
);
export default router;
