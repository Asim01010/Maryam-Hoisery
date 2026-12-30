import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: { type: Number, required: true, min: 1 },
        size: String,
        color: String,
      },
    ],
  },
  { timestamps: true, optimisticConcurrency: true },
);
export default mongoose.models.Cart || mongoose.model("Cart", schema);
