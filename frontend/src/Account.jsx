import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { api, pages, useUser, logout } from "./shop";
import { formatPKR as money } from "./products/utils/formatPKR";

const steps = ["pending", "processing", "shipped", "delivered"];

export default function Account() {
  const user = useUser(),
    { state } = useLocation();
  const [orders, setOrders] = useState([]),
    [notes, setNotes] = useState([]),
    [error, fail] = useState(""),
    [version, refresh] = useState(0);
  useEffect(() => {
    if (!user) return;
    let active = true;
    function load() {
      Promise.all([pages("/orders/my-orders"), pages("/notifications")])
        .then(([o, n]) => {
          if (active) {
            setOrders(o);
            setNotes(n);
          }
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    }
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user, version]);
  if (!user)
    return <Navigate to="/login" replace state={{ next: "/account" }} />;
  async function update(url) {
    try {
      await api(url, "PATCH");
      refresh((v) => v + 1);
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <main className="commerce max-w-6xl mx-auto px-5 py-10">
      {state?.placed && (
        <p role="status" className="bg-teal-50 text-teal-900 p-5 mb-6">
          Order placed successfully. Reference #
          {state.placed.slice(-8).toUpperCase()}. Pay on delivery.
        </p>
      )}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">{user.name}</h1>
        <button onClick={logout}>Sign out</button>
      </div>
      {user.role === "admin" && (
        <Link className="underline" to="/admin">
          Open admin dashboard
        </Link>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="grid md:grid-cols-[2fr_1fr] gap-8">
        <section>
          <h2>My orders</h2>
          {!orders.length && (
            <Link to="/products" className="underline">
              Start shopping
            </Link>
          )}
          {orders.map((o) => (
            <article className="panel" key={o._id}>
              <strong>
                #{o._id.slice(-8).toUpperCase()} / {money(o.total)}
              </strong>
              <p className="text-slate-600 capitalize my-2">
                Cash on delivery · Payment {o.paymentStatus}
              </p>
              {o.status === "cancelled" ? <p className="text-red-700 mb-4">Order cancelled</p> :
                <ol aria-label="Delivery progress" className="grid grid-cols-4 gap-1 my-5 text-xs sm:text-sm">
                  {steps.map((step, index) => (
                    <li key={step} aria-current={step === o.status ? "step" : undefined}
                      className={`border-t-4 pt-2 ${index <= steps.indexOf(o.status)
                        ? "border-teal-700 text-teal-900 font-semibold" : "border-slate-200 text-slate-500"}`}>
                      {["Placed", "Preparing", "Shipped", "Delivered"][index]}
                    </li>
                  ))}
                </ol>}
              {o.items.map((i) => (
                <p key={i._id}>
                  {i.quantity} x{" "}
                  <Link className="underline" to={"/products/" + i.product}>
                    {i.name} {i.color} {i.size}
                  </Link>{" "}
                  {o.status === "delivered" && o.paymentStatus === "paid" && (
                    <Link
                      className="text-teal-800 font-semibold ml-2"
                      to={"/products/" + i.product + "#reviews"}
                    >
                      Write a review
                    </Link>
                  )}
                </p>
              ))}
              <p className="my-3 text-gray-500">
                {new Date(o.createdAt).toLocaleDateString()} / {o.address.city}
              </p>
              {["pending", "processing"].includes(o.status) && (
                <button
                  onClick={() =>
                    confirm("Cancel this order?") &&
                    update("/orders/" + o._id + "/cancel")
                  }
                >
                  Cancel order
                </button>
              )}
            </article>
          ))}
        </section>
        <aside>
          <h2 aria-live="polite">Notifications ({notes.filter(n => !n.readAt).length} unread)</h2>
          {!notes.length && <p>No messages yet.</p>}
          {notes.map((n) => (
            <div key={n._id} className="panel break-words">
              <small>{!n.readAt && <strong className="text-teal-700 mr-2">New</strong>}{new Date(n.createdAt).toLocaleString()}</small>
              <p className="my-3 whitespace-pre-wrap">{n.message}</p>
              {!n.readAt && (
                <button
                  onClick={() => update("/notifications/" + n._id + "/read")}
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </aside>
      </div>
    </main>
  );
}
