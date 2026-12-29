import ApiError from "../../utils/ApiError.js";
export const activeFilter = { isActive: { $ne: false } };
export const availability = (product, size = "", color = "") => {
  if (!product || product.isActive === false)
    throw new ApiError(404, "Product not available");
  if (product.variants?.length) {
    const v = product.variants.find(
      (v) => v.size === size && v.color === color,
    );
    if (!v)
      throw new ApiError(400, "Choose an available size/color combination");
    return v.stock;
  }
  if (product.sizes?.length && !product.sizes.includes(size))
    throw new ApiError(400, "Choose a valid size");
  if (product.colors?.length && !product.colors.includes(color))
    throw new ApiError(400, "Choose a valid color");
  if (!product.sizes?.length && size)
    throw new ApiError(400, "This product has no size options");
  if (!product.colors?.length && color)
    throw new ApiError(400, "This product has no color options");
  return product.stock;
};
export const syncVariants = (doc) => {
  if (doc.variants?.length) {
    doc.stock = doc.variants.reduce((sum, v) => sum + v.stock, 0);
    doc.sizes = [...new Set(doc.variants.map((v) => v.size).filter(Boolean))];
    doc.colors = [...new Set(doc.variants.map((v) => v.color).filter(Boolean))];
  }
};
export const adjustStock = (p, item, delta) => {
  if (p.variants?.length) {
    const v = p.variants.find(
      (v) => v.size === (item.size || "") && v.color === (item.color || ""),
    );
    if (!v)
      throw new ApiError(
        409,
        "Order variant no longer exists; reconcile inventory manually",
      );
    if (v.stock + delta < 0) throw new ApiError(409, "Insufficient stock");
    v.stock += delta;
    syncVariants(p);
  } else {
    if (p.stock + delta < 0) throw new ApiError(409, "Insufficient stock");
    p.stock += delta;
  }
};
