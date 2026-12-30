import { env } from "../../config/env.js";
import { paisa } from "../../utils/commerce.js";

export function shippingFeeFor(subtotal) {
  return subtotal >= paisa(env.FREE_SHIPPING_FROM_PKR)
    ? 0
    : paisa(env.SHIPPING_FLAT_PKR);
}
