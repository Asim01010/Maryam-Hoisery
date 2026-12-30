import { PRODUCTS } from "../products/data/catalog";
import { toCartItem } from "./cartHelpers";
// Cart state shared by the navbar badge, All Products page and Cart page. Persisted in localStorage.
import { useState } from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

const KEY = "maryam_cart_v1";

const load = () => {
  try {
    const raw =
      typeof window !== "undefined" && window.localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list.reduce((items, i) => {
      const p = PRODUCTS.find(
        (x) =>
          x.id === i?.productId ||
          (typeof i?.productId === "number" &&
            x.name === i.name &&
            x.category === i.category),
      );
      const v = p?.variants.find(
        (x) => x.size === i.size && x.color === i.color,
      );
      if (!v?.stock || !Number.isSafeInteger(i.qty) || i.qty < 1) return items;
      return reducer(
        { items },
        { type: "ADD", item: { ...toCartItem(p, v), qty: i.qty } },
      ).items;
    }, []);
  } catch {
    return [];
  }
};

const changeCart = (state = { items: [], lastRemoved: null }, a) => {
  switch (a.type) {
    case "ADD": {
      if (
        !a.item?.maxStock ||
        !Number.isSafeInteger(a.item.qty) ||
        a.item.qty < 1
      )
        return state;
      const found = state.items.find((i) => i.key === a.item.key);
      const items = found
        ? state.items.map((i) =>
            i.key === a.item.key
              ? {
                  ...a.item,
                  qty: Math.min(i.qty + a.item.qty, a.item.maxStock),
                }
              : i,
          )
        : [
            ...state.items,
            { ...a.item, qty: Math.min(a.item.qty, a.item.maxStock) },
          ];
      return {
        items,
        lastRemoved:
          state.lastRemoved?.item.key === a.item.key ? null : state.lastRemoved,
      };
    }
    case "QTY":
      if (!Number.isSafeInteger(a.qty)) return state;
      return {
        ...state,
        items: state.items.map((i) =>
          i.key === a.key
            ? { ...i, qty: Math.max(1, Math.min(a.qty, i.maxStock)) }
            : i,
        ),
      };
    case "REMOVE": {
      const index = state.items.findIndex((i) => i.key === a.key);
      if (index < 0) return state;
      return {
        items: state.items.filter((i) => i.key !== a.key),
        lastRemoved: { item: state.items[index], index },
      };
    }
    case "UNDO": {
      if (!state.lastRemoved) return state;
      const items = [...state.items];
      items.splice(
        Math.min(state.lastRemoved.index, items.length),
        0,
        state.lastRemoved.item,
      );
      return { items, lastRemoved: null };
    }
    case "DISMISS_UNDO":
      return { ...state, lastRemoved: null };
    case "CLEAR":
      return { items: [], lastRemoved: null };
    default:
      return state;
  }
};

// Products without SKU variants share a single inventory pool across sizes.
function reducer(state, action) {
  const next = changeCart(state, action);
  if (!next.items.some((i) => i.sharedStock)) return next;
  const totals = new Map();
  for (const i of next.items)
    if (i.sharedStock)
      totals.set(i.productId, (totals.get(i.productId) || 0) + i.qty);
  if (
    next.items.some((i) => i.sharedStock && totals.get(i.productId) > i.stock)
  )
    return state;
  return {
    ...next,
    items: next.items.map((i) =>
      i.sharedStock
        ? {
            ...i,
            maxStock: Math.min(1000, i.stock - totals.get(i.productId) + i.qty),
          }
        : i,
    ),
  };
}
function makeStore(persist) {
  const store = configureStore({
    reducer: { cart: reducer },
    preloadedState: { cart: { items: load(), lastRemoved: null } },
    devTools: process.env.NODE_ENV === "development",
  });
  store.subscribe(() => {
    if (!persist) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(store.getState().cart.items));
    } catch {
      /* Optional storage */
    }
  });
  return store;
}
export default function CartProvider({ children, persist = true }) {
  const [store] = useState(() => makeStore(persist));
  return <Provider store={store}>{children}</Provider>;
}
