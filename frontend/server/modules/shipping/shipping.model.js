import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    carrier: { type: String, default: "" },
    trackingNumber: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    fee: { type: Number, required: true },
  },
  { timestamps: true, optimisticConcurrency: true },
);
export default mongoose.models.Shipping || mongoose.model("Shipping", schema);
