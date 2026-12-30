import type { adapt } from "../../shop";
// Effective price (sale price wins) and discount %, plus total stock across all size/color variants.
export const priceInfo = (p: ReturnType<typeof adapt>) => {
  const price = p.salePrice ?? p.regularPrice;
  return {
    price,
    pct: p.salePrice
      ? Math.round(((p.regularPrice - p.salePrice) / p.regularPrice) * 100)
      : 0,
  };
};
export const totalStock = (p: ReturnType<typeof adapt>) =>
  p.stock ?? p.variants.reduce((s, v) => s + v.stock, 0);
