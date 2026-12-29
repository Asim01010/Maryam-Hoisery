// AllProductsPage.jsx - visual frontend with sample data. Filtering runs client-side for now;
// it will move to GET /api/products (MongoDB) once the design is approved.
import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
} from "lucide-react";
import FilterSidebar from "./components/FilterSidebar";
import ProductCard from "./components/ProductCard";
import { priceInfo, totalStock } from "./utils/productHelpers";
import QuickView from "./components/QuickView";
import { PRODUCTS } from "./data/catalog";
import {
  SORTS,
  RULES,
  CATEGORIES,
  GENDERS,
  COLLECTIONS,
} from "./data/filterOptions";
import { formatPKR } from "./utils/formatPKR";
import { useCart } from "../Cart/useCart";
import { useWishlist } from "../Wishlist/useWishlist";
import { toCartItem } from "../Cart/cartHelpers";

const PER_PAGE = 12;
const EMPTY = {
  genders: [],
  categories: [],
  subcategories: [],
  sizes: [],
  colors: [],
  price: [null, null],
  availability: [],
  stockAge: [],
  collections: [],
  discount: 0,
  brands: [],
  fabrics: [],
  rating: 0,
};
// Navbar links arrive as /products?q=...&collection=...&gender=...&category=... (values are validated)
const pick = (raw, allowed) =>
  raw ? raw.split(",").filter((v) => allowed.includes(v)) : [];
const fromUrl = (sp) => ({
  ...EMPTY,
  genders: pick(sp.get("gender"), GENDERS),
  collections: pick(sp.get("collection"), COLLECTIONS),
  categories: pick(sp.get("category"), Object.keys(CATEGORIES)),
});
const POPULAR = ["Hoodie", "Kurta", "Linen", "Black", "Denim"];

// Same rules the backend will use: OR inside a group, AND across groups.
const matches = (p, f, q) => {
  const { price, pct } = priceInfo(p);
  const stock = totalStock(p);
  if (
    f.genders.length &&
    !f.genders.some((g) =>
      g === "Unisex"
        ? p.gender === "Unisex"
        : p.gender === g || p.gender === "Unisex",
    )
  )
    return false;
  if (f.categories.length && !f.categories.includes(p.category)) return false;
  if (f.subcategories.length && !f.subcategories.includes(p.sub)) return false;
  // Size + color must be satisfied by the SAME in-stock variant ($elemMatch behaviour)
  if (f.sizes.length || f.colors.length) {
    const ok = p.variants.some(
      (v) =>
        v.stock > 0 &&
        (!f.sizes.length || f.sizes.includes(v.size)) &&
        (!f.colors.length || f.colors.includes(v.color)),
    );
    if (!ok) return false;
  }
  if (f.price[0] != null && price < f.price[0]) return false;
  if (f.price[1] != null && price > f.price[1]) return false;
  if (
    f.availability.length &&
    !f.availability.some((a) =>
      a === "In Stock"
        ? stock > 0
        : a === "Out of Stock"
          ? stock === 0
          : stock > 0 && stock <= RULES.lowStock,
    )
  )
    return false;
  if (
    f.stockAge.length &&
    !f.stockAge.some((a) =>
      a === "New Stock"
        ? p.addedDaysAgo <= RULES.newDays ||
          (p.restockedDaysAgo != null &&
            p.restockedDaysAgo <= RULES.restockDays)
        : a === "Old Stock"
          ? p.addedDaysAgo > RULES.oldDays
          : a === "Recently Added"
            ? p.addedDaysAgo <= RULES.newDays
            : p.restockedDaysAgo != null &&
              p.restockedDaysAgo <= RULES.restockDays,
    )
  )
    return false;
  if (
    f.collections.length &&
    !f.collections.some((c) =>
      c === "New Arrivals"
        ? p.addedDaysAgo <= RULES.newDays
        : c === "Best Sellers"
          ? p.sold > 0
          : pct > 0,
    )
  )
    return false;
  if (f.discount && pct < f.discount) return false;
  if (f.brands.length && !f.brands.includes(p.brand)) return false;
  if (f.fabrics.length && !f.fabrics.includes(p.fabric)) return false;
  if (f.rating && p.rating < f.rating) return false;
  if (q) {
    const hay = [
      p.name,
      p.sku,
      p.brand,
      p.category,
      p.sub,
      p.gender,
      p.fabric,
      ...p.variants.flatMap((v) => [v.color, v.size]),
    ]
      .join(" ")
      .toLowerCase();
    if (
      !q
        .toLowerCase()
        .split(/\s+/)
        .every((w) => hay.includes(w))
    )
      return false;
  }
  return true;
};

const sorters = {
  recommended: (a, b) =>
    b.rating * Math.log(b.sold + 2) - a.rating * Math.log(a.sold + 2),
  newest: (a, b) => a.addedDaysAgo - b.addedDaysAgo,
  oldest: (a, b) => b.addedDaysAgo - a.addedDaysAgo,
  "price-low": (a, b) => priceInfo(a).price - priceInfo(b).price,
  "price-high": (a, b) => priceInfo(b).price - priceInfo(a).price,
  "best-selling": (a, b) => b.sold - a.sold,
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  discount: (a, b) => priceInfo(b).pct - priceInfo(a).pct,
};

const AllProductsPage = () => {
  const { add } = useCart();
  const { has: isWished, toggle: onWish } = useWishlist();
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(() => fromUrl(params));
  const [sort, setSort] = useState(
    params.get("collection") === "Best Sellers"
      ? "best-selling"
      : "recommended",
  );
  const [query, setQuery] = useState(() => params.get("q")?.slice(0, 80) || "");
  const [search, setSearch] = useState(
    () => params.get("q")?.trim().slice(0, 80) || "",
  );
  const [searchFocus, setSearchFocus] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [quick, setQuick] = useState(() =>
    PRODUCTS.find((p) => String(p.id) === params.get("quick")),
  );
  const [toast, setToast] = useState("");

  // debounced live search
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Skeleton on every filter/sort/search change, mimicking an API round trip (derived, no setState in effect)
  const key = JSON.stringify([filters, sort, search]);
  const [settledKey, setSettledKey] = useState("");
  const [pageState, setPageState] = useState({ key: "", n: 1 });
  useEffect(() => {
    const t = setTimeout(() => setSettledKey(key), 350);
    return () => clearTimeout(t);
  }, [key]);
  const loading = settledKey !== key;
  const page = pageState.key === key ? pageState.n : 1;
  const setPage = (n) => setPageState({ key, n });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer]);

  const toggle = useCallback(
    (key, val) =>
      setFilters((f) => {
        const on = f[key].includes(val);
        const next = {
          ...f,
          [key]: on ? f[key].filter((x) => x !== val) : [...f[key], val],
        };
        if (key === "categories") {
          // drop subcategories whose parent was unchecked
          const allowed = next.categories.flatMap((c) => CATEGORIES[c] || []);
          next.subcategories = next.subcategories.filter((s) =>
            allowed.includes(s),
          );
        }
        return next;
      }),
    [],
  );
  const setField = useCallback(
    (key, val) => setFilters((f) => ({ ...f, [key]: val })),
    [],
  );

  const results = useMemo(
    () =>
      PRODUCTS.filter((p) => matches(p, filters, search)).sort(sorters[sort]),
    [filters, sort, search],
  );
  const totalPages = Math.max(1, Math.ceil(results.length / PER_PAGE));
  const visible = results.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const suggestions = useMemo(
    () =>
      query.trim().length < 2
        ? []
        : PRODUCTS.filter((p) => matches(p, EMPTY, query.trim())).slice(0, 5),
    [query],
  );

  // active chips
  const chips = [];
  [
    "genders",
    "categories",
    "subcategories",
    "colors",
    "availability",
    "stockAge",
    "collections",
    "brands",
    "fabrics",
  ].forEach((k) =>
    filters[k].forEach((v) =>
      chips.push({ key: `${k}-${v}`, label: v, remove: () => toggle(k, v) }),
    ),
  );
  filters.sizes.forEach((v) =>
    chips.push({
      key: `size-${v}`,
      label: `Size ${v}`,
      remove: () => toggle("sizes", v),
    }),
  );
  if (filters.price[0] != null || filters.price[1] != null)
    chips.push({
      key: "price",
      label: `${formatPKR(filters.price[0] ?? 0)} – ${filters.price[1] != null ? formatPKR(filters.price[1]) : "Any"}`,
      remove: () => setField("price", [null, null]),
    });
  if (filters.discount)
    chips.push({
      key: "disc",
      label: `${filters.discount}%+ off`,
      remove: () => setField("discount", 0),
    });
  if (filters.rating)
    chips.push({
      key: "rate",
      label: `${filters.rating}★ & up`,
      remove: () => setField("rating", 0),
    });
  if (search)
    chips.push({
      key: "q",
      label: `“${search}”`,
      remove: () => {
        setQuery("");
        setSearch("");
      },
    });

  const clearAll = () => {
    if (params.size) setParams({}, { replace: true });
    setFilters(EMPTY);
    setQuery("");
    setSearch("");
  };
  const onAdd = (p, variant) => {
    const v = variant || p.variants.find((x) => x.stock > 0);
    add(toCartItem(p, v));
    setToast(`Added “${p.name}” (${v.size} / ${v.color}) to cart`);
  };

  return (
    <div className="w-full bg-white">
      {/* Header */}
      <div className="bg-gray-50 border-b border-gray-200">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-sm text-gray-500 mb-3"
          >
            <Link to="/" className="hover:text-[#48CAB2]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-gray-900">All Products</span>
          </nav>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900">
                All Products
              </h1>
              <p className="mt-2 text-gray-600">
                {loading
                  ? "Updating results…"
                  : `${results.length} ${results.length === 1 ? "product" : "products"} found`}
              </p>
            </div>

            {/* Search */}
            <div className="relative w-full lg:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchFocus(true)}
                onBlur={() => setTimeout(() => setSearchFocus(false), 150)}
                placeholder="Search name, color, fabric…"
                aria-label="Search products"
                className="w-full pl-11 pr-10 py-3 border border-gray-300 bg-white outline-none focus:border-[#48CAB2] focus:ring-1 focus:ring-[#48CAB2]"
              />
              {query && (
                <button
                  onClick={() => {
                    setQuery("");
                    setSearch("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-black"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <AnimatePresence>
                {searchFocus && (
                  <Motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute z-40 top-full mt-1 w-full bg-white border border-gray-200 shadow-xl"
                  >
                    {query.trim().length < 2 ? (
                      <div className="p-4">
                        <p className="text-xs text-gray-500 mb-2">
                          Popular searches
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {POPULAR.map((s) => (
                            <button
                              key={s}
                              onMouseDown={() => setQuery(s)}
                              className="px-3 py-1 text-sm border border-gray-300 hover:border-[#48CAB2] hover:text-[#48CAB2]"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : suggestions.length ? (
                      suggestions.map((s) => (
                        <button
                          key={s.id}
                          onMouseDown={() => setQuery(s.name)}
                          className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50"
                        >
                          <img
                            src={s.images[0]}
                            alt=""
                            className="w-10 h-12 object-cover bg-gray-100"
                          />
                          <span>
                            <span className="block text-sm font-medium">
                              {s.name}
                            </span>
                            <span className="text-xs text-gray-500">
                              {s.gender} · {s.category} ·{" "}
                              {formatPKR(priceInfo(s).price)}
                            </span>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="p-4 text-sm text-gray-500">
                        No suggestions for “{query}”.
                      </p>
                    )}
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-10">
        {/* Desktop sidebar */}
        <aside
          className="hidden lg:block w-72 shrink-0 self-start sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2"
          aria-label="Filters"
        >
          <div className="flex items-center justify-between pb-4 border-b border-gray-200">
            <h2 className="text-lg font-bold">Filters</h2>
            {chips.length > 0 && (
              <button
                onClick={clearAll}
                className="text-sm text-[#48CAB2] hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <FilterSidebar
            filters={filters}
            toggle={toggle}
            setField={setField}
          />
        </aside>

        <section className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-3 pb-4">
            <button
              onClick={() => setDrawer(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-2.5 border border-black font-medium"
            >
              <SlidersHorizontal className="w-4 h-4" /> Filters
              {chips.length > 0 && (
                <span className="px-1.5 text-xs bg-[#48CAB2] text-white rounded-full">
                  {chips.length}
                </span>
              )}
            </button>
            <p className="hidden lg:block text-sm text-gray-600">
              Showing {visible.length ? (page - 1) * PER_PAGE + 1 : 0}–
              {(page - 1) * PER_PAGE + visible.length} of {results.length}
            </p>
            <label className="relative flex items-center gap-2 text-sm ml-auto">
              <span className="text-gray-500 hidden sm:inline">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
                className="appearance-none pl-4 pr-9 py-2.5 border border-gray-300 bg-white font-medium outline-none focus:border-[#48CAB2] cursor-pointer"
              >
                {SORTS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 pointer-events-none text-gray-500" />
            </label>
          </div>

          {/* Active chips */}
          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pb-5">
              <AnimatePresence>
                {chips.map((c) => (
                  <Motion.button
                    key={c.key}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    onClick={c.remove}
                    aria-label={`Remove filter ${c.label}`}
                    className="flex items-center gap-1.5 pl-3 pr-2 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    {c.label}
                    <X className="w-3.5 h-3.5" />
                  </Motion.button>
                ))}
              </AnimatePresence>
              <button
                onClick={clearAll}
                className="ml-1 px-3 py-1.5 text-sm font-medium border border-black hover:bg-black hover:text-white transition-colors"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-gray-200" />
                  <div className="h-3 w-1/3 bg-gray-200 mt-4" />
                  <div className="h-4 w-3/4 bg-gray-200 mt-2" />
                  <div className="h-4 w-1/2 bg-gray-200 mt-2" />
                </div>
              ))}
            </div>
          ) : visible.length ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {visible.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  wished={isWished(p.id)}
                  onWish={onWish}
                  onQuickView={setQuick}
                  onAdd={onAdd}
                />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center">
              <Search className="w-10 h-10 mx-auto text-gray-300" />
              <h3 className="mt-4 text-xl font-semibold">
                No products match these filters
              </h3>
              <p className="mt-1 text-gray-600">
                Remove a filter or search for something else.
              </p>
              <button
                onClick={clearAll}
                className="mt-5 px-6 py-3 bg-[#48CAB2] hover:bg-[#3da890] text-white font-semibold transition-colors"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-12 flex items-center justify-center gap-2"
            >
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                aria-label="Previous page"
                className="p-2.5 border border-gray-300 disabled:opacity-40 hover:border-black"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={`w-10 h-10 text-sm border ${n === page ? "bg-black text-white border-black" : "border-gray-300 hover:border-black"}`}
                >
                  {n}
                </button>
              ))}
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                aria-label="Next page"
                className="p-2.5 border border-gray-300 disabled:opacity-40 hover:border-black"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </section>
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {drawer && (
          <Motion.div
            className="fixed inset-0 z-[60] lg:hidden"
            initial={{ opacity: 1 }}
            exit={{ opacity: 1 }}
          >
            <Motion.div
              className="absolute inset-0 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <Motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="absolute left-0 top-0 bottom-0 w-[88%] max-w-sm bg-white flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
                <h2 className="text-lg font-bold">
                  Filters{" "}
                  {chips.length > 0 && (
                    <span className="text-sm font-normal text-gray-500">
                      ({chips.length})
                    </span>
                  )}
                </h2>
                <button
                  onClick={() => setDrawer(false)}
                  aria-label="Close filters"
                  className="p-1"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5">
                <FilterSidebar
                  filters={filters}
                  toggle={toggle}
                  setField={setField}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 p-4 border-t border-gray-200">
                <button
                  onClick={clearAll}
                  className="py-3 font-medium border border-black"
                >
                  Reset
                </button>
                <button
                  onClick={() => setDrawer(false)}
                  className="py-3 font-semibold bg-[#48CAB2] text-white"
                >
                  Show {results.length} items
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {quick && (
          <QuickView
            product={quick}
            onClose={() => {
              setQuick(null);
            }}
            onAdd={onAdd}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <Motion.div
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 bg-black text-white text-sm shadow-2xl flex items-center gap-2 max-w-[90vw]"
          >
            <Check className="w-4 h-4 text-[#48CAB2] shrink-0" />
            {toast}
            <Link
              to="/cart"
              className="ml-2 font-semibold text-[#48CAB2] hover:underline shrink-0"
            >
              View cart
            </Link>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AllProductsPage;
