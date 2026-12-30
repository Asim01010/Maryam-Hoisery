import type { GetServerSideProps } from "next";
import mongoose from "mongoose";
export { default } from "@/products/ProductPage";

let connection: Promise<typeof mongoose> | undefined;
export const getServerSideProps: GetServerSideProps = async ({ params, res }) => {
  const id = String(params?.id);
  if (!/^[a-f0-9]{24}$/i.test(id)) return { notFound: true };
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("Database unavailable");
    connection ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    await connection;
    const product = await mongoose.connection.collection("products").findOne(
      { _id: new mongoose.Types.ObjectId(id), isActive: { $ne: false } },
      { projection: { _id: 0, name: 1, description: 1, price: 1 } },
    );
    if (!product) return { notFound: true };
    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");
    return { props: { product } };
  } catch {
    connection = undefined;
    res.statusCode = 503;
    return { props: {} };
  }
};
