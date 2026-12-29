import { PRODUCTS } from "../../products/data/catalog";
import { ChevronDown, PackageCheck, LayoutDashboard } from "lucide-react";
import "./navigation.css";
import Brand from "../../Brand";
import { api, useUser, logout } from "../../shop";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  Search,
  UserRound,
  Heart,
  ShoppingBag,
  Layers,
  ChevronRight,
} from "lucide-react";
import { shopLinks } from "../links";
import { useCart } from "../../Cart/useCart";
import { useWishlist } from "../../Wishlist/useWishlist";
import DrawerShell from "./DrawerShell";
import SearchPanel from "./SearchPanel";
import CartDrawer from "./CartDrawer";
import AccountDrawer from "./AccountDrawer";
import CollectionsDrawer from "./CollectionsDrawer";
import WishlistDrawer from "./WishlistDrawer";

export default function Nav() {
  const categories = [...new Set(PRODUCTS.map((p) => p.category))].sort();
  const [drawer, open] = useState(null);
  const { pathname, search } = useLocation();
  const user = useUser();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!user) return;
    let active = true;
    const check = () =>
      api("/notifications?limit=100")
        .then((r) => {
          if (active) setUnread(r.data.filter((n) => !n.readAt).length);
        })
        .catch(() => {});
    check();
    const t = setInterval(check, 30000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [user, drawer]);
  const cart = useCart(),
    wishlist = useWishlist();
  const close = () => open(null);
  const action = (name, icon, count) => (
    <button
      type="button"
      aria-label={name}
      aria-expanded={drawer === name}
      onClick={() => open(name)}
      className="mh-action relative"
    >
      {icon}
      <span className="hidden lg:block">
        {name === "Account" && user ? user.name.split(" ")[0] : name}
      </span>
      {count > 0 && (
        <span className="absolute top-0 right-0 min-w-4 px-1 rounded-full bg-teal-700 text-white text-[10px] leading-4">
          {count}
        </span>
      )}
    </button>
  );
  const links = shopLinks.map(([name, to]) => (
    <Link
      key={to}
      to={to}
      onClick={close}
      aria-current={pathname + search === to ? "page" : undefined}
      className={
        "flex justify-between py-3 hover:text-teal-700 aria-[current=page]:underline underline-offset-8 " +
        (name === "Sale" ? "text-rose-700" : "")
      }
    >
      {name}
      <ChevronRight className="lg:hidden" size={18} />
    </Link>
  ));
  return (
    <>
      <header className="mh-header">
        <div className="mh-top">
          <div className="lg:hidden">{action("Menu", <Menu size={21} />)}</div>
          <Brand />
          <button
            className="mh-search"
            aria-label="Search"
            onClick={() => open("Search")}
          >
            <Search size={19} />
            <span>Search styles, fabrics and collections</span>
          </button>
          <div className="mh-tools">
            <div className="hidden lg:block">
              {action("Account", <UserRound size={20} />, unread)}
            </div>
            <div className="lg:hidden">
              {action("Search", <Search size={19} />)}
            </div>
            {action("Wishlist", <Heart size={20} />, wishlist.count)}
            {action("Cart", <ShoppingBag size={19} />, cart.count)}
          </div>
        </div>
        <nav className="mh-strip" aria-label="Shop">
          <div className="mh-links">
            <button
              className="mh-more"
              aria-expanded={drawer === "Categories"}
              onClick={() => open("Categories")}
            >
              Categories <ChevronDown size={14} />
            </button>
            {links}
            <button onClick={() => open("Collections")}>Collections</button>
          </div>
          <div className="mh-shortcuts">
            <Link to="/account">
              <PackageCheck size={16} />
              My orders
            </Link>
            {user?.role === "admin" && (
              <Link to="/admin">
                <LayoutDashboard size={16} />
                Admin
              </Link>
            )}
          </div>
        </nav>
      </header>
      <DrawerShell
        open={drawer === "Categories"}
        title="Shop by category"
        onClose={close}
      >
        <div className="p-5">
          {categories.map((c) => (
            <Link
              key={c}
              className="flex justify-between py-4 border-b border-stone-100 hover:text-teal-700"
              to={"/products?category=" + encodeURIComponent(c)}
              onClick={close}
            >
              {c}
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
      </DrawerShell>
      <DrawerShell open={drawer === "Menu"} title="Menu" onClose={close}>
        <nav className="px-6 py-4 divide-y divide-neutral-100 font-medium">
          <button
            className="block py-4 w-full text-left text-teal-800"
            onClick={() => open("Account")}
          >
            {user ? user.name : "Sign in or register"}{" "}
            {unread > 0 && "(" + unread + ")"}
          </button>
          <Link to="/account" className="block py-3">
            My orders & notifications
          </Link>
          {user?.role === "admin" && (
            <Link className="block py-3" to="/admin">
              Admin dashboard
            </Link>
          )}
          <button
            className="block py-3 w-full text-left"
            onClick={() => open("Categories")}
          >
            Shop by category
          </button>
          <Link className="block py-3" to="/" onClick={close}>
            Home
          </Link>
          {links}
          <button
            className="w-full text-left py-3"
            onClick={() => open("Collections")}
          >
            Collections
          </button>
          <Link className="block py-3" to="/cart" onClick={close}>
            Shopping cart ({cart.count})
          </Link>
        </nav>
      </DrawerShell>
      <SearchPanel open={drawer === "Search"} onClose={close} />
      <CollectionsDrawer open={drawer === "Collections"} onClose={close} />
      <AccountDrawer
        user={user}
        onLogout={logout}
        open={drawer === "Account"}
        onClose={close}
        onOpenCart={() => open("Cart")}
        onOpenWishlist={() => open("Wishlist")}
      />
      <WishlistDrawer open={drawer === "Wishlist"} onClose={close} />
      <CartDrawer open={drawer === "Cart"} onClose={close} />
    </>
  );
}
