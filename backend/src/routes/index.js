import notices from "../modules/notifications.routes.js";
import express from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import usersRoutes from "../modules/users/users.routes.js";
import productsRoutes from "../modules/products/products.routes.js";
import categoriesRoutes from "../modules/categories/categories.routes.js";
import brandsRoutes from "../modules/brands/brands.routes.js";
import cartRoutes from "../modules/cart/cart.routes.js";
import wishlistRoutes from "../modules/wishlist/wishlist.routes.js";
import ordersRoutes from "../modules/orders/orders.routes.js";
import paymentsRoutes from "../modules/payments/payments.routes.js";
import shippingRoutes from "../modules/shipping/shipping.routes.js";
import couponsRoutes from "../modules/coupons/coupons.routes.js";
import reviewsRoutes from "../modules/reviews/reviews.routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";
const router = express.Router();
router.get("/", (req, res) =>
  res.json({ success: true, message: "Maryam Hosiery API" }),
);
for (const [name, route] of Object.entries({
  notifications: notices,
  auth: authRoutes,
  users: usersRoutes,
  products: productsRoutes,
  categories: categoriesRoutes,
  brands: brandsRoutes,
  cart: cartRoutes,
  wishlist: wishlistRoutes,
  orders: ordersRoutes,
  payments: paymentsRoutes,
  shipping: shippingRoutes,
  coupons: couponsRoutes,
  reviews: reviewsRoutes,
  admin: adminRoutes,
}))
  router.use("/" + name, route);
export default router;
