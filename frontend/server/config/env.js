import "dotenv/config";
import { z } from "zod";

const rate = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/)
  .transform(Number)
  .pipe(z.number().max(10000000));
const envSchema = z.object({
  SHIPPING_FLAT_PKR: rate.prefault("250"),
  FREE_SHIPPING_FROM_PKR: rate.prefault("5000"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(5001),

  MONGODB_URI: z.string().min(1),

  JWT_SECRET: z
    .string()
    .trim()
    .min(32)
    .refine(
      (v) => !/^([a-z0-9])\1+$|^(change[_-]?me|replace[_-]|your[_-])/i.test(v),
      "Generate a fresh signing secret",
    ),

  JWT_EXPIRES_IN: z.string().default("15m"),

  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),

  CLIENT_URL: z.string().url().default("http://localhost:5173"),
});

const productionSchema = envSchema.extend({
  SHIPPING_FLAT_PKR: rate,
  FREE_SHIPPING_FROM_PKR: rate,
  CLIENT_URL: z
    .url({ protocol: /^https$/ })
    .refine(
      (value) => new URL(value).origin === value,
      "Set the exact HTTPS origin without a trailing slash",
    ),
});
const result = (
  process.env.NODE_ENV === "production" ? productionSchema : envSchema
).safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment configuration:");

  result.error.issues.forEach((issue) => {
    console.error(`${issue.path.join(".")}: ${issue.message}`);
  });

  throw new Error("Missing or invalid server configuration");
}

export const env = result.data;
