import express from "express";
import Product from "../models/product.model.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();
const admin = [protect, adminOnly];

const send = (res, data, status = 200) => {
  if (!data) return res.status(404).json({ success: false, message: "Product not found" });
  res.status(status).json({ success: true, data });
};

router.get("/", async (req, res) => {
  const { search, category } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const filter = {};
  if (search) filter.name = { $regex: RegExp.escape?.(String(search)) ?? String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (category) filter.category = String(category);

  const data = await Product.find(filter).sort("-createdAt").skip((page - 1) * 12).limit(12);
  const total = await Product.countDocuments(filter);
  res.json({ success: true, page, total, data });
});

router.get("/categories", async (req, res) => send(res, await Product.distinct("category")));
router.get("/:id", async (req, res) => send(res, await Product.findById(req.params.id)));

router.post("/", admin, async (req, res) => send(res, await Product.create(req.body), 201));

router.put("/:id", admin, async (req, res) =>
  send(res, await Product.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after", runValidators: true }))
);

router.delete("/:id", admin, async (req, res) => send(res, await Product.findByIdAndDelete(req.params.id)));

router.post("/:id/image", admin, upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Choose an image" });
  const update = { $push: { images: `/uploads/${req.file.filename}` } };
  send(res, await Product.findByIdAndUpdate(req.params.id, update, { returnDocument: "after" }));
});

export default router;