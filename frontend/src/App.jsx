const ProductPage = lazy(() => import("./products/ProductPage"));
const Account = lazy(() => import("./Account"));
import { lazy, Suspense } from "react";
const Admin = lazy(() => import("./Admin"));
import "./commerce.css";
import { useEffect } from "react";
const Review = lazy(() => import("./Cart/Review"));
import { Link } from "react-router-dom";
import { Routes, Route, useLocation } from "react-router-dom";

import Home from "./Home/Home";
const Login = lazy(() => import("./Auth/Login"));
const Register = lazy(() => import("./Auth/Register"));
import Navbar from "./navbar/Navbar"; // ✅ lowercase folder, exact file name
import Footer from "./navbar/Footer";
const AllProductsPage = lazy(() => import("./products/AllProductsPage"));
const CartPage = lazy(() => import("./Cart/CartPage"));

// Re-mount the products page whenever its ?query changes, so navbar links re-apply their filters
const ProductsRoute = () => {
  const { search } = useLocation();
  return <AllProductsPage key={search} />;
};

function App({ catalogAvailable }) {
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
      {!catalogAvailable && (
        <div role="alert" className="bg-amber-50 text-amber-950 text-sm text-center p-3">
          Catalog temporarily unavailable. Ordering is paused.{" "}
          <button className="underline font-semibold" onClick={() => location.reload()}>Retry</button>
        </div>
      )}

      {/* Routes define page content */}
      <Suspense fallback={<p role="status" className="p-10">Loading...</p>}>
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
      </Suspense>
      <Footer />
    </>
  );
}

export default App;
