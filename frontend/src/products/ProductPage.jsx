import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "@/navigation";
import {
  Check,
  Heart,
  Truck,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { useCart } from "../Cart/useCart";
import { toCartItem } from "../Cart/cartHelpers";
import { useWishlist } from "../Wishlist/useWishlist";
import { api, pages, adapt } from "../shop";
import { PRODUCTS } from "./data/catalog";
import { COLORS } from "./data/filterOptions";
import { priceInfo, totalStock } from "./utils/productHelpers";
import { formatPKR as money } from "./utils/formatPKR";
import ProductCard from "./components/ProductCard";
import QuickView from "./components/QuickView";
import Reviews from "./Reviews";

export default function ProductPage() {
  const { id } = useParams(),
    { hash } = useLocation();
  const [product, setProduct] = useState(null),
    [reviews, setReviews] = useState([]),
    [error, fail] = useState(""),
    [version, reload] = useState(0);
  useEffect(() => {
    let active = true;
    api("/products/" + id)
      .then((r) => {
        if (active) setProduct(adapt(r.data));
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    let active = true;
    pages("/reviews/product/" + id)
      .then((r) => {
        if (active) setReviews(r);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [id, version]);
  useEffect(() => {
    if (product && hash === "#reviews") {
      const timer = setTimeout(
        () => document.getElementById("reviews")?.scrollIntoView(),
        100,
      );
      return () => clearTimeout(timer);
    }
  }, [product, hash]);
  if (!product)
    return (
      <main className="p-16 text-center">
        {error || "Loading product..."}{" "}
        <Link className="underline" to="/products">
          Shop all
        </Link>
      </main>
    );
  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-8 py-6 text-[#19302c]">
      <nav className="flex flex-wrap gap-2 text-sm text-stone-500 mb-6">
        <Link to="/">Home</Link> / <Link to="/products">Shop</Link> /{" "}
        <Link to={"/products?category=" + encodeURIComponent(product.category)}>
          {product.category}
        </Link>
      </nav>
      <Details p={product} reviews={reviews} />
      {error && <p role="alert">{error}</p>}
      <Reviews id={id} list={reviews} refresh={() => reload((v) => v + 1)} />
    </main>
  );
}
function Details({ p, reviews }) {
  const { items, add } = useCart(),
    { toggle, has } = useWishlist(),
    navigate = useNavigate();
  const [photo, show] = useState(0),
    [color, choose] = useState(
      (p.variants.find((v) => v.stock) || p.variants[0]).color,
    ),
    [size, select] = useState(null),
    [qty, setQty] = useState(1),
    [quick, view] = useState(null),
    [message, notify] = useState("");
  const colors = [...new Set(p.variants.map((v) => v.color))],
    options = p.variants.filter((v) => v.color === color);
  const variant =
    options.length === 1 ? options[0] : options.find((v) => v.size === size);
  const line = variant && toCartItem(p, variant);
  const existing = items
    .filter(
      (i) => i.productId === p.id && (!variant?.sku || i.key === line?.key),
    )
    .reduce((n, i) => n + i.qty, 0);
  const remaining = Math.max(0, Math.min(1000, variant?.stock || 0) - existing);
  const { price, pct } = priceInfo(p);
  const score = (x) =>
    Number(x.category === p.category) * 4 +
    Number(x.gender === p.gender) * 2 +
    Number(x.brand === p.brand);
  const related = PRODUCTS.filter((x) => x.id !== p.id && totalStock(x) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
  function buy(now) {
    if (!line || qty > remaining) return;
    add({ ...line, qty });
    setQty(1);
    notify("Added to cart");
    if (now) navigate("/checkout");
  }
  return (
    <>
      <div className="grid lg:grid-cols-2 gap-8 lg:gap-14">
        <div className="min-w-0">
          <div className="aspect-[4/5] max-h-[74vh] bg-stone-100 rounded-2xl overflow-hidden relative">
            <img
              alt={p.name}
              src={p.images[photo]}
              className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith("logo.gif"))
                  e.currentTarget.src = "/logo.gif";
              }}
            />
            {pct > 0 && (
              <span className="absolute top-4 left-4 rounded-full bg-rose-700 text-white px-4 py-1 text-sm">
                {pct}% off
              </span>
            )}
          </div>
          {p.images.length > 1 && (
            <div className="flex gap-3 overflow-auto p-1 mt-3">
              {p.images.map((src, i) => (
                <button data-press
                  key={i}
                  aria-label={"Photo " + (i + 1)}
                  aria-pressed={photo === i}
                  onClick={() => show(i)}
                  className="rounded-lg overflow-hidden shrink-0 aria-pressed:ring-2 ring-teal-800 ring-offset-2"
                >
                  <img src={src} alt="" className="w-16 h-20 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0 lg:pt-6">
          <p className="uppercase text-xs tracking-[.18em] text-teal-700">
            {p.brand || "Maryam Undergarments"} · {p.gender}
          </p>
          <h1 className="text-3xl sm:text-4xl tracking-tight font-semibold my-3 break-words">
            {p.name}
          </h1>
          <a
            href="#reviews"
            className="inline-flex items-center gap-2 text-sm underline underline-offset-4"
          >
            <Star size={16} className="text-amber-600" />
            {reviews.length
              ? (
                  reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
                ).toFixed(1) + " / 5 · "
              : ""}
            {reviews.length} reviews
          </a>
          <div className="flex gap-3 items-center my-5">
            <strong className="text-2xl">{money(price)}</strong>
            {pct > 0 && (
              <del className="text-gray-500">{money(p.regularPrice)}</del>
            )}
          </div>
          <p className="whitespace-pre-wrap break-words text-stone-600 leading-7">
            {p.description ||
              [
                p.fabric,
                p.category,
                "for",
                p.gender.toLowerCase(),
                "by",
                p.brand || "Maryam Undergarments",
              ]
                .filter(Boolean)
                .join(" ") + "."}
          </p>
          <div className="border-t border-stone-200 my-5 pt-5">
            <strong>Color</strong> · {color || "Standard"}
          </div>
          <div className="flex flex-wrap gap-3">
            {colors.map((c) => (
              <button data-press
                key={c}
                aria-pressed={c === color}
                onClick={() => {
                  choose(c);
                  select(null);
                  setQty(1);
                  notify("");
                }}
                className="px-3 py-2 border border-stone-200 rounded-full aria-pressed:border-teal-900 aria-pressed:bg-teal-50 flex items-center gap-2"
              >
                <span
                  className="rounded-full border border-stone-300 size-5"
                  style={{
                    backgroundColor: COLORS.find((x) => x.name === c)?.hex || c,
                  }}
                />
                {c || "Standard"}
              </button>
            ))}
          </div>
          <h2 className="font-semibold mt-6 mb-3">Size</h2>
          <div className="flex flex-wrap gap-2">
            {options.map((v) => (
              <button data-press
                key={v.size}
                disabled={!v.stock}
                aria-pressed={variant === v}
                onClick={() => {
                  select(v.size);
                  setQty(1);
                  notify("");
                }}
                className="border border-stone-300 min-w-12 rounded-lg p-3 aria-pressed:bg-teal-900 aria-pressed:text-white disabled:opacity-40 disabled:line-through"
              >
                {v.size || "One size"}
              </button>
            ))}
          </div>
          <p className="text-sm text-teal-800 my-4">
            {!variant
              ? "Select a size"
              : !variant.stock
                ? "Out of stock"
                : remaining
                  ? remaining + " available"
                  : "Maximum quantity in cart"}{" "}
            {variant?.sku && " · SKU " + variant.sku}
          </p>
          <div className="flex gap-3 items-center">
            <div className="border border-stone-300 rounded-lg flex items-center">
              <button data-press
                className="p-3"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty(qty - 1)}
              >
                <Minus size={16} />
              </button>
              {qty}
              <button data-press
                className="p-3"
                aria-label="Increase quantity"
                disabled={qty >= remaining}
                onClick={() => setQty(qty + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
            <button data-press
              aria-pressed={has(p.id)}
              onClick={() => toggle(p)}
              className="flex gap-2 items-center text-sm"
            >
              <Heart size={20} fill={has(p.id) ? "currentColor" : "none"} />
              {has(p.id) ? "Saved" : "Save to wishlist"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 my-5">
            <button data-press
              disabled={qty > remaining}
              onClick={() => buy(false)}
              className="flex justify-center items-center gap-2 py-4 rounded-xl bg-teal-900 text-white disabled:opacity-50"
            >
              <ShoppingBag size={17} />
              Add to cart
            </button>
            <button data-press
              disabled={qty > remaining}
              onClick={() => buy(true)}
              className="border rounded-xl border-teal-900 font-semibold disabled:opacity-50"
            >
              Buy now
            </button>
          </div>
          {message && (
            <p role="status" className="flex items-center gap-2 mb-4">
              <Check size={16} />
              {message}{" "}
              <Link to="/cart" className="underline">
                View cart
              </Link>
            </p>
          )}
          <p className="text-sm flex gap-2 items-center">
            <Truck size={18} />
            Cash on delivery across Pakistan
          </p>
          <details className="border-y border-stone-200 py-4 mt-4">
            <summary className="cursor-pointer font-semibold">
              Product details
            </summary>
            <p className="mt-2">
              {p.category} · {p.gender}
            </p>
            {p.fabric && <p>Fabric: {p.fabric}</p>}
            <p>
              Sizes:{" "}
              {[...new Set(p.variants.map((v) => v.size || "One size"))].join(
                ", ",
              )}
            </p>
          </details>
        </div>
      </div>
      {!!related.length && (
        <section className="mt-14">
          <h2 className="font-semibold text-2xl mb-6">You may also like</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((x, i) => (
              <ProductCard
                key={x.id}
                product={x}
                index={i}
                wished={has(x.id)}
                onWish={toggle}
                onQuickView={view}
              />
            ))}
          </div>
        </section>
      )}
      {quick && (
        <QuickView
          product={quick}
          onClose={() => view(null)}
          onAdd={(x, v) => {
            add(toCartItem(x, v));
            navigate("/cart");
          }}
        />
      )}
    </>
  );
}
