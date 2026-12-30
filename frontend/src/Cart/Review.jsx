import { useEffect, useState, useRef } from "react";
import { Link, Navigate } from "react-router-dom";
import { useCart } from "./useCart";
import { api, linesFor, useUser } from "../shop";
import { formatPKR as money } from "../products/utils/formatPKR";

export default function Review() {
  const { items } = useCart(),
    user = useUser();
  const [placed, complete] = useState(null);
  if (placed) return <Navigate replace to="/account" state={{ placed }} />;
  if (!items.length) return <Navigate replace to="/cart" />;
  if (!user)
    return <Navigate replace to="/login" state={{ next: "/checkout" }} />;
  return (
    <Checkout
      complete={complete}
      key={JSON.stringify(linesFor(items))}
      items={items}
      user={user}
    />
  );
}
function Checkout({ items, user, complete }) {
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  async function sendCode() {
    setSending(true);
    fail("");
    try {
      await api("/orders/otp", "POST", {});
      setOtp("");
      setSent(true);
    } catch (e) {
      fail(e.message);
    } finally {
      setSending(false);
    }
  }
  const [quote, setQuote] = useState(null),
    [code, setCode] = useState(""),
    [coupon, setCoupon] = useState(""),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const { clear } = useCart(),
    lock = useRef(false);
  const lines = JSON.stringify(linesFor(items));
  useEffect(() => {
    let active = true;
    api("/orders/quote", "POST", {
      lines: JSON.parse(lines),
      couponCode: coupon,
    })
      .then((r) => {
        if (active) setQuote(r.data);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [lines, coupon]);
  function apply(value) {
    setQuote(null);
    fail("");
    setCoupon(value);
    setCode(value);
  }
  async function submit(e) {
    e.preventDefault();
    if (!quote || lock.current) return;
    const address = Object.fromEntries(new FormData(e.currentTarget));
    lock.current = true;
    setBusy(true);
    fail("");
    try {
      const keyName = "checkout." + user._id;
      const saved = JSON.parse(sessionStorage.getItem(keyName) || "null");
      const key = saved?.lines === lines ? saved.key : crypto.randomUUID();
      sessionStorage.setItem(keyName, JSON.stringify({ key, lines }));
      const order = (
        await api(
          "/orders/checkout",
          "POST",
          {
            address,
            lines: JSON.parse(lines),
            couponCode: coupon,
            paymentMethod: "cod",
            expectedTotal: quote.total,
            ...(quote.otpRequired ? { otp } : {}),
          },
          { "Idempotency-Key": key },
        )
      ).data;
      sessionStorage.removeItem(keyName);
      complete(order._id);
      clear();
    } catch (e) {
      fail(e.message);
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <main className="commerce mx-auto max-w-6xl px-5 py-10">
      <Link to="/cart" className="underline">
        Back to cart
      </Link>
      <h1 className="text-4xl font-semibold my-7">Checkout</h1>
      <div className="grid lg:grid-cols-2 gap-8">
        <form id="order" onSubmit={submit}>
          <h2>Delivery in Pakistan</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["name", "Full name", user.name],
              ["phone", "Mobile number"],
              ["line1", "House, street and area"],
              ["city", "City"],
              ["province", "Province or region"],
              ["postalCode", "Postal code (optional)"],
            ].map(([name, label, value]) => (
              <label
                key={name}
                className={name === "line1" ? "sm:col-span-2" : ""}
              >
                {label}
                <input
                  required={name !== "postalCode"}
                  type={name === "phone" ? "tel" : "text"}
                  name={name}
                  defaultValue={value}
                  maxLength={name === "line1" ? 250 : 100}
                />
              </label>
            ))}
          </div>
          <fieldset className="mt-8">
            <legend className="mb-3 font-semibold text-lg">
              Payment method
            </legend>
            <label className="rounded-xl p-4 border border-teal-700 bg-teal-50">
              <input
                type="radio"
                checked
                readOnly
                style={{
                  width: "auto",
                  marginRight: 10,
                  accentColor: "#097965",
                }}
              />
              Cash on delivery (COD)
              <span className="block mt-1 ml-6 text-sm text-teal-900">
                Pay the courier when your order arrives.
              </span>
            </label>
          </fieldset>
          {quote?.otpRequired && (
            <section className="mt-6 grid gap-3">
              <h2>Verify your email</h2>
              <p>Send a six-digit checkout code to {user.email}.</p>
              <button type="button" disabled={sending || busy} onClick={sendCode}
                className="rounded-xl border border-teal-700 p-3 text-teal-900">
                {sending ? "Sending…" : sent ? "Resend code" : "Send code"}
              </button>
              {sent && <p role="status">Check your inbox. Your code expires in 5 minutes. You can resend after 1 minute.</p>}
              <input aria-label="Checkout verification code" required inputMode="numeric"
                autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
                placeholder="6-digit code" value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, ""))} />
            </section>
          )}
        </form>
        <aside className="bg-stone-50 p-6 rounded-2xl">
          <h2>Your order</h2>
          {items.map((i) => (
            <div
              key={i.key}
              className="flex gap-3 items-center py-3 border-b border-stone-200"
            >
              <img
                className="w-14 h-16 object-cover rounded"
                src={i.image}
                alt=""
              />
              <div className="flex-1">
                {i.name}
                <p className="text-sm text-gray-600">
                  {[i.color, i.size, "Qty " + i.qty]
                    .filter(Boolean)
                    .join(" / ")}
                </p>
              </div>
              {money(i.price * i.qty)}
            </div>
          ))}
          <form
            className="flex gap-2 my-5"
            onSubmit={(e) => {
              e.preventDefault();
              apply(coupon ? "" : code.trim());
            }}
          >
            <input
              aria-label="Coupon code"
              value={code}
              placeholder="Coupon code"
              disabled={busy || !!coupon}
              onChange={(e) => setCode(e.target.value)}
            />
            <button disabled={busy || (!coupon && !code.trim())}>
              {coupon ? "Remove" : "Apply"}
            </button>
          </form>
          {quote &&
            [
              ["Subtotal", quote.subtotal],
              ["Discount", -quote.discount],
              ["Shipping", quote.shipping],
              ["Total", quote.total],
            ].map(([k, v]) => (
              <div className="flex justify-between my-3" key={k}>
                {k}
                <strong>{money(v)}</strong>
              </div>
            ))}
          {error && (
            <p role="alert" className="text-red-700 my-4">
              {error}
            </p>
          )}
          <button
            className="primary w-full"
            form="order"
            disabled={!quote || busy || sending || code.trim() !== coupon}
          >
            {busy ? "Placing order..." : "Place order"}
          </button>
        </aside>
      </div>
    </main>
  );
}
