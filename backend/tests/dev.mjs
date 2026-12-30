import fs from "node:fs";
import mongoose from "mongoose";
import { startReplica } from "./replica.mjs";
import "dotenv/config";
if (process.env.NODE_ENV === "production") throw Error("Development only");
const dir = ".mongo-dev";
fs.mkdirSync(dir, { recursive: true });
const db = await startReplica(dir, true);
try {
  process.env.MONGODB_URI = db.uri;
  const app = (await import("../src/app.js")).default;
  const { env } = await import("../src/config/env.js");
  const { connectDB } = await import("../src/config/database.js");
  await connectDB();
  if (process.argv.includes("--catalog")) {
    const Product = mongoose.model("Product");
    if (!(await Product.exists({}))) {
      const { PRODUCTS } = await import(
        "../../frontend/src/products/data/sampleProducts.js"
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
  const server = app.listen(env.PORT, "127.0.0.1", () =>
    console.log("Local API on port", env.PORT),
  );
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.once("close", resolve);
    for (const signal of ["SIGINT", "SIGTERM"])
      process.once(signal, () => server.close());
  });
} finally {
  await mongoose.disconnect();
  await db.stop();
}
