import { useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { FREE_SHIPPING_MIN } from "../../Cart/cartHelpers";
import { formatPKR } from "../../products/utils/formatPKR";
export default function Ad() {
  const [hidden, hide] = useState(false);
  if (hidden) return null;
  return (
    <div className="relative bg-[#103f39] text-center text-white text-[11px] sm:text-xs tracking-wide py-2 px-8">
      <Link to="/products" className="hover:underline">
        Free shipping on orders of {formatPKR(FREE_SHIPPING_MIN)} or more
        <span className="hidden sm:inline">
          {" / "}Cash on delivery across Pakistan
        </span>
      </Link>
      <button
        aria-label="Dismiss announcement"
        onClick={() => hide(true)}
        className="absolute inset-y-0 right-2 px-2"
      >
        <X size={15} />
      </button>
    </div>
  );
}
