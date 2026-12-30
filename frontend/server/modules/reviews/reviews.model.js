import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 2000 },
    displayName: { type: String, required: true },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true },
);
schema.index({ user: 1, product: 1 }, { unique: true });
schema.index({ product: 1, isVisible: 1, createdAt: -1 });
export default mongoose.models.Review || mongoose.model("Review", schema);
