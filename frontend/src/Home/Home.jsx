import PopularCollection from "./components/PopularCollection";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Hero from "./components/Hero";
import CompleteLook from "./components/CompleteLook";
import ProductCard from "../products/components/ProductCard";
import QuickView from "../products/components/QuickView";
import { PRODUCTS } from "../products/data/catalog";
import { RULES } from "../products/data/filterOptions";
import { totalStock } from "../products/utils/productHelpers";
import { useCart } from "../Cart/useCart";
import { toCartItem } from "../Cart/cartHelpers";
import { useWishlist } from "../Wishlist/useWishlist";
export default function Home() {
  const available = PRODUCTS.filter((p) => totalStock(p) > 0);
  const featured = [
    [
      "New Arrivals",
      available
        .filter((p) => p.addedDaysAgo <= RULES.newDays)
        .sort((a, b) => a.addedDaysAgo - b.addedDaysAgo),
    ],
    [
      "Sale Products",
      available
        .filter((p) => p.salePrice != null)
        .sort((a, b) => b.sold - a.sold),
    ],
  ];

  const { add } = useCart(),
    { has, toggle } = useWishlist();
  const [quick, view] = useState(null);
  const [added, setAdded] = useState("");
  useEffect(() => {
    if (added) {
      const timer = setTimeout(() => setAdded(""), 3500);
      return () => clearTimeout(timer);
    }
  }, [added]);
  return (
    <>
      <Hero />
      <PopularCollection />
      {!featured.some(([, list]) => list.length) && (
        <div className="text-center py-10">
          <Link to="/products" className="underline">
            Browse all products
          </Link>
          <CompleteLook />
        </div>
      )}
      {featured
        .filter(([, list]) => list.length)
        .map(([title, list], idx) => (
          <section
            key={title}
            className="max-w-[1440px] mx-auto px-4 sm:px-8 mt-12"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl sm:text-3xl font-semibold">{title}</h2>
              <Link
                className="underline underline-offset-4 text-sm"
                to={"/products?collection=" + encodeURIComponent(title)}
              >
                View all
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {list.slice(0, 4).map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  wished={has(p.id)}
                  onWish={toggle}
                  onQuickView={view}
                />
              ))}
            </div>
            {idx === 0 && <CompleteLook />}
          </section>
        ))}
      <div className="h-14" />
      {quick && (
        <QuickView
          product={quick}
          onClose={() => view(null)}
          onAdd={(p, v) => {
            add(toCartItem(p, v));
            setAdded(p.name);
          }}
        />
      )}
      {added && (
        <div
          role="status"
          className="fixed z-50 bottom-5 left-1/2 -translate-x-1/2 w-max max-w-[95vw] flex items-center gap-4 bg-black text-white p-4 text-sm"
        >
          <span>{added} added</span>
          <Link className="underline shrink-0" to="/cart">
            View cart
          </Link>
          <button aria-label="Dismiss" onClick={() => setAdded("")}>
            ×
          </button>
        </div>
      )}
    </>
  );
}
