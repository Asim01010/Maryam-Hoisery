// TEMPORARY static options. Later these come from MongoDB (admin-managed) via GET /api/filters/config
export const GENDERS = ["Men", "Women", "Unisex"];
export const CATEGORIES = {
  Shirts: ["Casual Shirts", "Formal Shirts"],
  "T-Shirts": ["Crew Neck", "Graphic Tees"],
  "Polo Shirts": [],
  Jeans: ["Slim Fit", "Straight Fit"],
  Trousers: [],
  Hoodies: [],
  Sweatshirts: [],
  Jackets: ["Puffer", "Denim"],
  Sweaters: [],
  Dresses: ["Casual Dresses", "Party Dresses"],
  Kurtas: ["Cotton Kurtas", "Embroidered Kurtas"],
  "Shalwar Kameez": [],
  Tops: [],
  Skirts: [],
  Activewear: [],
  Nightwear: [],
  Accessories: [],
};
export const SIZE_GROUPS = [
  { label: "Clothing", sizes: ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] },
  {
    label: "Waist / Numeric",
    sizes: ["26", "28", "30", "32", "34", "36", "38", "40", "42"],
  },
  { label: "Other", sizes: ["Free Size", "Custom Size"] },
];
export const COLORS = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Red", hex: "#D62828" },
  { name: "Blue", hex: "#2F6FDE" },
  { name: "Navy Blue", hex: "#1B2A49" },
  { name: "Green", hex: "#2E8B57" },
  { name: "Olive", hex: "#6B6B2F" },
  { name: "Yellow", hex: "#F4C430" },
  { name: "Pink", hex: "#F28AB2" },
  { name: "Purple", hex: "#7B4FBF" },
  { name: "Brown", hex: "#7A4B2A" },
  { name: "Beige", hex: "#D9C3A0" },
  { name: "Grey", hex: "#8A8D91" },
  { name: "Maroon", hex: "#6D1A2B" },
  { name: "Cream", hex: "#F5ECD7" },
  { name: "Orange", hex: "#F28C28" },
  {
    name: "Multicolor",
    hex: "conic-gradient(#D62828,#F4C430,#2E8B57,#2F6FDE,#7B4FBF,#D62828)",
  },
];
export const AVAILABILITY = ["In Stock", "Low Stock", "Out of Stock"];
export const STOCK_AGE = [
  "New Stock",
  "Old Stock",
  "Recently Added",
  "Recently Restocked",
];
export const COLLECTIONS = ["New Arrivals", "Best Sellers", "Sale Products"];
export const DISCOUNTS = [10, 20, 30, 40, 50, 60];
export const BRANDS = [
  "Maryam Garments",
  "Urban Thread",
  "Lawn & Linen",
  "Northside",
];
export const FABRICS = [
  "Cotton",
  "Lawn",
  "Linen",
  "Denim",
  "Fleece",
  "Wool",
  "Jersey",
  "Chiffon",
  "Khaddar",
  "Polyester",
  "Silk",
];
export const SORTS = [
  ["recommended", "Recommended"],
  ["newest", "Newest First"],
  ["oldest", "Oldest First"],
  ["price-low", "Price: Low to High"],
  ["price-high", "Price: High to Low"],
  ["best-selling", "Best Selling"],
  ["rating", "Highest Rated"],
  ["discount", "Highest Discount"],
];
// Business rules (configurable by admin later)
export const RULES = {
  newDays: 30,
  oldDays: 90,
  restockDays: 14,
  lowStock: 10,
};
export const PRICE_MAX = 20000;
