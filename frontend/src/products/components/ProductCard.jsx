import { Link } from "@/navigation";
import { useCardMotion } from "@/StoreMotion";
import { Heart, Eye, ShoppingBag } from "lucide-react";
import { Stars } from "./FilterControls";
import { COLORS, RULES } from "../data/filterOptions";
import { formatPKR } from "../utils/formatPKR";
import { priceInfo, totalStock } from "../utils/productHelpers";

export default function ProductCard({ product: p, index = 0, wished, onWish, onQuickView }) {
  const card = useCardMotion(index);
  const { price, pct } = priceInfo(p);
  const stock = totalStock(p);
  const available = p.variants.filter(v => v.stock > 0);
  const colors = [...new Set(available.map(v => v.color).filter(Boolean))];
  const sizes = [...new Set(available.map(v => v.size).filter(Boolean))];
  const url = "/products/" + p.id;

  return (
    <article ref={card} className="product-card">
      <div className="product-frame">
        <div className={stock ? "product-photo" : "product-photo grayscale opacity-70"}>
          <img src={p.images[0]} alt={p.name} loading="lazy" decoding="async"
            onError={e => {
              if (e.currentTarget.getAttribute("src") !== "/logo.gif") e.currentTarget.src = "/logo.gif";
            }} />
          {p.images[1] && p.images[1] !== p.images[0] && (
            <img className="product-alt" src={p.images[1]} alt="" loading="lazy"
              decoding="async" onError={e => { e.currentTarget.hidden = true; }} />
          )}
        </div>
        <div className="absolute left-2 top-2 sm:left-3 sm:top-3 flex flex-col items-start gap-1">
          {!stock ? <span className="product-flag bg-slate-700">Sold out</span> :
            pct > 0 ? <span className="product-flag bg-rose-700">{pct}% off</span> :
            p.addedDaysAgo <= RULES.newDays && <span className="product-flag bg-teal-900">New</span>}
        </div>
        <Link to={url} aria-label={"View " + p.name} className="absolute inset-0 rounded-[inherit]" />
        <div className="absolute right-2 top-2 sm:right-3 sm:top-3 flex flex-col gap-2">
          <button type="button" className="product-icon" onClick={() => onWish(p)}
            aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wished}>
            <Heart size={18} fill={wished ? "currentColor" : "none"} />
          </button>
          <button type="button" className="product-icon" aria-label={"Quick view " + p.name}
            aria-haspopup="dialog" onClick={() => onQuickView(p)}>
            <Eye size={18} />
          </button>
        </div>
        {stock > 0 && <button type="button" className="product-choose" aria-haspopup="dialog"
          onClick={() => onQuickView(p)}>
          <ShoppingBag size={16} /> Choose options
        </button>}
      </div>
      <div className="pt-3 px-0.5">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <p className="text-[10px] sm:text-xs font-medium tracking-wider uppercase text-slate-500 truncate">
            {p.gender} &middot; {p.category}
          </p>
          {p.reviews > 0 && <div className="flex items-center gap-1 text-xs text-slate-500">
            <Stars value={p.rating} className="w-3 h-3" /> ({p.reviews})
          </div>}
        </div>
        <h3 className="mt-1 font-semibold leading-snug line-clamp-2">
          <Link to={url} className="hover:underline underline-offset-4">{p.name}</Link>
        </h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold text-teal-900">{formatPKR(price)}</span>
          {pct > 0 && <del className="text-xs text-slate-500">{formatPKR(p.regularPrice)}</del>}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 items-center">
            {colors.slice(0, 4).map(c => (
              <span key={c} title={c} role="img" aria-label={c}
                className="w-4 h-4 rounded-full border border-black/15"
                style={{ backgroundColor: COLORS.find(x => x.name === c)?.hex || c }} />
            ))}
            {colors.length > 4 && <span className="text-xs">+{colors.length - 4}</span>}
          </div>
          <p className="text-xs text-slate-500 truncate">{sizes.join(" / ")}</p>
        </div>
        {stock > 0 && stock <= RULES.lowStock && (
          <p className="mt-1.5 text-xs font-medium text-orange-700">Only {stock} left</p>
        )}
      </div>
    </article>
  );
}
