import { Link } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { COLORS } from "../../products/data/filterOptions";
import { formatPKR } from "../../products/utils/formatPKR";

const CartItem = ({ item: i, onQty, onRemove }) => {
  const hex = COLORS.find((c) => c.name === i.color)?.hex;
  const onSale = i.price < i.regularPrice;
  const atMax = i.qty >= i.maxStock;

  return (
    <Motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.3 }}
      className="flex gap-4 sm:gap-6 py-6 border-b border-gray-200"
    >
      <div className="w-24 sm:w-32 aspect-[3/4] shrink-0 bg-gray-100 overflow-hidden">
        <img
          src={i.image}
          alt={i.name}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-gray-500">
              {i.gender} · {i.category}
            </p>
            <h3 className="mt-0.5 font-semibold text-gray-900 leading-snug">
              <Link to={"/products/" + i.productId}>{i.name}</Link>
            </h3>
            <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <span
                className="w-4 h-4 rounded-full border border-gray-300"
                style={{ background: hex }}
              />
              {i.color}
              <span className="text-gray-300">|</span>Size {i.size}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(i.key)}
            aria-label={`Remove ${i.name} from cart`}
            className="self-start p-2 text-gray-400 hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-auto pt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div
              className="inline-flex items-center border border-gray-300"
              role="group"
              aria-label="Quantity"
            >
              <button
                type="button"
                onClick={() => onQty(i.key, i.qty - 1)}
                disabled={i.qty <= 1}
                aria-label="Decrease quantity"
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-medium" aria-live="polite">
                {i.qty}
              </span>
              <button
                type="button"
                onClick={() => onQty(i.key, i.qty + 1)}
                disabled={atMax}
                aria-label="Increase quantity"
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {atMax ? (
              <p className="mt-1.5 text-xs font-medium text-orange-600">
                Maximum available ({i.maxStock})
              </p>
            ) : (
              i.maxStock <= 5 && (
                <p className="mt-1.5 text-xs font-medium text-orange-600">
                  Only {i.maxStock} in stock
                </p>
              )
            )}
          </div>

          <div className="text-right">
            <p className="text-lg font-bold text-gray-900">
              {formatPKR(i.price * i.qty)}
            </p>
            {i.qty > 1 && (
              <p className="text-xs text-gray-500">{formatPKR(i.price)} each</p>
            )}
            {onSale && (
              <p className="text-xs text-gray-400 line-through">
                {formatPKR(i.regularPrice * i.qty)}
              </p>
            )}
          </div>
        </div>
      </div>
    </Motion.li>
  );
};

export default CartItem;
