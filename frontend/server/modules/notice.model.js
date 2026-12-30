import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, required: true },
    sender: mongoose.Schema.Types.ObjectId, // Absent for automatic order updates
    message: { type: String, required: true },
    readAt: Date,
  },
  { timestamps: true },
);
schema.index({ recipient: 1, createdAt: -1 });
export const Notice = mongoose.models.Notice || mongoose.model("Notice", schema);

export function orderNotice(order, session, tracking = {}) {
  const messages = {
    pending: "Your order has been placed successfully. Please pay on delivery.",
    processing: "Your order is confirmed and being prepared for dispatch.",
    shipped: "Your order is on its way with " + tracking.carrier + ". Tracking number: " + tracking.trackingNumber,
    delivered: "Your order has been delivered. Thank you for shopping with us!",
    cancelled: "Your order has been cancelled.",
  };
  const reference = String(order._id).slice(-8).toUpperCase();
  return Notice.create([{
    recipient: order.user,
    message: "#" + reference + " - " + messages[order.status],
  }], { session });
}
