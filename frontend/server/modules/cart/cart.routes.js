import express from "express";
import { z } from "zod";
import { protect } from "../../middleware/auth.middleware.js";
import { oid, parse, send, found, idSchema } from "../../utils/commerce.js";
import { getCart, validateStock, cartData } from "./cart.service.js";
const router = express.Router();
router.use(protect);
const quantity = z.number().int().min(1).max(1000);
const add = z
  .object({
    productId: idSchema,
    quantity: quantity.default(1),
    size: z.string().trim().max(50).default(""),
    color: z.string().trim().max(50).default(""),
  })
  .strict();
router.get("/", async (req, res) =>
  send(res, await cartData(await getCart(req.user._id))),
);
router.post("/items", async (req, res) => {
  const data = parse(add, req.body),
    cart = await getCart(req.user._id);
  let item = cart.items.find(
    (i) =>
      String(i.product) === data.productId &&
      (i.size || "") === data.size &&
      (i.color || "") === data.color,
  );
  if (item) {
    item.quantity += data.quantity;
    parse(quantity, item.quantity);
  } else {
    if (cart.items.length >= 100)
      throw Object.assign(new Error("Cart item limit reached"), {
        status: 400,
      });
    cart.items.push({
      product: data.productId,
      quantity: data.quantity,
      size: data.size,
      color: data.color,
    });
    item = cart.items.at(-1);
  }
  await validateStock(cart, item);
  await cart.save();
  send(res, await cartData(cart));
});
router.put("/items/:itemId", async (req, res) => {
  const data = parse(z.object({ quantity }).strict(), req.body),
    cart = await getCart(req.user._id);
  const item = found(
    cart.items.id(oid(req.params.itemId)),
    "Cart item not found",
  );
  item.quantity = data.quantity;
  await validateStock(cart, item);
  await cart.save();
  send(res, await cartData(cart));
});
router.delete("/items/:itemId", async (req, res) => {
  const cart = await getCart(req.user._id);
  found(cart.items.id(oid(req.params.itemId)), "Cart item not found");
  cart.items.pull(req.params.itemId);
  await cart.save();
  send(res, await cartData(cart));
});
export default router;
