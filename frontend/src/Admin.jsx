import { createElement, useEffect, useState } from "react";
import { Navigate, Link } from "@/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  ArrowUpRight,
  RefreshCw,
  LogOut,
  Wallet,
  Boxes,
  MessageCircle,
} from "lucide-react";
import { api, useUser, logout, imageUrl } from "./shop";
import { formatPKR as money } from "./products/utils/formatPKR";
import { loadCatalog } from "./products/data/catalog";
import Brand from "./Brand";
import ProductEditor from "./ProductEditor";
import PrintOrder from "./PrintOrder";

const tabs = {
  Overview: LayoutDashboard,
  Products: Package,
  Orders: ShoppingBag,
  Customers: Users,
};
const paths = { Products: "inventory", Orders: "orders", Customers: "users" };
const pkDay = (date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" }).format(date);
function Overview({ stats, revenue, sales, select, now }) {
  const [range, setRange] = useState(7);
  const days = Array.from({ length: range }, (_, i) => {
    const date = pkDay(now - (range - i - 1) * 86400000);
    return {
      date,
      value: revenue.find((x) => x._id === date)?.revenue || 0,
      count: sales.find((x) => x._id === date)?.orders || 0,
    };
  });
  const max = Math.max(1, ...days.map((d) => d.value));
  return (
    <>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          [Wallet, "Revenue today", money(days.at(-1).value), "Orders"],
          [ShoppingBag, "Open orders", stats.pendingOrders, "Orders"],
          [Boxes, "Active products", stats.products, "Products"],
          [Users, "Customers", stats.customers, "Customers"],
        ].map(([Icon, label, value, page]) => (
          <article key={label} className="panel">
            <div className="flex justify-between items-center">
              {createElement(Icon, { className: "text-teal-700" })}
              <button aria-label={"Open " + label} onClick={() => select(page)}>
                <ArrowUpRight size={15} />
              </button>
            </div>
            <p className="mt-3 text-slate-500">{label}</p>
            <strong className="text-2xl">{value}</strong>
          </article>
        ))}
      </div>
      <div className="grid xl:grid-cols-[2fr_1fr] gap-5">
        <section className="panel min-w-0">
          <div className="flex flex-wrap gap-3 justify-between">
            <div>
              <h2>Daily revenue</h2>
              <small>Confirmed cash receipts / Pakistan time</small>
            </div>
            <div>
              {[7, 30].map((n) => (
                <button
                  key={n}
                  className={range === n ? "primary" : ""}
                  onClick={() => setRange(n)}
                >
                  {n} days
                </button>
              ))}
            </div>
          </div>
          <p className="text-3xl font-bold mt-6">
            {money(days.reduce((s, d) => s + d.value, 0))}
          </p>
          <div className="flex gap-1 items-end h-48 border-b border-slate-200 mt-5 bg-[repeating-linear-gradient(to_top,#e8eeed_0_1px,transparent_1px_25%)]">
            {days.map((d) => (
              <div
                key={d.date}
                title={d.date + " / " + money(d.value)}
                className="flex-1 bg-teal-600 hover:bg-teal-400 rounded-t-md"
                style={{
                  height: d.value
                    ? Math.max(2, (d.value / max) * 100) + "%"
                    : "1px",
                }}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-3">
            <span>{days[0].date}</span>
            <span>Today</span>
          </div>
          <details className="mt-5">
            <summary>Daily breakdown</summary>
            {days.map((d) => (
              <div className="flex justify-between py-2 text-sm" key={d.date}>
                <span>{d.date}</span>
                <span>{d.count} orders</span>
                <span>{money(d.value)}</span>
              </div>
            ))}
          </details>
        </section>
        <section className="panel">
          <h2>Store snapshot</h2>
          {[
            ["All-time receipts", money(stats.revenue)],
            ["Total orders", stats.orders],
            ["Low stock", stats.lowStock],
            ["Orders today", days.at(-1).count],
          ].map(([label, value]) => (
            <div
              className="flex justify-between border-b border-slate-100 py-5"
              key={label}
            >
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
          <button className="mt-6" onClick={() => select("Products")}>
            Manage inventory
          </button>
        </section>
      </div>
      <section className="panel">
        <h2>Recent orders</h2>
        {!stats.latestOrders.length && <p>New orders will appear here.</p>}
        {stats.latestOrders.map((o) => (
          <div
            className="flex justify-between py-3 border-b border-slate-100"
            key={o._id}
          >
            <span>#{o._id.slice(-8)}</span>
            <span className="capitalize">{o.status}</span>
            <strong>{money(o.total)}</strong>
          </div>
        ))}
      </section>
    </>
  );
}
function Fulfillment({ o, run }) {
  const status = o.status,
    path = "/orders/" + o._id;
  const advance = (status, data = {}) =>
    run(
      () => api(path + "/status", "PATCH", { status, ...data }),
      "Order updated",
    );
  return (
    <article className="panel">
      <div className="flex flex-wrap gap-3 justify-between">
        <h2>
          #{o._id.slice(-8).toUpperCase()} / {money(o.total)}
        </h2>
        <span className="tag">
          {status} / {o.paymentStatus}
        </span>
      </div>
      <p className="text-sm text-slate-500">
        {new Date(o.createdAt).toLocaleString()}
      </p>
      <p className="my-3">
        {[
          o.address.name,
          o.address.phone,
          o.address.line1,
          o.address.line2,
          o.address.city,
          o.address.province,
          o.address.postalCode,
        ]
          .filter(Boolean)
          .join(", ")}
      </p>
      {o.items.map((i) => (
        <div key={i._id}>
          {i.quantity} x {i.name} / {i.color} {i.size}
        </div>
      ))}
      <div className="flex gap-2 flex-wrap mt-4">
        <PrintOrder order={o} />
        {status === "pending" && (
          <button className="primary" onClick={() => advance("processing")}>
            Start processing
          </button>
        )}
        {status === "processing" && (
          <form
            className="flex flex-wrap md:flex-nowrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              advance(
                "shipped",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            <input required name="carrier" placeholder="Courier" />
            <input
              required
              name="trackingNumber"
              placeholder="Tracking number"
            />
            <button className="primary">Ship order</button>
          </form>
        )}
        {status === "shipped" && (
          <button onClick={() => advance("delivered")}>Mark delivered</button>
        )}
        {status === "delivered" && o.paymentStatus === "pending" && (
          <button
            className="primary"
            onClick={() =>
              confirm("Confirm actual receipt of " + money(o.total) + "?") &&
              run(async () => {
                const payment = (await api("/payments/order/" + o._id)).data;
                await api("/payments/" + payment._id + "/confirm-cod", "PATCH");
              }, "Cash receipt recorded")
            }
          >
            Confirm cash received
          </button>
        )}
        {["pending", "processing"].includes(status) && (
          <button
            onClick={() =>
              confirm("Cancel order and restore stock?") && advance("cancelled")
            }
          >
            Cancel order
          </button>
        )}
      </div>
    </article>
  );
}
export default function Admin() {
  const user = useUser();
  const [tab, setTab] = useState("Overview"),
    [page, setPage] = useState(1),
    [version, reload] = useState(0),
    [data, setData] = useState(null),
    [editor, edit] = useState(null),
    [busy, lock] = useState(false),
    [notice, tell] = useState(""),
    [error, fail] = useState(""),
    [filter, filterBy] = useState("");
  const allowed = user?.role === "admin";
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    const load =
      tab === "Overview"
        ? Promise.all(
            ["dashboard", "analytics/revenue", "analytics/sales"].map((p) =>
              api("/admin/" + p),
            ),
          ).then(([a, b, c]) => ({
            now: Date.now(),
            stats: a.data,
            revenue: b.data,
            sales: c.data,
          }))
        : api("/admin/" + paths[tab] + "?limit=12&page=" + page + filter);
    load
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [allowed, tab, page, version, filter]);
  if (!user) return <Navigate to="/login" replace state={{ next: "/admin" }} />;
  if (!allowed)
    return (
      <main className="p-16">
        Administrator access required.{" "}
        <Link className="underline" to="/account">
          My account
        </Link>
      </main>
    );
  function update(msg = "") {
    fail("");
    tell(msg);
    reload((v) => v + 1);
  }
  function select(t) {
    setTab(t);
    setPage(1);
    filterBy("");
    setData(null);
    update();
  }
  async function run(fn, msg) {
    if (busy) return;
    lock(true);
    fail("");
    tell("");
    try {
      await fn();
      update(msg);
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  function search(value) {
    setPage(1);
    setData(null);
    filterBy(value);
    update();
  }
  return (
    <div className="commerce office">
      <aside className="rail">
        <div className="bg-white rounded-xl text-center py-3">
          <Brand />
        </div>
        <p className="uppercase text-xs tracking-widest my-7 text-teal-200">
          Store management
        </p>
        <nav>
          {Object.entries(tabs).map(([t, Icon]) => (
            <button
              key={t}
              className={t === tab ? "active" : ""}
              onClick={() => select(t)}
            >
              {createElement(Icon, { size: 18 })}
              {t}
            </button>
          ))}
        </nav>
        <div className="mt-auto pt-6">
          <a href="/" className="block py-3 text-sm">
            Visit storefront
          </a>
          <button onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 w-full max-w-[1550px] mx-auto px-4 py-7 md:p-9">
        <header className="flex flex-wrap justify-between items-center mb-8 gap-4">
          <div>
            <p className="text-slate-500 text-sm mb-1">
              Maryam Undergarments / {user.name}
            </p>
            <h1 className="font-bold tracking-tight text-3xl">{tab}</h1>
          </div>
          <div className="flex gap-2">
            <button aria-label="Refresh dashboard" onClick={() => update()}>
              <RefreshCw size={17} />
            </button>
            <button className="primary" onClick={() => edit({})}>
              + Add product
            </button>
          </div>
        </header>
        {error && (
          <p role="alert" className="bg-red-50 text-red-800 p-4 mb-3">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="p-4 mb-3 text-teal-800 bg-teal-50">
            {notice}
          </p>
        )}
        {tab === "Customers" && (
          <form
            className="flex gap-2 mb-5"
            onSubmit={(e) => {
              e.preventDefault();
              search(
                "&search=" + encodeURIComponent(e.target.elements.query.value),
              );
            }}
          >
            <input name="query" placeholder="Search name or email" />
            <button>Search</button>
          </form>
        )}
        {tab === "Products" && (
          <button
            className="mb-5"
            onClick={() => search(filter ? "" : "&low=true")}
          >
            {filter ? "Show all" : "Low stock only"}
          </button>
        )}
        {tab === "Orders" && (
          <select
            aria-label="Order status"
            className="mb-5"
            onChange={(e) =>
              search(e.target.value ? "&status=" + e.target.value : "")
            }
          >
            {[
              "",
              "pending",
              "processing",
              "shipped",
              "delivered",
              "cancelled",
            ].map((v) => (
              <option value={v} key={v}>
                {v || "All orders"}
              </option>
            ))}
          </select>
        )}
        {!data && !error && <p>Loading...</p>}
        <fieldset disabled={busy} className="min-w-0">
          {data?.stats && <Overview {...data} select={select} />}
          {data?.data?.length === 0 && (
            <div className="panel">No matching records.</div>
          )}
          {data?.data?.map((row) =>
            tab === "Products" ? (
              <article
                className="panel flex items-center gap-4 flex-wrap"
                key={row._id}
              >
                <img
                  className="w-16 h-20 rounded-lg object-cover"
                  src={imageUrl(row.images[0]) || "/logo.gif"}
                  alt=""
                />
                <div className="flex-1 min-w-40">
                  <strong>{row.name}</strong>
                  <p>
                    {row.category} / {money(row.price)}
                  </p>
                  <small>
                    {row.stock} units /{" "}
                    {row.isActive === false ? "Archived" : "Active"}
                  </small>
                </div>
                <button onClick={() => edit(row)}>Edit</button>
                <button
                  onClick={() =>
                    confirm("Change visibility of " + row.name + "?") &&
                    run(
                      () =>
                        api("/products/" + row._id, "PUT", {
                          isActive: row.isActive === false,
                        }),
                      "Product updated",
                    )
                  }
                >
                  {row.isActive === false ? "Restore" : "Archive"}
                </button>
              </article>
            ) : tab === "Orders" ? (
              <Fulfillment key={row._id} o={row} run={run} />
            ) : (
              <article className="panel" key={row._id}>
                <div className="flex justify-between flex-wrap gap-2">
                  <div>
                    <strong>{row.name}</strong>
                    <p>
                      {row.email} {row.phone}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      confirm("Change account status for " + row.name + "?") &&
                      run(
                        () =>
                          api("/admin/users/" + row._id + "/status", "PATCH", {
                            isActive: !row.isActive,
                          }),
                        "Account updated",
                      )
                    }
                  >
                    {row.isActive ? "Disable" : "Enable"}
                  </button>
                </div>
                {row.isActive && (
                  <form
                    className="mt-4 flex gap-2 flex-wrap md:flex-nowrap"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget;
                      run(async () => {
                        await api("/notifications", "POST", {
                          recipient: row._id,
                          message: f.elements.message.value,
                        });
                        f.reset();
                      }, "Notification sent to " + row.name);
                    }}
                  >
                    <input
                      name="message"
                      required
                      maxLength="1000"
                      placeholder="Write a private in-app notification"
                    />
                    <button className="primary">
                      <MessageCircle size={16} />
                      Send
                    </button>
                  </form>
                )}
              </article>
            ),
          )}
          {data?.totalPages > 1 && (
            <div className="flex justify-between items-center">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              {page} / {data.totalPages}
              <button
                disabled={page >= data.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </fieldset>
      </main>
      {editor && (
        <ProductEditor
          product={editor}
          onClose={() => edit(null)}
          onSave={() => {
            edit(null);
            select("Products");
            tell("Product saved");
            loadCatalog().catch(() =>
              fail("Refresh the storefront to see catalog changes."),
            );
          }}
        />
      )}
    </div>
  );
}
