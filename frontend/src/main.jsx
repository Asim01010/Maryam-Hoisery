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
function renderStore(available) {
  root.render(
    <BrowserRouter>
      <CartProvider>
        <WishlistProvider persist={available}>
          <App catalogAvailable={available} />
        </WishlistProvider>
      </CartProvider>
    </BrowserRouter>,
  );
}
loadCatalog().then(() => renderStore(true), () => renderStore(false));
