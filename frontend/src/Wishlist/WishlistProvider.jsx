import { PRODUCTS } from "../products/data/catalog";
// Wishlist shared by product cards, the navbar badge and the wishlist drawer. Persisted in localStorage.
// Later: sync with a MERN wishlist API for logged-in users.
import { useState, useEffect, useMemo, useCallback } from "react";
import { WishlistContext } from "./wishlistContext";

const KEY = "maryam_wishlist_v1";

const load = () => {
  try {
    const raw =
      typeof window !== "undefined" && window.localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list
          .map((i) =>
            PRODUCTS.find(
              (p) =>
                p.id === i?.id ||
                (typeof i?.id === "number" &&
                  p.name === i.name &&
                  p.category === i.category),
            ),
          )
          .filter(Boolean)
          .map(snapshot)
      : [];
  } catch {
    return [];
  }
};

// Snapshot only what the drawer needs; live price/stock must come from the server later.
const snapshot = (p) => ({
  id: p.id,
  name: p.name,
  image: p.images[0],
  gender: p.gender,
  category: p.category,
  price: p.salePrice ?? p.regularPrice,
  regularPrice: p.regularPrice,
});

const WishlistProvider = ({ children, persist = true }) => {
  const [items, setItems] = useState(load);

  useEffect(() => {
    if (!persist) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items, persist]);

  const toggle = useCallback(
    (p) =>
      setItems((list) =>
        list.some((i) => i.id === p.id)
          ? list.filter((i) => i.id !== p.id)
          : [snapshot(p), ...list],
      ),
    [],
  );
  const remove = useCallback(
    (id) => setItems((list) => list.filter((i) => i.id !== id)),
    [],
  );
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      has: (id) => items.some((i) => i.id === id),
      toggle,
      remove,
      clear,
    }),
    [items, toggle, remove, clear],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export default WishlistProvider;
