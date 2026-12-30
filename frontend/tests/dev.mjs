import fs from "node:fs";
import mongoose from "mongoose";
import { startReplica } from "./replica.mjs";
import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import next from "next";
import { createServer } from "node:http";
config({ path: ".env.local" });
process.env.JWT_SECRET ||= randomUUID();
if (process.env.NODE_ENV === "production") throw Error("Development only");
const dir = "../backend/.mongo-dev";
fs.mkdirSync(dir, { recursive: true });
const db = await startReplica(dir, true);
try {
  process.env.MONGODB_URI = db.uri;
  await import("../server/modules/products/products.model.js");
  const { connectDB } = await import("../server/config/database.js");
  await connectDB();
  if (process.argv.includes("--catalog")) {
    const Product = mongoose.model("Product");
    if (!(await Product.exists({}))) {
      const { PRODUCTS } = await import(
        "../src/products/data/sampleProducts.js"
      );
      await Product.insertMany(
        PRODUCTS.map((p) => ({
          name: p.name,
          gender: p.gender.toLowerCase(),
          category: p.category,
          brand: p.brand,
          fabric: p.fabric,
          images: p.images,
          price: p.salePrice ?? p.regularPrice,
          regularPrice: p.regularPrice,
          sizes: [...new Set(p.variants.map((v) => v.size))],
          colors: [...new Set(p.variants.map((v) => v.color))],
          variants: p.variants.map((v, i) => ({
            ...v,
            sku: "MH-" + p.id + "-" + i,
          })),
          stock: p.variants.reduce((n, v) => n + v.stock, 0),
        })),
      );
      console.log("Loaded local sample catalog");
    }
  }
  const app = next({ dev: true, webpack: true, dir: process.cwd() });
  await app.prepare();
  const server = createServer(app.getRequestHandler()).listen(3000, "127.0.0.1", () =>
    console.log("Local store at http://127.0.0.1:3000"),
  );
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.once("close", resolve);
    for (const signal of ["SIGINT", "SIGTERM"])
      process.once(signal, () => server.close());
  });
  await app.close();
} finally {
  await mongoose.disconnect();
  await db.stop();
}
