export interface User {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "customer";
}
export interface Credentials {
  user: User;
  token: string;
  refreshToken: string;
}
export interface Variant {
  color: string;
  size: string;
  stock: number;
  sku?: string;
}
export interface ProductRecord {
  _id: string;
  name: string;
  category: string;
  gender: string;
  brand: string;
  price: number;
  regularPrice?: number;
  sizes: string[];
  colors: string[];
  images: string[];
  variants: Variant[];
  stock: number;
  rating?: number;
  reviews?: number;
  sold?: number;
  createdAt: string;
}
export interface CartLine {
  productId: string;
  qty: number;
  color: string;
  size: string;
  price: number;
  regularPrice: number;
}
