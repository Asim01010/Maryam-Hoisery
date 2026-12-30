import express from "express";
import { z } from "zod";
import { protect, adminOnly } from "../middleware/auth.middleware.js";
import { oid, parse, text, send, found, paged } from "../utils/commerce.js";
export function catalogRouter(Model) {
  const router = express.Router();
  const schema = z
    .object({
      name: text(),
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .max(100),
      description: z.string().max(1000).optional(),
      isActive: z.boolean().optional(),
    })
    .strict();
  router.get("/", (req, res) =>
    paged(res, Model, { isActive: true }, req.query),
  );
  router.get("/:id", async (req, res) =>
    send(
      res,
      found(await Model.findOne({ _id: oid(req.params.id), isActive: true })),
    ),
  );
  router.post("/", protect, adminOnly, async (req, res) =>
    send(res, await Model.create(parse(schema, req.body)), 201),
  );
  router.patch("/:id", protect, adminOnly, async (req, res) =>
    send(
      res,
      found(
        await Model.findByIdAndUpdate(
          oid(req.params.id),
          {
            $set: parse(
              schema.partial().refine((v) => Object.keys(v).length > 0),
              req.body,
            ),
          },
          { returnDocument: "after", runValidators: true },
        ),
      ),
    ),
  );
  // Archive rather than deleting references.
  router.delete("/:id", protect, adminOnly, async (req, res) =>
    send(
      res,
      found(
        await Model.findByIdAndUpdate(
          oid(req.params.id),
          { $set: { isActive: false } },
          { returnDocument: "after" },
        ),
      ),
    ),
  );
  return router;
}
