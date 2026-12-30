import { supportsTransactions } from "../config/readiness.js";
import mongoose from "mongoose";
import { z } from "zod";
import ApiError from "./ApiError.js";

export const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid ID");
export const oid = (v) => {
  if (!idSchema.safeParse(v).success)
    throw new ApiError(400, "Invalid resource ID");
  return v;
};
export const parse = (schema, data) => {
  const result = schema.safeParse(data);
  if (!result.success)
    throw new ApiError(
      400,
      "Validation failed",
      result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    );
  return result.data;
};
export const text = (max = 100) => z.string().trim().min(1).max(max);
export const cash = z
  .number()
  .finite()
  .min(0)
  .max(10000000)
  .refine(
    (v) => Math.abs(v * 100 - Math.round(v * 100)) < 0.00001,
    "At most two decimal places",
  );
export const paisa = (n) => {
  if (
    !Number.isFinite(n) ||
    n < 0 ||
    !Number.isSafeInteger(Math.round(n * 100))
  )
    throw new ApiError(409, "Invalid stored price");
  return Math.round(n * 100);
};
export const rupees = (n) => n / 100;
export const send = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });
export const found = (value, message = "Resource not found") => {
  if (!value) throw new ApiError(404, message);
  return value;
};
export const pageParams = (q) => {
  const x = parse(
    z.object({
      page: z.coerce.number().int().min(1).max(10000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(12),
    }),
    q,
  );
  return { ...x, skip: (x.page - 1) * x.limit };
};
export const literalRegex = (v) => new RegExp(RegExp.escape(v), "i");
export const paged = async (res, Model, filter, query, select) => {
  const { page, limit, skip } = pageParams(query);
  let q = Model.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit);
  if (select) q = q.select(select);
  const [data, total] = await Promise.all([
    q.lean(),
    Model.countDocuments(filter),
  ]);
  res.json({
    success: true,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data,
  });
};
export const transaction = async (fn) => {
  if (!(await supportsTransactions()))
    throw new ApiError(
      503,
      "This operation requires a MongoDB replica set (see SETUP.md)",
    );
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};
