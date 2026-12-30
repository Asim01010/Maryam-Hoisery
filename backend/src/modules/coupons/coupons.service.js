import Coupon from "./coupons.model.js";
import { paisa } from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
export const discountFor = async (code, subtotal, session = null) => {
  if (!code) return { coupon: null, discount: 0 };
  const coupon = await Coupon.findOne({
    code: code.trim().toUpperCase(),
    isActive: true,
    expiresAt: { $gt: new Date() },
  }).session(session);
  if (!coupon || coupon.usedCount >= coupon.usageLimit)
    throw new ApiError(400, "Coupon unavailable");
  if (subtotal < paisa(coupon.minSubtotal))
    throw new ApiError(400, "Minimum subtotal not met");
  let discount =
    coupon.type === "percent"
      ? Math.floor((subtotal * coupon.value) / 100)
      : paisa(coupon.value);
  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined)
    discount = Math.min(discount, paisa(coupon.maxDiscount));
  return { coupon, discount: Math.min(subtotal, discount) };
};
