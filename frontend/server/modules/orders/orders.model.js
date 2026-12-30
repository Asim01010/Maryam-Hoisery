import mongoose from "mongoose";
const address = new mongoose.Schema(
  {
    name: String,
    phone: String,
    line1: String,
    line2: String,
    city: String,
    province: String,
    postalCode: String,
    country: String,
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    idempotencyKey: { type: String, required: true },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        name: String,
        price: Number,
        quantity: Number,
        size: String,
        color: String,
      },
    ],
    address: { type: address, required: true },
    currency: { type: String, default: "PKR" },
    subtotal: { type: Number, required: true },
    discount: { type: Number, required: true },
    shippingFee: { type: Number, required: true },
    total: { type: Number, required: true },
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      default: null,
    },
    couponCode: String,
    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "cancelled"],
      default: "pending",
    },
    paymentMethod: { type: String, enum: ["cod"], default: "cod" },
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ user: 1, idempotencyKey: 1 }, { unique: true });
schema.index({ "items.product": 1, paymentStatus: 1, status: 1 });
schema.index({ user: 1, createdAt: -1, _id: -1 });
schema.index({ status: 1, createdAt: -1 });
export default mongoose.models.Order || mongoose.model("Order", schema);
