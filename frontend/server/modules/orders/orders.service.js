import { orderNotice } from "../notice.model.js";
import Order from "./orders.model.js";
import { Challenge, verifyCode } from "./order-mail.js";
import Cart from "../cart/cart.model.js";
import Product from "../products/products.model.js";
import Coupon from "../coupons/coupons.model.js";
import Payment from "../payments/payments.model.js";
import Shipping from "../shipping/shipping.model.js";
import { availability, adjustStock } from "../products/products.service.js";
import { discountFor } from "../coupons/coupons.service.js";
import { shippingFeeFor } from "../shipping/shipping.service.js";
import { paisa, rupees, found, transaction } from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
async function priceCart(cart, data, session) {
  if (!cart?.items.length) throw new ApiError(400, "Cart is empty");
  const products = new Map(),
    items = [];
  let subtotal = 0;
  for (const i of cart.items) {
    const id = String(i.product);
    let p = products.get(id);
    if (!p) {
      p = await Product.findById(i.product).session(session);
      products.set(id, p);
    }
    if (
      !Number.isSafeInteger(i.quantity) ||
      i.quantity < 1 ||
      i.quantity > 1000
    )
      throw new ApiError(409, "Invalid cart quantity");
    if (availability(p, i.size || "", i.color || "") < i.quantity)
      throw new ApiError(409, "Insufficient stock");
    adjustStock(p, i, -i.quantity);
    subtotal += paisa(p.price) * i.quantity;
    if (!Number.isSafeInteger(subtotal) || subtotal > 1000000000)
      throw new ApiError(400, "Order amount too large");
    items.push({
      product: p._id,
      name: p.name,
      price: p.price,
      quantity: i.quantity,
      size: i.size || "",
      color: i.color || "",
    });
  }
  const { coupon, discount } = await discountFor(
    data.couponCode,
    subtotal,
    session,
  );
  const fee = shippingFeeFor(subtotal - discount),
    total = rupees(subtotal - discount + fee);

  return { products, items, subtotal, discount, fee, total, coupon };
}
export async function quote(data) {
  const { subtotal, discount, fee, total } = await priceCart(
    { items: data.lines },
    data,
    null,
  );
  return {
    subtotal: rupees(subtotal),
    discount: rupees(discount),
    shipping: rupees(fee),
    total,
  };
}
export const checkout = async (user, data, key, email) => {
  const existing = await Order.findOne({ user, idempotencyKey: key });
  if (existing) return { order: existing, replayed: true };
  const nonce = await verifyCode(user, email, data.otp);
  try {
    return await transaction(async (session) => {
      const prior = await Order.findOne({ user, idempotencyKey: key }).session(
        session,
      );
      if (prior) return { order: prior, replayed: true };
      if (nonce) {
        const result = await Challenge.deleteOne({
          _id: user, nonce, expiresAt: { $gt: new Date() },
        }, { session });
        if (!result.deletedCount) throw new ApiError(400, "Code expired or already used.");
      }
      const cart = data.lines
        ? { items: data.lines }
        : await Cart.findOne({ user }).session(session);
      const { products, items, subtotal, discount, fee, total, coupon } =
        await priceCart(cart, data, session);
      if (data.lines && total !== data.expectedTotal)
        throw new ApiError(
          409,
          "Total changed. Refresh your order before placing it.",
        );
      for (const p of products.values()) await p.save({ session });
      if (coupon) {
        coupon.usedCount += 1;
        await coupon.save({ session });
      }
      const [order] = await Order.create(
        [
          {
            user,
            idempotencyKey: key,
            items,
            address: data.address,
            paymentMethod: "cod",
            subtotal: rupees(subtotal),
            discount: rupees(discount),
            shippingFee: rupees(fee),
            total,
            coupon: coupon?._id || null,
            couponCode: coupon?.code,
          },
        ],
        { session },
      );
      await orderNotice(order, session);
      await Payment.create([{ order: order._id, amount: total }], { session });
      await Shipping.create([{ order: order._id, fee: rupees(fee) }], {
        session,
      });
      if (!data.lines) {
        cart.items = [];
        await cart.save({ session });
      }
      return { order, replayed: false };
    });
  } catch (e) {
    if (e.code === 11000) {
      const prior = await Order.findOne({ user, idempotencyKey: key });
      if (prior) return { order: prior, replayed: true };
    }
    throw e;
  }
};
export const cancel = async (id, user) => {
  return transaction(async (session) => {
    const filter = {
      _id: id,
      ...(user.role === "admin" ? {} : { user: user._id }),
    };
    const order = found(
      await Order.findOne(filter).session(session),
      "Order not found",
    );
    if (order.status === "cancelled") return order;
    if (
      !["pending", "processing"].includes(order.status) ||
      order.paymentStatus !== "pending"
    )
      throw new ApiError(409, "Only unpaid, unshipped orders may be cancelled");
    const products = new Map();
    for (const i of order.items) {
      const key = String(i.product);
      let p = products.get(key);
      if (!p) {
        p = found(
          await Product.findById(i.product).session(session),
          "Product inventory missing",
        );
        products.set(key, p);
      }
      adjustStock(p, i, i.quantity);
    }
    for (const p of products.values()) await p.save({ session });
    if (order.coupon)
      await Coupon.updateOne(
        { _id: order.coupon, usedCount: { $gt: 0 } },
        { $inc: { usedCount: -1 } },
        { session },
      );
    order.status = "cancelled";
    order.paymentStatus = "cancelled";
    await order.save({ session });
    await Payment.updateOne(
      { order: id },
      { $set: { status: "cancelled" } },
      { session },
    );
    await Shipping.updateOne(
      { order: id },
      { $set: { status: "cancelled" } },
      { session },
    );
    await orderNotice(order, session);
    return order;
  });
};
const transitions = {
  pending: ["processing"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
export const changeStatus = async (id, status, tracking = {}) =>
  transaction(async (session) => {
    const order = found(
      await Order.findById(id).session(session),
      "Order not found",
    );
    if (order.status === status) return order;
    if (!transitions[order.status]?.includes(status))
      throw new ApiError(409, "Invalid order status transition");
    if (status === "shipped" && (!tracking.carrier || !tracking.trackingNumber))
      throw new ApiError(
        400,
        "Carrier and tracking number are required to ship",
      );
    order.status = status;
    await orderNotice(order, session, tracking);
    await order.save({ session });
    if (["shipped", "delivered"].includes(status))
      await Shipping.updateOne(
        { order: id },
        { $set: { status, ...(status === "shipped" ? tracking : {}) } },
        { session },
      );
    return order;
  });
