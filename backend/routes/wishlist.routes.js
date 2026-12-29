import express from "express";
import User from "../models/user.model.js";
import Product from "../models/product.model.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

const sendList = async (res, userId) => {
  const user = await User.findById(userId).populate("wishlist", "name price images stock");
  res.json({ success: true, data: user.wishlist });
};

router.get("/", async (req, res) => sendList(res, req.user._id));

router.post("/:productId", async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) {
    return res.status(404).json({ success: false, message: "Product not found" });
  }
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.params.productId } });
  await sendList(res, req.user._id);
});

router.delete("/:productId", async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });
  await sendList(res, req.user._id);
});

export default router;