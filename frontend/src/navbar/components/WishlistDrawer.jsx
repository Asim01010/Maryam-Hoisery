import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import DrawerShell from "./DrawerShell";
import { useWishlist } from "../../Wishlist/useWishlist";
import { PRODUCTS } from "../../products/data/catalog"; // TEMP: stock lookup until the API exists
import { formatPKR } from "../../products/utils/formatPKR";

const WishlistDrawer = ({ open, onClose }) => {
  const { items, count, remove, clear } = useWishlist();
  const navigate = useNavigate();
  return (
    <DrawerShell
      open={open}
      onClose={onClose}
      title="My Wishlist"
      subtitle={
        count ? `${count} saved ${count === 1 ? "item" : "items"}` : undefined
      }
      footer={
        items.length > 0 && (
          <div className="flex gap-3">
            <Link
              to="/products"
              onClick={onClose}
              className="flex-1 py-3 text-center font-medium border border-black hover:bg-black hover:text-white transition-colors"
            >
              Keep Shopping
            </Link>
            <button
              onClick={clear}
              className="px-5 py-3 text-sm text-gray-500 hover:text-red-500"
            >
              Clear all
            </button>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <div className="px-6 py-20 text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-gray-100 flex items-center justify-center">
            <Heart className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="mt-5 text-lg font-semibold">Nothing saved yet</h3>
          <p className="mt-1 text-sm text-gray-600">
            Tap the heart on any product to save it here.
          </p>
          <Link
            to="/products"
            onClick={onClose}
            className="inline-block mt-6 px-7 py-3 bg-[#48CAB2] hover:bg-[#3da890] text-white font-semibold transition-colors"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <ul className="px-6">
          {items.map((i) => {
            const p = PRODUCTS.find((x) => x.id === i.id);
            const inStock = p ? p.variants.some((v) => v.stock > 0) : false;
            return (
              <li
                key={i.id}
                className="flex gap-4 py-5 border-b border-gray-100"
              >
                <img
                  src={i.image}
                  alt={i.name}
                  className="w-20 h-24 object-cover bg-gray-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="text-xs text-gray-500">
                        {i.gender} · {i.category}
                      </p>
                      <h3 className="text-sm font-semibold leading-snug">
                        {i.name}
                      </h3>
                    </div>
                    <button
                      onClick={() => remove(i.id)}
                      aria-label={`Remove ${i.name} from wishlist`}
                      className="p-1 text-gray-400 hover:text-red-500 self-start"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-sm">
                    <b>{formatPKR(i.price)}</b>
                    {i.price < i.regularPrice && (
                      <span className="ml-2 text-xs text-gray-400 line-through">
                        {formatPKR(i.regularPrice)}
                      </span>
                    )}
                  </p>
                  <button
                    disabled={!inStock}
                    onClick={() => navigate("/products/" + i.id)}
                    className="mt-3 w-full py-2 text-sm font-semibold flex items-center justify-center gap-2 bg-[#48CAB2] hover:bg-[#3da890] text-white transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    {!inStock ? (
                      "Out of stock"
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        Choose options
                      </>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DrawerShell>
  );
};

export default WishlistDrawer;
