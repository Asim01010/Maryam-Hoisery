import { z } from "zod";
import { cash, text } from "../../utils/commerce.js";
const variants = z
  .array(
    z
      .object({
        sku: text(100),
        size: z.string().trim().max(50).default(""),
        color: z.string().trim().max(50).default(""),
        stock: z.number().int().min(0).max(1000000),
      })
      .strict(),
  )
  .max(200)
  .refine(
    (v) =>
      new Set(v.map((x) => x.sku)).size === v.length &&
      new Set(v.map((x) => JSON.stringify([x.size, x.color]))).size ===
        v.length,
    "Duplicate variant SKU or size/color",
  );
export const productSchema = z
  .object({
    name: text(200),
    description: z.string().max(5000).optional(),
    price: cash,
    regularPrice: cash.nullable().optional(),
    fabric: z.string().trim().max(100).optional(),
    category: text(),
    brand: z.string().trim().max(100).optional(),
    gender: z.enum(["men", "women", "unisex", "kids"]).optional(),
    sizes: z.array(text(50)).max(100).optional(),
    colors: z.array(text(50)).max(100).optional(),
    stock: z.number().int().min(0).max(1000000).optional(),
    variants: variants.optional(),
    images: z
      .array(
        z
          .string()
          .max(2048)
          .refine(
            (v) => v.startsWith("/uploads/") || /^https:\/\//i.test(v),
            "Use an HTTPS URL or /uploads/ path",
          ),
      )
      .max(30)
      .optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
