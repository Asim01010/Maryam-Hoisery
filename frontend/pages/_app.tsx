import { StoreMotion } from "@/StoreMotion";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useEffect, useState } from "react";
import CartProvider from "@/Cart/CartProvider";
import WishlistProvider from "@/Wishlist/WishlistProvider";
import Navbar from "@/navbar/Navbar";
import Footer from "@/navbar/Footer";
import { loadCatalog } from "@/products/data/catalog";
import "@/index.css";
import "@/store.css";
import "@/commerce.css";
import "@/navbar/components/navigation.css";

const titles: Record<string, string> = {
  "/": "Shop clothing and everyday essentials",
  "/products": "All products", "/products/[id]": "Product details",
  "/account": "My orders", "/login": "Sign in", "/register": "Create account",
  "/checkout": "Checkout", "/cart": "Shopping cart", "/admin": "Store dashboard",
};

export default function Store({ Component, pageProps, router }: AppProps) {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    loadCatalog().then(() => active && setAvailable(true), () => active && setAvailable(false));
    return () => { active = false; };
  }, []);
  const admin = router.pathname === "/admin";
  const title = pageProps.product?.name || titles[router.pathname] || "Page unavailable";
  return <>
    <Head>
      <title>{title + " | Maryam Undergarments"}</title>
      <meta name="description" content={pageProps.product?.description || "Browse Maryam Undergarments clothing for men, women and kids. Shop in PKR with cash on delivery."} />
      {!["/", "/products", "/products/[id]"].includes(router.pathname) && <meta name="robots" content="noindex" />}
      <link rel="icon" href="/logo2.gif" />
      <link href="https://fonts.googleapis.com/css2?family=Bungee&family=Dancing+Script:wght@400..700&family=Fjalla+One&display=swap" rel="stylesheet" />
    </Head>
    {available === null ? <main className="p-10 text-center">
      <a href="/">Maryam Undergarments</a>
      <h1 className="text-2xl font-bold">{title}</h1>
      {pageProps.product && <p>{pageProps.product.description} ? Rs. {pageProps.product.price}</p>}
      <a href="/products">Browse products</a>
    </main> : <CartProvider persist={available}>
      <WishlistProvider persist={available}>
        {!admin && <><StoreMotion /><Navbar /></>}
        {!available && <div role="alert" className="text-center bg-amber-50 p-3">
          Catalog temporarily unavailable. <button className="underline" onClick={() => location.reload()}>Retry</button>
        </div>}
        <Component key={router.asPath} {...pageProps} />
        {!admin && <Footer />}
      </WishlistProvider>
    </CartProvider>}
  </>;
}
