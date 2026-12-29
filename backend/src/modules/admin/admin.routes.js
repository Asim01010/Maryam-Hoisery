import express from "express";
import { z } from "zod";
import User from "../users/users.model.js";
import Session from "../auth/session.model.js";
import Order from "../orders/orders.model.js";
import Product from "../products/products.model.js";
import Review from "../reviews/reviews.model.js";
import Payment from "../payments/payments.model.js";
import Category from "../categories/categories.model.js";
import Brand from "../brands/brands.model.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import {
  parse,
  oid,
  found,
  send,
  paged,
  literalRegex,
} from "../../utils/commerce.js";
const router = express.Router();
router.use(protect, adminOnly);
router.get("/dashboard", async (req, res) => {
  const [
    customers,
    products,
    orders,
    pendingOrders,
    lowStock,
    revenue,
    latestOrders,
  ] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    Product.countDocuments({ isActive: { $ne: false } }),
    Order.countDocuments(),
    Order.countDocuments({ status: { $in: ["pending", "processing"] } }),
    Product.countDocuments({ isActive: { $ne: false }, stock: { $lte: 5 } }),
    Payment.aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select("status paymentStatus total currency createdAt user")
      .lean(),
  ]);
  send(res, {
    customers,
    products,
    orders,
    pendingOrders,
    lowStock,
    revenue: revenue[0]?.total || 0,
    currency: "PKR",
    latestOrders,
  });
});
const period = () => new Date(Date.now() - 30 * 86400000);
router.get("/analytics/sales", async (req, res) =>
  send(
    res,
    await Order.aggregate([
      {
        $match: { createdAt: { $gte: period() }, status: { $ne: "cancelled" } },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Asia/Karachi",
            },
          },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ),
);
router.get("/analytics/revenue", async (req, res) =>
  send(
    res,
    await Payment.aggregate([
      { $match: { status: "paid", receivedAt: { $gte: period() } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$receivedAt",
              timezone: "Asia/Karachi",
            },
          },
          revenue: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ),
);
router.get("/inventory", (req, res) =>
  paged(
    res,
    Product,
    req.query.low === "true"
      ? { stock: { $lte: 5 }, isActive: { $ne: false } }
      : {},
    req.query,
  ),
);
router.get("/categories", (req, res) => paged(res, Category, {}, req.query));
router.get("/brands", (req, res) => paged(res, Brand, {}, req.query));
router.get("/reviews", (req, res) => paged(res, Review, {}, req.query));
router.get("/users", (req, res) => {
  const search = parse(z.string().trim().max(100).optional(), req.query.search);
  const filter = {
    role: "customer",
    ...(search
      ? {
          $or: [
            { name: literalRegex(search) },
            { email: literalRegex(search) },
          ],
        }
      : {}),
  };
  return paged(
    res,
    User,
    filter,
    req.query,
    "name email role phone isActive lastLogin createdAt",
  );
});
router.patch("/users/:id/status", async (req, res) => {
  const { isActive } = parse(
    z.object({ isActive: z.boolean() }).strict(),
    req.body,
  );
  const id = oid(req.params.id);
  // Revoke old credentials before re-enabling, and after disabling.
  found(await User.exists({ _id: id, role: "customer" }), "Customer not found");
  if (isActive)
    await Session.updateMany(
      { user: id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  const user = found(
    await User.findOneAndUpdate(
      { _id: id, role: "customer" },
      { $set: { isActive } },
      { returnDocument: "after" },
    ).select("name email role isActive"),
    "Customer not found",
  );
  if (!isActive)
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  send(res, user);
});
router.get("/orders", (req, res) => {
  const status = parse(
    z
      .enum(["pending", "processing", "shipped", "delivered", "cancelled"])
      .optional(),
    req.query.status,
  );
  return paged(res, Order, status ? { status } : {}, req.query);
});
export default router;
