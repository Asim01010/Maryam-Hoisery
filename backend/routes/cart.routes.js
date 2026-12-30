import express from "express";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const getCart = async (userId) =>
  (await Cart.findOne({ user: userId })) ?? new Cart({ user: userId, items: [] });

const sendCart = async (res, cart) => {
  await cart.populate("items.product", "name price images stock");
  const items = cart.items.filter((i) => i.product); // hide deleted products
  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  res.json({ success: true, data: { items, subtotal } });
};

// checks the total quantity of one product across all sizes and colors
const overStock = (cart, product) =>
  cart.items
    .filter((i) => i.product.equals(product._id))
    .reduce((sum, i) => sum + i.quantity, 0) > product.stock;

router.get("/", async (req, res) => sendCart(res, await getCart(req.user._id)));

router.post("/items", async (req, res) => {
  const { productId, quantity = 1, size, color } = req.body ?? {};
  if (!Number.isInteger(quantity) || quantity < 1) return fail(res, 400, "Invalid quantity");

  const product = await Product.findById(productId);
  if (!product) return fail(res, 404, "Product not found");
  if (product.sizes.length && !product.sizes.includes(size)) return fail(res, 400, "Choose a valid size");
  if (product.colors.length && !product.colors.includes(color)) return fail(res, 400, "Choose a valid color");

  const cart = await getCart(req.user._id);
  const item = cart.items.find((i) => i.product.equals(product._id) && i.size === size && i.color === color);
  if (item) item.quantity += quantity;
  else cart.items.push({ product: product._id, quantity, size, color });

  if (overStock(cart, product)) return fail(res, 400, "Not enough stock");
  await cart.save();
  await sendCart(res, cart);
});

router.put("/items/:itemId", async (req, res) => {
  const { quantity } = req.body ?? {};
  if (!Number.isInteger(quantity) || quantity < 1) return fail(res, 400, "Invalid quantity");

  const cart = await getCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) return fail(res, 404, "Item not found");

  item.quantity = quantity;
  const product = await Product.findById(item.product);
  if (!product || overStock(cart, product)) return fail(res, 400, "Not enough stock");
  await cart.save();
  await sendCart(res, cart);
});

router.delete("/items/:itemId", async (req, res) => {
  const cart = await getCart(req.user._id);
  cart.items.pull(req.params.itemId);
  await cart.save();
  await sendCart(res, cart);
});

export default router;