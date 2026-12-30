import Cart from "./cart.model.js";
import Product from "../products/products.model.js";
import { availability, activeFilter } from "../products/products.service.js";
import { paisa, rupees } from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
export const getCart = async (user) =>
  (await Cart.findOne({ user })) || new Cart({ user, items: [] });
export const validateStock = async (cart, item) => {
  const p = await Product.findOne({ _id: item.product, ...activeFilter });
  const available = availability(p, item.size || "", item.color || "");
  const quantity = cart.items
    .filter(
      (i) =>
        String(i.product) === String(item.product) &&
        (!p.variants?.length ||
          ((i.size || "") === (item.size || "") &&
            (i.color || "") === (item.color || ""))),
    )
    .reduce((s, i) => s + i.quantity, 0);
  if (quantity > available) throw new ApiError(400, "Not enough stock");
};
export const cartData = async (cart) => {
  await cart.populate(
    "items.product",
    "name price images stock sizes colors variants isActive",
  );
  const items = cart.items.filter(
    (i) => i.product && i.product.isActive !== false,
  );
  return {
    items,
    subtotal: rupees(
      items.reduce((s, i) => s + paisa(i.product.price) * i.quantity, 0),
    ),
  };
};
