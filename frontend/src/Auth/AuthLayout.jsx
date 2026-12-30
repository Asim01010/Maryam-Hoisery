// AuthLayout.jsx - shared split-screen shell + form helpers for Login / Register
import { useState } from "react";
import { motion as Motion } from "framer-motion";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { Link } from "@/navigation";

export const BRAND = "Maryam Undergarments"; // <- replace with your store name
export const ACCENT = "#48CAB2";

export const AuthLayout = ({ image, heading, text, children }) => (
  <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white">
    {/* Image panel (same overlay + hover-free style as your collection cards) */}
    <div className="relative hidden lg:block lg:w-1/2 overflow-hidden">
      <img
        src={image}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

      <Link
        to="/"
        className="absolute top-10 left-12 text-white text-2xl font-bold tracking-tight"
      >
        {BRAND}
      </Link>

      <div className="absolute bottom-12 left-12 right-12 text-white">
        <h2 className="text-4xl xl:text-5xl font-bold leading-tight mb-4 max-w-md">
          {heading}
        </h2>
        <p className="text-white/80 text-lg max-w-md">{text}</p>
      </div>
    </div>

    {/* Form panel */}
    <div className="w-full lg:w-1/2 flex flex-col">
      <Link
        to="/"
        className="lg:hidden px-6 pt-6 text-2xl font-bold tracking-tight text-gray-900"
      >
        {BRAND}
      </Link>

      <div className="flex-1 flex items-center justify-center px-6 py-10 sm:px-10">
        <Motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          {children}
        </Motion.div>
      </div>
    </div>
  </div>
);

export const InputField = ({
  id,
  label,
  type = "text",
  icon: Icon,
  error,
  ...props
}) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-900 mb-2"
      >
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        )}
        <input
          id={id}
          name={id}
          type={isPassword && show ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full py-3 ${Icon ? "pl-11" : "pl-4"} ${
            isPassword ? "pr-12" : "pr-4"
          } border bg-white text-gray-900 placeholder-gray-400 outline-none transition-colors duration-300 focus:border-[#48CAB2] focus:ring-1 focus:ring-[#48CAB2] ${
            error ? "border-red-500" : "border-gray-300"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#48CAB2] transition-colors"
          >
            {show ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 flex items-center gap-1 text-sm text-red-500"
        >
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}
    </div>
  );
};

export const SubmitButton = ({ loading, children }) => (
  <Motion.button
    type="submit"
    disabled={loading}
    whileHover={{ scale: loading ? 1 : 1.02 }}
    whileTap={{ scale: loading ? 1 : 0.98 }}
    className="w-full px-6 py-3.5 bg-[#48CAB2] hover:bg-[#3da890] text-white font-semibold shadow-lg transition-colors duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
  >
    {loading && (
      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
    )}
    {children}
  </Motion.button>
);

export const Divider = ({ children }) => (
  <div className="flex items-center gap-4 my-6">
    <span className="flex-1 h-px bg-gray-200" />
    <span className="text-sm text-gray-500">{children}</span>
    <span className="flex-1 h-px bg-gray-200" />
  </div>
);

export const GoogleButton = ({ children, onClick }) => (
  <Motion.button
    type="button"
    onClick={onClick}
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    className="w-full px-6 py-3 border border-black text-black font-medium hover:bg-black hover:text-white transition-colors duration-300 flex items-center justify-center gap-3"
  >
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.4a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"
      />
    </svg>
    {children}
  </Motion.button>
);
