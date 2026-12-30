import Order from "../orders/orders.model.js";
import Review from "../reviews/reviews.model.js";
import express from "express";
import { z } from "zod";
import fs from "node:fs/promises";
import Product from "./products.model.js";
import { productSchema } from "./products.validation.js";
import { activeFilter, syncVariants } from "./products.service.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import { upload, saveImage } from "../../middleware/upload.middleware.js";
import {
  oid,
  parse,
  send,
  found,
  pageParams,
  literalRegex,
} from "../../utils/commerce.js";
import ApiError from "../../utils/ApiError.js";
const router = express.Router();
// Share only concurrent public reads. Never retain stock after a query completes.
const pendingPages = new Map();
router.get("/", async (req, res) => {
  const key = req.originalUrl;
  if (!pendingPages.has(key)) {
    pendingPages.set(key, catalogPage(req.query).finally(() => pendingPages.delete(key)));
  }
  res.json(await pendingPages.get(key));
});

async function catalogPage(query) {
  const input = parse(
    z.object({
      search: z.string().trim().max(100).optional(),
      category: z.string().max(100).optional(),
      brand: z.string().max(100).optional(),
      gender: z.enum(["men", "women", "unisex", "kids"]).optional(),
      minPrice: z.coerce.number().nonnegative().optional(),
      maxPrice: z.coerce.number().nonnegative().optional(),
      sort: z
        .enum(["newest", "price_asc", "price_desc", "name"])
        .default("newest"),
    }),
    query,
  );
  const { page, limit, skip } = pageParams(query);
  const filter = { ...activeFilter };
  if (input.search) filter.name = literalRegex(input.search);
  if (input.category) filter.category = input.category;
  if (input.brand) filter.brand = input.brand;
  if (input.gender)
    filter.gender = ["men", "women"].includes(input.gender)
      ? { $in: [input.gender, "unisex"] }
      : input.gender;
  if (input.minPrice !== undefined || input.maxPrice !== undefined)
    filter.price = {
      ...(input.minPrice !== undefined ? { $gte: input.minPrice } : {}),
      ...(input.maxPrice !== undefined ? { $lte: input.maxPrice } : {}),
    };
  if (
    input.minPrice !== undefined &&
    input.maxPrice !== undefined &&
    input.minPrice > input.maxPrice
  )
    throw new ApiError(400, "Invalid price range");
  const sort = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    name: { name: 1 },
  }[input.sort];
  const [data, total] = await Promise.all([
    Product.find(filter)
      .sort({ ...sort, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  // Limit aggregates to the current catalog page.
  const ids = data.map((p) => p._id);
  const [sales, ratings] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          status: "delivered",
          "items.product": { $in: ids },
        },
      },
      { $unwind: "$items" },
      { $match: { "items.product": { $in: ids } } },
      { $group: { _id: "$items.product", sold: { $sum: "$items.quantity" } } },
    ]),
    Review.aggregate([
      { $match: { isVisible: true, product: { $in: ids } } },
      {
        $group: {
          _id: "$product",
          rating: { $avg: "$rating" },
          reviews: { $sum: 1 },
        },
      },
    ]),
  ]);
  for (const product of data) {
    const stats = ratings.find((r) => r._id.equals(product._id));
    product.rating = Number((stats?.rating || 0).toFixed(1));
    product.reviews = stats?.reviews || 0;
    product.sold = sales.find((r) => r._id.equals(product._id))?.sold || 0;
  }
  return {
    success: true,
    page,
    total,
    limit,
    totalPages: Math.ceil(total / limit),
    data,
  };
}
router.get("/categories", async (req, res) =>
  send(res, await Product.distinct("category", activeFilter)),
);
router.get("/:id", async (req, res) =>
  send(
    res,
    found(
      await Product.findOne({ _id: oid(req.params.id), ...activeFilter }),
      "Product not found",
    ),
  ),
);
router.post("/", protect, adminOnly, async (req, res) => {
  const p = new Product(parse(productSchema, req.body));
  syncVariants(p);
  await p.save();
  send(res, p, 201);
});
router.put("/:id", protect, adminOnly, async (req, res) => {
  const p = found(
    await Product.findById(oid(req.params.id)),
    "Product not found",
  );
  const data = parse(
    productSchema.partial().refine((v) => Object.keys(v).length > 0),
    req.body,
  );
  // Existing variant identities must remain stable for cancellation/restocking.
  if (data.variants !== undefined && p.variants?.length) {
    const keys = (v) =>
      v
        .map((x) => JSON.stringify([x.sku, x.size, x.color]))
        .sort()
        .join("|");
    if (keys(data.variants) !== keys(p.variants))
      throw new ApiError(
        409,
        "Existing variant identities cannot be removed or changed; create a new product instead",
      );
  }
  if (data.variants?.length && !p.variants?.length)
    throw new ApiError(
      409,
      "Create a new variant-based product instead of converting existing inventory",
    );
  if (
    p.variants?.length &&
    data.stock !== undefined &&
    data.variants === undefined
  )
    throw new ApiError(400, "Update variant stocks rather than total stock");
  p.set(data);
  syncVariants(p);
  await p.save();
  send(res, p);
});
router.delete("/:id", protect, adminOnly, async (req, res) => {
  const p = found(
    await Product.findById(oid(req.params.id)),
    "Product not found",
  );
  p.isActive = false;
  await p.save();
  send(res, p);
});
router.post(
  "/:id/image",
  protect,
  adminOnly,
  upload.single("image"),
  async (req, res) => {
    const p = found(
      await Product.findById(oid(req.params.id)),
      "Product not found",
    );
    if (p.images.length >= 30) throw new ApiError(409, "Image limit reached");
    const image = await saveImage(req.file);
    try {
      p.images.push(image.url);
      await p.save();
    } catch (e) {
      await fs.unlink(image.local).catch(() => {});
      throw e;
    }
    send(res, p);
  },
);
export default router;
