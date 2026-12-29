import { loadCatalog } from "./products/data/catalog";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import CartProvider from "./Cart/CartProvider";
import WishlistProvider from "./Wishlist/WishlistProvider";
import "./index.css";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<p className="p-12 text-center">Loading Maryam Hosiery...</p>);
loadCatalog()
  .then(() =>
    root.render(
      <BrowserRouter>
        <CartProvider>
          <WishlistProvider>
            <App />
          </WishlistProvider>
        </CartProvider>
      </BrowserRouter>,
    ),
  )
  .catch(() =>
    root.render(
      <main className="text-center py-24">
        <h1 className="text-2xl">Store temporarily unavailable</h1>
        <button className="underline p-4" onClick={() => location.reload()}>
          Try again
        </button>
      </main>,
    ),
  );
