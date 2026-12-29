import { z } from "zod";
import { text } from "../../utils/commerce.js";
export const addressSchema = z
  .object({
    name: text(100),
    phone: z
      .string()
      .trim()
      .regex(/^[+0-9 ()-]{7,25}$/),
    line1: text(250),
    line2: z.string().trim().max(250).optional(),
    city: text(100),
    province: text(100),
    postalCode: z.string().trim().max(20).optional(),
    country: z.literal("PK").default("PK"),
  })
  .strict();
const lines = z
  .array(
    z
      .object({
        product: z.string().regex(/^[a-f0-9]{24}$/),
        quantity: z.number().int().min(1).max(1000),
        size: z.string().max(50),
        color: z.string().max(50),
      })
      .strict(),
  )
  .min(1)
  .max(100);
export const quoteSchema = z
  .object({ lines, couponCode: z.string().trim().max(40).optional() })
  .strict();
export const checkoutSchema = z
  .object({
    address: addressSchema,
    otp: z.string().regex(/^\d{6}$/).optional(),
    lines: lines.optional(),
    expectedTotal: z.number().nonnegative().optional(),
    paymentMethod: z.literal("cod").default("cod"),
    couponCode: z.string().trim().max(40).optional(),
  })
  .strict();
