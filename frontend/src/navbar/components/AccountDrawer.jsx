// Account panel. `user` is null until the MERN auth backend exists (guest view). Pass { name, email }
// plus onLogout from Nav once login works and the signed-in view below lights up.
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Package,
  Heart,
  MapPin,
  Settings,
  HelpCircle,
  LogOut,
  ShoppingBag,
  ChevronRight,
} from "lucide-react";
import DrawerShell from "./DrawerShell";
import { useCart } from "../../Cart/useCart";
import { useWishlist } from "../../Wishlist/useWishlist";

const Perk = ({ icon, children }) => {
  const Icon = icon;
  return (
    <li className="flex items-center gap-3 text-sm text-gray-700">
      <span className="w-9 h-9 rounded-full bg-[#48CAB2]/10 flex items-center justify-center">
        <Icon className="w-4 h-4 text-[#48CAB2]" />
      </span>
      {children}
    </li>
  );
};

const AccountDrawer = ({
  open,
  onClose,
  user = null,
  onLogout,
  onOpenWishlist,
  onOpenCart,
}) => {
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();

  const navigate = useNavigate();
  const rows = [
    ...(user?.role === "admin"
      ? [
          {
            icon: Settings,
            label: "Admin dashboard",
            onClick: () => navigate("/admin"),
          },
        ]
      : []),
    {
      icon: Package,
      label: "Orders & notifications",
      onClick: () => navigate("/account"),
    },
    {
      icon: Heart,
      label: "Wishlist",
      badge: wishCount,
      onClick: onOpenWishlist,
    },
    {
      icon: ShoppingBag,
      label: "My Cart",
      badge: cartCount,
      onClick: onOpenCart,
    },
  ];

  return (
    <DrawerShell
      open={open}
      onClose={onClose}
      title={user ? "My Account" : "Welcome"}
      footer={
        user && (
          <button
            onClick={onLogout}
            className="w-full py-3 font-medium border border-black hover:bg-black hover:text-white transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        )
      }
    >
      {user ? (
        <div className="p-6">
          <div className="flex items-center gap-4 pb-6 border-b border-gray-200">
            <div className="w-14 h-14 rounded-full bg-[#48CAB2] text-white flex items-center justify-center text-xl font-bold">
              {user.name?.[0]?.toUpperCase() || "M"}
            </div>
            <div className="min-w-0">
              <p className="font-semibold truncate">{user.name}</p>
              <p className="text-sm text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
            <User className="w-7 h-7 text-gray-400" />
          </div>
          <h3 className="mt-4 text-2xl font-bold text-gray-900">
            Hello, Guest
          </h3>
          <p className="mt-1 text-gray-600">
            Sign in to track orders and save your favorites.
          </p>
          <Link
            to="/login"
            onClick={onClose}
            className="mt-6 block w-full py-3.5 text-center font-semibold bg-[#48CAB2] hover:bg-[#3da890] text-white transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            onClick={onClose}
            className="mt-3 block w-full py-3.5 text-center font-medium border border-black hover:bg-black hover:text-white transition-colors"
          >
            Create Account
          </Link>
          <ul className="mt-8 space-y-4">
            <Perk icon={Package}>Track your orders</Perk>
            <Perk icon={Heart}>Save items to your wishlist</Perk>
            <Perk icon={MapPin}>Order notifications</Perk>
          </ul>
        </div>
      )}
      <ul className="px-6 pb-6">
        {rows
          .filter((r) => user || r.onClick)
          .map((r) => (
            <li
              key={r.label}
              className="border-b border-gray-100 last:border-0"
            >
              <button
                disabled={r.soon}
                onClick={r.onClick}
                className="w-full flex items-center gap-4 py-4 text-left hover:text-[#48CAB2] disabled:text-gray-400 disabled:cursor-default"
              >
                <r.icon className="w-5 h-5" />
                <span className="flex-1 font-medium">{r.label}</span>
                {r.soon ? (
                  <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500">
                    Soon
                  </span>
                ) : (
                  <>
                    {r.badge > 0 && (
                      <span className="text-xs px-2 py-0.5 bg-[#48CAB2] text-white rounded-full">
                        {r.badge}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </li>
          ))}
      </ul>
    </DrawerShell>
  );
};

export default AccountDrawer;
