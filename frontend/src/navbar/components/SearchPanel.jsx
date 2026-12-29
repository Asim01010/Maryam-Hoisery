// Full-width search panel under the top of the page. Enter -> /products?q=...
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";
import { PRODUCTS } from "../../products/data/catalog"; // TEMP until GET /api/products/suggestions
import { formatPKR } from "../../products/utils/formatPKR";

const POPULAR = ["Hoodie", "Kurta", "Linen", "Black", "Denim", "Dress"];

const SearchPanel = ({ open, onClose }) => {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const f = setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(f);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    if (debounced.length < 2) return [];
    const words = debounced.toLowerCase().split(/\s+/);
    return PRODUCTS.filter((p) => {
      const hay = [
        p.name,
        p.brand,
        p.category,
        p.gender,
        p.fabric,
        ...p.variants.map((v) => v.color),
      ]
        .join(" ")
        .toLowerCase();
      return words.every((w) => hay.includes(w));
    }).slice(0, 5);
  }, [debounced]);

  const go = (term) => {
    const t = term.trim();
    if (!t) return;
    setQ("");
    onClose();
    navigate(`/products?q=${encodeURIComponent(t)}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]">
          <Motion.div
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <Motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute top-0 inset-x-0 bg-white shadow-2xl"
          >
            <div className="max-w-3xl mx-auto px-4 py-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  go(q);
                }}
                className="relative"
              >
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search products, colors, fabrics…"
                  aria-label="Search products"
                  className="w-full pl-12 pr-24 py-4 text-lg border border-gray-300 outline-none focus:border-[#48CAB2] focus:ring-1 focus:ring-[#48CAB2]"
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-500 hover:text-black"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>

              {debounced.length < 2 ? (
                <div className="mt-5">
                  <p className="text-xs text-gray-500 mb-2">Popular searches</p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR.map((s) => (
                      <button
                        key={s}
                        onClick={() => go(s)}
                        className="px-4 py-1.5 text-sm border border-gray-300 hover:border-[#48CAB2] hover:text-[#48CAB2] transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : results.length ? (
                <ul className="mt-4 divide-y divide-gray-100">
                  {results.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => {
                          onClose();
                          navigate("/products/" + p.id);
                        }}
                        className="w-full flex items-center gap-4 py-3 text-left hover:bg-gray-50 px-2"
                      >
                        <img
                          src={p.images[0]}
                          alt=""
                          className="w-12 h-14 object-cover bg-gray-100"
                        />
                        <span className="flex-1">
                          <span className="block font-medium">{p.name}</span>
                          <span className="text-xs text-gray-500">
                            {p.gender} · {p.category}
                          </span>
                        </span>
                        <span className="font-semibold">
                          {formatPKR(p.salePrice ?? p.regularPrice)}
                        </span>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      onClick={() => go(debounced)}
                      className="w-full py-3 text-sm font-medium text-[#48CAB2] hover:underline"
                    >
                      See all results for “{debounced}”
                    </button>
                  </li>
                </ul>
              ) : (
                <p className="mt-5 text-sm text-gray-500">
                  No matches for “{debounced}”. Press Enter to search all
                  products anyway.
                </p>
              )}
            </div>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default SearchPanel;
