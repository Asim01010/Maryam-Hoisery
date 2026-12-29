import express from "express";
import User from "../users/users.model.js";
import Product from "../products/products.model.js";
import { protect } from "../../middleware/auth.middleware.js";
import { oid, send, found, parse, idSchema } from "../../utils/commerce.js";
import { z } from "zod";
const router = express.Router();
router.use(protect);
const list = async (req, res) => {
  const user = found(
    await User.findById(req.user._id).populate({
      path: "wishlist",
      match: { isActive: { $ne: false } },
      select: "name price images stock",
    }),
  );
  send(res, user.wishlist || []);
};
const add = async (req, res) => {
  const id = oid(
    req.params.productId ||
      parse(z.object({ productId: idSchema }).strict(), req.body).productId,
  );
  found(
    await Product.exists({ _id: id, isActive: { $ne: false } }),
    "Product not found",
  );
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: id } });
  return list(req, res);
};
router.get("/", list);
router.post("/", add);
router.post("/:productId", add);
router.delete("/:productId", async (req, res) => {
  await User.updateOne(
    { _id: req.user._id },
    { $pull: { wishlist: oid(req.params.productId) } },
  );
  return list(req, res);
});
export default router;
