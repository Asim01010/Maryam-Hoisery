// CartPage.jsx - visual cart. Items come from CartProvider (localStorage for now, MERN cart API later).
import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ShoppingBag, Undo2, Check } from "lucide-react";
import { useCart } from "./useCart";
import { useWishlist } from "../Wishlist/useWishlist";
import CartItem from "./components/CartItem";
import OrderSummary from "./components/OrderSummary";
import ProductCard from "../products/components/ProductCard";
import QuickView from "../products/components/QuickView";
import { PRODUCTS } from "../products/data/catalog";
import { totalStock } from "../products/utils/productHelpers";
import { formatPKR } from "../products/utils/formatPKR";
import { computeTotals, toCartItem } from "./cartHelpers";

const CartPage = () => {
  const {
    items,
    count,
    lastRemoved,
    setQty,
    remove,
    undoRemove,
    dismissUndo,
    clear,
    add,
  } = useCart();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);
  const [quick, setQuick] = useState(null);
  const { has: isWished, toggle: onWish } = useWishlist();
  const [toast, setToast] = useState("");

  const totals = useMemo(() => computeTotals(items), [items]);

  useEffect(() => {
    if (!lastRemoved) return;
    const t = setTimeout(dismissUndo, 6000);
    return () => clearTimeout(t);
  }, [lastRemoved, dismissUndo]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const suggestions = useMemo(() => {
    const inCart = new Set(items.map((i) => i.productId));
    return PRODUCTS.filter((p) => !inCart.has(p.id) && totalStock(p) > 0)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);
  }, [items]);

  const onAdd = (p, variant) => {
    const v = variant || p.variants.find((x) => x.stock > 0);
    add(toCartItem(p, v));
    setToast(`Added “${p.name}” (${v.size} / ${v.color})`);
  };
  const checkout = () => navigate("/checkout");

  return (
    <div className="w-full bg-white">
      <div className="bg-gradient-to-r from-teal-50 via-stone-50 to-amber-50 border-b border-teal-100">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-sm text-gray-500 mb-3"
          >
            <Link to="/" className="hover:text-[#48CAB2]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-gray-900">Shopping Cart</span>
          </nav>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900">
            Shopping Cart
            {count > 0 && (
              <span className="ml-3 text-lg md:text-xl font-normal text-gray-500">
                ({count} {count === 1 ? "item" : "items"})
              </span>
            )}
          </h1>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12">
        {items.length === 0 ? (
          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-16 text-center"
          >
            <div className="w-24 h-24 mx-auto rounded-full bg-gray-100 flex items-center justify-center">
              <ShoppingBag className="w-10 h-10 text-gray-400" />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-gray-900">
              Your cart is empty
            </h2>
            <p className="mt-2 text-gray-600">
              Looks like you haven't added anything yet.
            </p>
            <Link
              to="/products"
              className="inline-block mt-6 px-8 py-3.5 bg-[#48CAB2] hover:bg-[#3da890] text-white font-semibold transition-colors"
            >
              Start Shopping
            </Link>
          </Motion.div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_400px] gap-10 xl:gap-14 items-start">
            <section aria-label="Cart items">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Items</h2>
                {confirmClear ? (
                  <span className="text-sm flex items-center gap-3">
                    Remove everything?
                    <button
                      onClick={() => {
                        clear();
                        setConfirmClear(false);
                      }}
                      className="font-medium text-red-500 hover:underline"
                    >
                      Yes, clear
                    </button>
                    <button
                      onClick={() => setConfirmClear(false)}
                      className="text-gray-600 hover:underline"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmClear(true)}
                    className="text-sm text-gray-500 hover:text-red-500"
                  >
                    Clear cart
                  </button>
                )}
              </div>
              <ul>
                <AnimatePresence initial={false}>
                  {items.map((i) => (
                    <CartItem
                      key={i.key}
                      item={i}
                      onQty={setQty}
                      onRemove={(key) => {
                        setToast("");
                        remove(key);
                      }}
                    />
                  ))}
                </AnimatePresence>
              </ul>
              <Link
                to="/products"
                className="inline-flex items-center gap-2 mt-6 text-sm font-medium hover:text-[#48CAB2]"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
                Continue shopping
              </Link>
            </section>

            <aside className="lg:sticky lg:top-24" aria-label="Order summary">
              <OrderSummary totals={totals} onCheckout={checkout} />
            </aside>
          </div>
        )}

        {suggestions.length > 0 && (
          <section className="mt-16 lg:mt-20" aria-label="You may also like">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {suggestions.map((p, i) => (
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
          </section>
        )}
      </div>

      {/* Mobile sticky checkout bar */}
      {items.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-4 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
          <div>
            <p className="text-xs text-gray-500">Total</p>
            <p className="text-lg font-bold">{formatPKR(totals.total)}</p>
          </div>
          <button
            onClick={checkout}
            className="flex-1 max-w-[220px] py-3 bg-[#48CAB2] text-white font-semibold"
          >
            Checkout
          </button>
        </div>
      )}

      <AnimatePresence>
        {quick && (
          <QuickView
            product={quick}
            onClose={() => setQuick(null)}
            onAdd={onAdd}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(lastRemoved || toast) && (
          <Motion.div
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 bg-black text-white text-sm shadow-2xl flex items-center gap-3 max-w-[92vw]"
          >
            {toast ? (
              <>
                <Check className="w-4 h-4 text-[#48CAB2] shrink-0" />
                {toast}
              </>
            ) : (
              <>
                <span className="truncate">
                  Removed “{lastRemoved.item.name}”
                </span>
                <button
                  onClick={undoRemove}
                  className="flex items-center gap-1 font-semibold text-[#48CAB2] hover:underline shrink-0"
                >
                  <Undo2 className="w-4 h-4" />
                  Undo
                </button>
              </>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CartPage;
