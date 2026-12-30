import type { Variant, CartLine } from "../types";
import type { adapt } from "../shop";
// Cart business rules. TEMPORARY client-side copies: the server must recalculate prices,
// stock, promo codes and shipping at checkout and never trust these values.
export const FREE_SHIPPING_MIN = 5000; // Rs.
export const SHIPPING_FEE = 250; // Rs.
// One cart line = one product + one size + one color (stock is tracked per that combination).
export const toCartItem = (p: ReturnType<typeof adapt>, v: Variant) => ({
  key: JSON.stringify([p.id, v.size, v.color]),
  productId: p.id,
  name: p.name,
  image: p.images[0],
  gender: p.gender,
  category: p.category,
  size: v.size,
  color: v.color,
  price: p.salePrice ?? p.regularPrice,
  regularPrice: p.regularPrice,
  qty: 1,
  sharedStock: !v.sku,
  stock: v.stock,
  maxStock: Math.min(v.stock, 1000),
});

export const computeTotals = (items: CartLine[]) => {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const savings = items.reduce(
    (sum, i) => sum + (i.regularPrice - i.price) * i.qty,
    0,
  );
  const shipping =
    !items.length || subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  return {
    subtotal,
    savings,
    shipping,
    payable: subtotal,
    total: subtotal + shipping,
  };
};
