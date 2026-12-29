import { Link } from "react-router-dom";
import { useState } from "react";
import { motion as Motion } from "framer-motion";
import { Heart, Eye, ShoppingBag } from "lucide-react";
import { Stars } from "./FilterControls";
import { COLORS, RULES } from "../data/filterOptions";
import { formatPKR } from "../utils/formatPKR";
import { priceInfo, totalStock } from "../utils/productHelpers";

const ProductCard = ({ product: p, index, wished, onWish, onQuickView }) => {
  const [imgErr, setImgErr] = useState(false);
  const { price, pct } = priceInfo(p);
  const stock = totalStock(p);
  const out = stock === 0;
  const colors = [
    ...new Set(p.variants.filter((v) => v.stock > 0).map((v) => v.color)),
  ];
  const sizes = [
    ...new Set(p.variants.filter((v) => v.stock > 0).map((v) => v.size)),
  ];
  const isNew = p.addedDaysAgo <= RULES.newDays;

  return (
    <Motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 7) * 0.04 }}
      className="group"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
        {imgErr ? (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
            {p.category}
          </div>
        ) : (
          <>
            <img
              src={p.images[0]}
              alt={p.name}
              loading="lazy"
              onError={() => setImgErr(true)}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 group-hover:opacity-0 ${out ? "grayscale opacity-70" : ""}`}
            />
            <img
              src={p.images[1] || p.images[0]}
              alt=""
              loading="lazy"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 transition-all duration-700 group-hover:opacity-100 group-hover:scale-100"
            />
          </>
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          {pct > 0 && (
            <span className="px-2.5 py-1 bg-red-500 text-white text-xs font-semibold">
              {pct}% OFF
            </span>
          )}
          {isNew && !out && (
            <span className="px-2.5 py-1 bg-black text-white text-xs font-semibold">
              New
            </span>
          )}
          {out && (
            <span className="px-2.5 py-1 bg-gray-800 text-white text-xs font-semibold">
              Out of stock
            </span>
          )}
        </div>

        <Link
          to={"/products/" + p.id}
          aria-label={"View " + p.name}
          className="absolute inset-0 cursor-pointer"
        />
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onWish(p)}
            aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={wished}
            className="p-2 bg-white rounded-full shadow-lg hover:scale-110 transition-transform"
          >
            <Heart
              className={`w-4 h-4 ${wished ? "fill-red-500 text-red-500" : "text-gray-700"}`}
            />
          </button>
          <button
            type="button"
            onClick={() => onQuickView(p)}
            aria-label={`Quick view ${p.name}`}
            className="p-2 bg-white rounded-full shadow-lg hover:scale-110 transition-transform lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="w-4 h-4 text-gray-700" />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-3 flex gap-2 lg:translate-y-full lg:group-hover:translate-y-0 lg:focus-within:translate-y-0 transition-transform duration-300 bg-gradient-to-t from-black/60 to-transparent">
          <button
            type="button"
            disabled={out}
            onClick={() => onQuickView(p)}
            className="flex-1 py-2.5 text-sm font-semibold bg-[#48CAB2] hover:bg-[#3da890] text-white flex items-center justify-center gap-2 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-4 h-4" />{" "}
            {out ? "Unavailable" : "Choose options"}
          </button>
          <button
            type="button"
            onClick={() => onQuickView(p)}
            className="hidden sm:block px-3 py-2.5 text-sm font-medium bg-white text-black hover:bg-gray-100 transition-colors"
          >
            Quick view
          </button>
        </div>
      </div>

      <div className="pt-3">
        <p className="text-xs text-gray-500">
          {p.gender} · {p.category}
        </p>
        <h3 className="mt-0.5 font-semibold text-gray-900 leading-snug line-clamp-1">
          <Link to={"/products/" + p.id}>{p.name}</Link>
        </h3>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
          <Stars value={p.rating} className="w-3.5 h-3.5" />({p.reviews})
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-bold text-gray-900">{formatPKR(price)}</span>
          {pct > 0 && (
            <span className="text-sm text-gray-400 line-through">
              {formatPKR(p.regularPrice)}
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center -space-x-1">
            {colors.slice(0, 5).map((c) => (
              <span
                key={c}
                title={c}
                className="w-4 h-4 rounded-full border border-gray-300 ring-1 ring-white"
                style={{ background: COLORS.find((x) => x.name === c)?.hex }}
              />
            ))}
            {colors.length > 5 && (
              <span className="pl-2 text-xs text-gray-500">
                +{colors.length - 5}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 truncate">{sizes.join(" · ")}</p>
        </div>
        {!out && stock <= RULES.lowStock && (
          <p className="mt-1.5 text-xs font-medium text-orange-600">
            Only {stock} left
          </p>
        )}
      </div>
    </Motion.article>
  );
};

export default ProductCard;
