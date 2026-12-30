import type { ProductRecord } from "../../types";
﻿import { pages, adapt } from "../../shop";
import { CATEGORIES, BRANDS, GENDERS } from "./filterOptions";
export const PRODUCTS: ReturnType<typeof adapt>[] = [];
export async function loadCatalog() {
  const products = (await pages<ProductRecord>("/products")).map(adapt);
  PRODUCTS.splice(0, PRODUCTS.length, ...products);
  for (const p of products) {
    if (!Object.hasOwn(CATEGORIES, p.category))
      Object.defineProperty(CATEGORIES, p.category, {
        value: [],
        enumerable: true,
      });
    if (p.brand && !BRANDS.includes(p.brand)) BRANDS.push(p.brand);
    if (!GENDERS.includes(p.gender)) GENDERS.push(p.gender);
  }
}
