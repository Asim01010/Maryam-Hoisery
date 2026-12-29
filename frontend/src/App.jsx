import ProductPage from "./products/ProductPage";
import Account from "./Account";
import { lazy, Suspense } from "react";
const Admin = lazy(() => import("./Admin"));
import "./commerce.css";
import { useEffect } from "react";
import Review from "./Cart/Review";
import { Link } from "react-router-dom";
import { Routes, Route, useLocation } from "react-router-dom";

import Home from "./Home/Home";
import Login from "./Auth/Login";
import Register from "./Auth/Register";
import Navbar from "./navbar/Navbar"; // ✅ lowercase folder, exact file name
import Footer from "./navbar/Footer";
import AllProductsPage from "./products/AllProductsPage";
import CartPage from "./Cart/CartPage";

// Re-mount the products page whenever its ?query changes, so navbar links re-apply their filters
const ProductsRoute = () => {
  const { search } = useLocation();
  return <AllProductsPage key={search} />;
};

function App() {
  const { pathname } = useLocation();
  const { key } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [key]);
  if (pathname === "/admin" || pathname === "/admin/")
    return (
      <Suspense fallback={<p className="p-10">Loading dashboard...</p>}>
        <Admin />
      </Suspense>
    );
  return (
    <>
      {/* Navbar appears on all pages */}
      <Navbar />

      {/* Routes define page content */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/products/:id" element={<ProductPage key={pathname} />} />
        <Route path="/products" element={<ProductsRoute />} />
        <Route path="/account" element={<Account />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<Review />} />
        <Route
          path="*"
          element={
            <main className="p-16 text-center">
              <h1 className="text-2xl mb-5">Page unavailable</h1>
              <Link className="underline" to="/products">
                Continue shopping
              </Link>
            </main>
          }
        />
      </Routes>
      <Footer />
    </>
  );
}

export default App;
