import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, Truck } from "lucide-react";
import DrawerShell from "./DrawerShell";
import { useCart } from "../../Cart/useCart";
import { FREE_SHIPPING_MIN } from "../../Cart/cartHelpers";
import { formatPKR } from "../../products/utils/formatPKR";

const CartDrawer = ({ open, onClose }) => {
  const { items, count, setQty, remove } = useCart();
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const remaining = Math.max(0, FREE_SHIPPING_MIN - subtotal);

  return (
    <DrawerShell
      open={open}
      onClose={onClose}
      title="Shopping Cart"
      subtitle={
        count ? `${count} ${count === 1 ? "item" : "items"}` : undefined
      }
      footer={
        items.length > 0 && (
          <>
            <p className="flex items-center gap-2 text-sm text-gray-600">
              <Truck className="w-4 h-4 text-[#48CAB2]" />
              {remaining === 0 ? (
                "Free shipping unlocked"
              ) : (
                <>
                  Add <b>{formatPKR(remaining)}</b> for free shipping
                </>
              )}
            </p>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-semibold">Subtotal</span>
              <span className="text-xl font-bold">{formatPKR(subtotal)}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Shipping and promo codes are applied on the cart page.
            </p>
            <Link
              to="/cart"
              onClick={onClose}
              className="mt-4 block w-full py-3.5 text-center font-semibold bg-[#48CAB2] hover:bg-[#3da890] text-white transition-colors"
            >
              View cart
            </Link>
            <Link
              to="/products"
              onClick={onClose}
              className="mt-3 block w-full py-3 text-center font-medium border border-black hover:bg-black hover:text-white transition-colors"
            >
              Continue Shopping
            </Link>
          </>
        )
      }
    >
      {items.length === 0 ? (
        <div className="px-6 py-20 text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-gray-100 flex items-center justify-center">
            <ShoppingBag className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="mt-5 text-lg font-semibold">Your cart is empty</h3>
          <p className="mt-1 text-sm text-gray-600">Add something you love.</p>
          <Link
            to="/products"
            onClick={onClose}
            className="inline-block mt-6 px-7 py-3 bg-[#48CAB2] hover:bg-[#3da890] text-white font-semibold transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <ul className="px-6">
          {items.map((i) => (
            <li
              key={i.key}
              className="flex gap-4 py-5 border-b border-gray-100"
            >
              <img
                src={i.image}
                alt={i.name}
                className="w-20 h-24 object-cover bg-gray-100 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <h3 className="text-sm font-semibold leading-snug">
                    <Link onClick={onClose} to={"/products/" + i.productId}>
                      {i.name}
                    </Link>
                  </h3>
                  <button
                    onClick={() => remove(i.key)}
                    aria-label={`Remove ${i.name}`}
                    className="p-1 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {i.color} · Size {i.size}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <div className="inline-flex items-center border border-gray-300">
                    <button
                      onClick={() => setQty(i.key, i.qty - 1)}
                      disabled={i.qty <= 1}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 disabled:opacity-30"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">
                      {i.qty}
                    </span>
                    <button
                      onClick={() => setQty(i.key, i.qty + 1)}
                      disabled={i.qty >= i.maxStock}
                      aria-label="Increase quantity"
                      className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 disabled:opacity-30"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-bold text-sm">
                    {formatPKR(i.price * i.qty)}
                  </span>
                </div>
                {i.qty >= i.maxStock && (
                  <p className="mt-1.5 text-xs text-orange-600">
                    Maximum available
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </DrawerShell>
  );
};

export default CartDrawer;
