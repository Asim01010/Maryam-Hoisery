import { Link } from "@/navigation";
import { useCart } from "../../Cart/useCart";
import { useState, useEffect } from "react";
import { motion as Motion, useReducedMotion } from "framer-motion";
import { X, ShoppingBag } from "lucide-react";
import { Stars } from "./FilterControls";
import { priceInfo } from "../utils/productHelpers";
import { COLORS } from "../data/filterOptions";
import { formatPKR } from "../utils/formatPKR";

// Stock is read per size+color variant, exactly like the real schema will work.
const QuickView = ({ product: p, onClose, onAdd }) => {
  const reduce = useReducedMotion();
  const { items } = useCart();
  const colors = [...new Set(p.variants.map((v) => v.color))];
  const [color, setColor] = useState(
    colors.find((c) => p.variants.some((v) => v.color === c && v.stock > 0)) ||
      colors[0],
  );
  const forColor = p.variants.filter((v) => v.color === color);
  const [size, setSize] = useState(
    forColor.find((v) => v.stock > 0)?.size ?? null,
  );
  const { price, pct } = priceInfo(p);
  const variant = p.variants.find((v) => v.color === color && v.size === size);

  const remaining =
    Math.min(1000, variant?.stock ?? 0) -
    items
      .filter(
        (i) =>
          i.productId === p.id &&
          (!variant?.sku || (i.size === size && i.color === color)),
      )
      .reduce((n, i) => n + i.qty, 0);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const pickColor = (c) => {
    setColor(c);
    setSize(p.variants.find((v) => v.color === c && v.stock > 0)?.size ?? null);
  };

  return (
    <Motion.div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <Motion.div
        role="dialog"
        aria-modal="true"
        aria-label={p.name}
        initial={reduce ? false : { y: 30, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: reduce ? 0 : 20, opacity: 0 }}
        className="shop-preview rounded-3xl shadow-2xl relative bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto grid md:grid-cols-2"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 p-2 bg-white rounded-full shadow hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="aspect-[3/4] md:aspect-auto bg-gray-100">
          <img
            src={p.images[0]}
            alt={p.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-6 md:p-8 flex flex-col">
          <p className="text-sm text-gray-500">
            {p.brand} · {p.gender} · {p.category}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">{p.name}</h2>
          <Link
            onClick={onClose}
            to={"/products/" + p.id}
            className="underline text-teal-800 text-sm"
          >
            View full details
          </Link>
          <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
            <Stars value={p.rating} />
            {p.rating} ({p.reviews} reviews)
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-bold">{formatPKR(price)}</span>
            {pct > 0 && (
              <>
                <span className="text-gray-400 line-through">
                  {formatPKR(p.regularPrice)}
                </span>
                <span className="text-sm font-semibold text-red-500">
                  {pct}% OFF
                </span>
              </>
            )}
          </div>
          <p className="mt-3 text-sm text-gray-600">
            {[p.fabric, p.description].filter(Boolean).join(" / ")}
          </p>

          <p className="mt-6 text-sm font-medium">
            Color:{" "}
            <span className="font-normal text-gray-600">
              {color || "Standard"}
            </span>
          </p>
          <div className="mt-2 flex gap-2.5 flex-wrap">
            {colors.map((c) => (
              <button
                key={c}
                title={c}
                aria-label={c || "Standard"}
                aria-pressed={c === color}
                onClick={() => pickColor(c)}
                className={`w-9 h-9 rounded-full border border-gray-300 ${c === color ? "ring-2 ring-offset-2 ring-[#48CAB2]" : ""}`}
                style={{ background: COLORS.find((x) => x.name === c)?.hex }}
              />
            ))}
          </div>

          <p className="mt-5 text-sm font-medium">Size</p>
          <div className="mt-2 flex gap-2 flex-wrap">
            {forColor.map((v) => (
              <button
                key={v.size}
                disabled={v.stock === 0}
                onClick={() => setSize(v.size)}
                aria-pressed={v.size === size}
                className={`min-w-[3rem] px-3 py-2 text-sm border ${v.size === size ? "bg-black text-white border-black" : "border-gray-300"} ${v.stock === 0 ? "opacity-40 line-through cursor-not-allowed" : "hover:border-black"}`}
              >
                {v.size || "One size"}
              </button>
            ))}
          </div>
          {variant && (
            <p className="mt-3 text-xs text-gray-500">
              {variant.stock > 0
                ? `${variant.stock} in stock for ${size} / ${color}`
                : "Out of stock"}
            </p>
          )}

          <div className="mt-6" />
          <button
            disabled={!variant || remaining <= 0}
            onClick={() => {
              onAdd(p, variant);
              onClose();
            }}
            className="mt-auto w-full py-3.5 rounded-xl bg-[#103f39] hover:bg-[#116555] text-white font-semibold flex items-center justify-center gap-2 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-5 h-5" />{" "}
            {remaining > 0
              ? "Add to Cart"
              : variant?.stock
                ? "Maximum in cart"
                : "Out of stock"}
          </button>
        </div>
      </Motion.div>
    </Motion.div>
  );
};

export default QuickView;
