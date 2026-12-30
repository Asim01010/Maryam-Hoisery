import { Link } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import { Tag, X, ShieldCheck, Truck, ArrowRight } from "lucide-react";
import { formatPKR } from "../../products/utils/formatPKR";
import { FREE_SHIPPING_MIN } from "../cartHelpers";

const Row = ({ label, value, className = "" }) => (
  <div className={`flex justify-between text-sm ${className}`}>
    <span className="text-gray-600">{label}</span>
    <span className="font-medium text-gray-900">{value}</span>
  </div>
);

const OrderSummary = ({ totals: t, onCheckout }) => {
  const remaining = Math.max(0, FREE_SHIPPING_MIN - t.payable);
  const pct = Math.min(100, (t.payable / FREE_SHIPPING_MIN) * 100);

  return (
    <div className="rounded-2xl bg-gradient-to-br from-teal-50 to-white border border-teal-100 shadow-lg shadow-teal-900/5 p-6">
      <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>

      <div className="mt-5 p-4 bg-white border border-gray-200">
        <p className="flex items-center gap-2 text-sm text-gray-700">
          <Truck className="w-4 h-4 text-[#48CAB2]" />
          {t.shipping === 0 ? (
            "You've unlocked free shipping!"
          ) : (
            <>
              Add <b>{formatPKR(remaining)}</b> more for free shipping
            </>
          )}
        </p>
        <div className="mt-3 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <Motion.div
            className="h-full bg-[#48CAB2]"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <Row label="Subtotal" value={formatPKR(t.subtotal)} />
        {t.savings > 0 && (
          <Row
            label="Sale savings (already applied)"
            value={`– ${formatPKR(t.savings)}`}
            className="[&>span:last-child]:text-green-600"
          />
        )}
        <Row
          label="Shipping"
          value={t.shipping === 0 ? "Free" : formatPKR(t.shipping)}
        />
      </div>

      <div className="mt-5 pt-5 border-t border-gray-300 flex items-baseline justify-between">
        <span className="font-semibold text-gray-900">Estimated total</span>
        <span className="text-2xl font-bold text-gray-900">
          {formatPKR(t.total)}
        </span>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        All prices in Pakistani Rupees (PKR).
      </p>

      <p className="mt-4 text-sm text-gray-600">
        Apply coupons and confirm shipping at checkout.
      </p>
      <Motion.button
        type="button"
        onClick={onCheckout}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="mt-6 w-full py-4 rounded-lg bg-teal-800 hover:bg-teal-900 text-white font-semibold shadow-lg transition-colors flex items-center justify-center gap-2"
      >
        Proceed to checkout <ArrowRight className="w-5 h-5" />
      </Motion.button>
      <Link
        to="/products"
        className="mt-3 block w-full py-3.5 text-center font-medium border border-black hover:bg-black hover:text-white transition-colors"
      >
        Continue Shopping
      </Link>
      <p className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
        <ShieldCheck className="w-4 h-4" /> Cash on delivery
      </p>
    </div>
  );
};

export default OrderSummary;
