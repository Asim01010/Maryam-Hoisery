import mongoose from "mongoose";
const variant = new mongoose.Schema(
  {
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    sku: { type: String, required: true },
    stock: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 5000 },
    price: { type: Number, required: true, min: 0 },
    regularPrice: { type: Number, min: 0 },
    fabric: { type: String, default: "" },
    category: { type: String, required: true, trim: true },
    brand: { type: String, default: "" },
    gender: {
      type: String,
      enum: ["men", "women", "unisex", "kids"],
      default: "unisex",
    },
    sizes: [String],
    colors: [String],
    stock: { type: Number, default: 0, min: 0 },
    images: [String],
    variants: [variant],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ createdAt: -1, _id: 1 });
schema.index({ category: 1, gender: 1, isActive: 1 });
export default mongoose.models.Product || mongoose.model("Product", schema);
