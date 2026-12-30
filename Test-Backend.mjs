// Run only against a disposable/staging database. Creates users/orders/products.
// No external dependencies: Node 24+.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = process.env.BASE_URL || "http://localhost:5001/api/v1";
const email = process.env.TEST_ADMIN_EMAIL,
  password = process.env.TEST_ADMIN_PASSWORD;
if (process.env.RUN_DISPOSABLE_TESTS !== "YES" || !email || !password)
  throw Error(
    "Set RUN_DISPOSABLE_TESTS=YES, TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD for a disposable database.",
  );
const run = randomUUID().slice(0, 12),
  pw = "Test-" + randomUUID();
let passed = 0;
async function req(method, path, body, token, status = 200, extra = {}) {
  const r = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...extra,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const out = await r.json();
  assert.equal(
    r.status,
    status,
    method + " " + path + ": " + (out.message || ""),
  );
  assert.equal(out.success, status < 400);
  passed++;
  console.log("PASS", method, path, r.status);
  return out;
}
const register = async (suffix) =>
  req(
    "POST",
    "/auth/register",
    {
      name: "Integration " + suffix,
      email: run + suffix + "@example.com",
      password: pw,
      role: "admin",
    },
    null,
    201,
  );
const admin = await req("POST", "/auth/login", { email, password });
assert.equal(admin.user.role, "admin");
const a = await register("a");
assert.equal(a.user.role, "customer");
assert.ok(!("password" in a.user));
const b = await register("b");
let token = a.token,
  refresh = a.refreshToken;
await req("GET", "/auth/me", undefined, token);
await req("GET", "/auth/me", undefined, null, 401);
const refreshed = await req("POST", "/auth/refresh", { refreshToken: refresh });
await req("POST", "/auth/refresh", { refreshToken: refresh }, null, 401);
token = refreshed.token;
refresh = refreshed.refreshToken;
await req("GET", "/admin/dashboard", undefined, token, 403);
await req("GET", "/users/profile", undefined, token);
await req(
  "PATCH",
  "/users/profile",
  { name: "Integration updated", phone: "+923001234567" },
  token,
);
const cat = (
  await req(
    "POST",
    "/categories",
    { name: "Test " + run, slug: "test-" + run },
    admin.token,
    201,
  )
).data;
const brand = (
  await req(
    "POST",
    "/brands",
    { name: "Brand " + run, slug: "brand-" + run },
    admin.token,
    201,
  )
).data;
const product = {
  name: "Integration shirt " + run,
  category: cat.name,
  brand: brand.name,
  price: 1500,
  gender: "men",
  sizes: ["M"],
  colors: ["Black"],
  stock: 10,
};
const p = (await req("POST", "/products", product, admin.token, 201)).data;
await req("POST", "/products", product, token, 403);
await req("GET", "/products?search=" + encodeURIComponent(run), undefined);
await req("GET", "/products/" + p._id, undefined);
await req("GET", "/products/not-an-id", undefined, null, 400);
await req("GET", "/cart", undefined, token);
await req(
  "POST",
  "/cart/items",
  { productId: p._id, quantity: 11, size: "M", color: "Black" },
  token,
  400,
);
let cart = (
  await req(
    "POST",
    "/cart/items",
    { productId: p._id, quantity: 2, size: "M", color: "Black" },
    token,
  )
).data;
assert.equal(cart.subtotal, 3000);
let item = cart.items[0]._id;
await req("PUT", "/cart/items/" + item, { quantity: 3 }, b.token, 404);
cart = (await req("PUT", "/cart/items/" + item, { quantity: 2 }, token)).data;
assert.equal(cart.subtotal, 3000);
await req("POST", "/wishlist/" + p._id, undefined, token);
await req("POST", "/wishlist", { productId: p._id }, token);
let wishlist = (await req("GET", "/wishlist", undefined, token)).data;
assert.equal(wishlist.length, 1);
await req("DELETE", "/wishlist/" + p._id, undefined, token);
const coupon = (
  await req(
    "POST",
    "/coupons",
    {
      code: "TEST-" + run.toUpperCase(),
      type: "percent",
      value: 10,
      usageLimit: 5,
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    },
    admin.token,
    201,
  )
).data;
let discount = (
  await req("POST", "/coupons/validate", { code: coupon.code }, token)
).data;
assert.equal(discount.discount, 300);
const quote = (
  await req("POST", "/shipping/calculate", { couponCode: coupon.code }, token)
).data;
const checkout = {
  address: {
    name: "Integration User",
    phone: "+923001234567",
    line1: "Test address",
    city: "Rawalpindi",
    province: "Punjab",
    country: "PK",
  },
  paymentMethod: "cod",
  couponCode: coupon.code,
};
const lines = [{ product: p._id, size: "M", color: "Black", quantity: 2 }];
const quoted = (
  await req("POST", "/orders/quote", { lines, couponCode: coupon.code }, token)
).data;
assert.equal(quoted.total, 2700 + quote.shippingFee);
await req(
  "POST",
  "/orders/checkout",
  { ...checkout, lines, expectedTotal: 1 },
  token,
  409,
  { "Idempotency-Key": randomUUID() },
);
await req(
  "POST",
  "/notifications",
  { recipient: a.user._id, message: "Private" },
  token,
  403,
);
const note = (
  await req(
    "POST",
    "/notifications",
    { recipient: a.user._id, message: "Private" },
    admin.token,
    201,
  )
).data;
assert.equal(
  (await req("GET", "/notifications", undefined, token)).data[0]._id,
  note._id,
);
assert.equal(
  (await req("GET", "/notifications", undefined, b.token)).data.length,
  0,
);
await req(
  "PATCH",
  "/notifications/" + note._id + "/read",
  undefined,
  b.token,
  404,
);
await req("PATCH", "/notifications/" + note._id + "/read", undefined, token);
const key = randomUUID();
let order = (
  await req("POST", "/orders/checkout", checkout, token, 201, {
    "Idempotency-Key": key,
  })
).data;
assert.equal(order.total, 2700 + quote.shippingFee);
let replay = (
  await req("POST", "/orders/checkout", checkout, token, 200, {
    "Idempotency-Key": key,
  })
).data;
assert.equal(replay._id, order._id);
assert.equal((await req("GET", "/products/" + p._id)).data.stock, 8);
await req("GET", "/orders/" + order._id, undefined, b.token, 404);
await req("GET", "/orders/my-orders", undefined, token);
let pay = (
  await req(
    "POST",
    "/payments/initiate",
    { orderId: order._id, method: "cod" },
    token,
  )
).data;
await req("GET", "/payments/" + pay._id, undefined, b.token, 404);
await req("GET", "/shipping/track/" + order._id, undefined, b.token, 404);
await req("PATCH", "/orders/" + order._id + "/cancel", undefined, token);
assert.equal((await req("GET", "/products/" + p._id)).data.stock, 10);
await req("PATCH", "/orders/" + order._id + "/cancel", undefined, token); // idempotent
assert.equal((await req("GET", "/products/" + p._id)).data.stock, 10);
await req(
  "POST",
  "/cart/items",
  { productId: p._id, quantity: 1, size: "M", color: "Black" },
  token,
);
order = (
  await req("POST", "/orders/checkout", checkout, token, 201, {
    "Idempotency-Key": randomUUID(),
  })
).data;
await req(
  "POST",
  "/reviews",
  { productId: p._id, rating: 5, comment: "Test review" },
  token,
  403,
);
await req(
  "PATCH",
  "/orders/" + order._id + "/status",
  { status: "processing" },
  admin.token,
);
const shipment = (
  await req("GET", "/shipping/track/" + order._id, undefined, token)
).data;
await req(
  "PATCH",
  "/shipping/" + shipment._id + "/status",
  { status: "shipped", carrier: "Manual test", trackingNumber: "TEST-" + run },
  admin.token,
);
await req(
  "PATCH",
  "/orders/" + order._id + "/status",
  { status: "delivered" },
  admin.token,
);
await req("PATCH", "/orders/" + order._id + "/status", { status: "delivered" }, admin.token);
const ref = "#" + order._id.slice(-8).toUpperCase();
const updates = (await req("GET", "/notifications", undefined, token)).data
  .filter(n => n.message.startsWith(ref));
assert.equal(updates.length, 4);
for (const part of ["placed successfully", "confirmed", "TEST-" + run, "delivered"])
  assert.ok(updates.some(n => n.message.includes(part)));
assert.ok((await req("GET", "/notifications", undefined, token)).data.some(n => n.message.includes("cancelled")));
assert.equal((await req("GET", "/notifications", undefined, b.token)).data.length, 0);
console.log("PASS private order notifications, tracking and duplicate prevention");
pay = (await req("GET", "/payments/order/" + order._id, undefined, token)).data;
await req(
  "PATCH",
  "/payments/" + pay._id + "/confirm-cod",
  undefined,
  token,
  403,
);
await req(
  "PATCH",
  "/payments/" + pay._id + "/confirm-cod",
  undefined,
  admin.token,
);
const review = await req(
  "POST",
  "/reviews",
  { productId: p._id, rating: 5, comment: "Test review" },
  token,
  201,
);
await req("GET", "/reviews/product/" + p._id);
await req("GET", "/shipping/track/" + order._id, undefined, token);
await req("GET", "/admin/dashboard", undefined, admin.token);
await req("GET", "/admin/analytics/revenue", undefined, admin.token);
await req("GET", "/admin/orders", undefined, admin.token);
await req("POST", "/auth/logout", undefined, token);
await req("GET", "/auth/me", undefined, token, 401);
await req("POST", "/auth/refresh", { refreshToken: refresh }, null, 401);
// Two customers race for the only unit of one variant.
const limited = (
  await req(
    "POST",
    "/products",
    {
      ...product,
      variants: [{ sku: "test-" + run, size: "M", color: "Black", stock: 1 }],
    },
    admin.token,
    201,
  )
).data;
const shoppers = await Promise.all([register("c"), register("d")]);
for (const shopper of shoppers)
  await req(
    "POST",
    "/cart/items",
    { productId: limited._id, quantity: 1, size: "M", color: "Black" },
    shopper.token,
  );
const results = await Promise.all(
  shoppers.map((shopper) =>
    fetch(base + "/orders/checkout", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + shopper.token,
        "Content-Type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: JSON.stringify({ address: checkout.address }),
    }),
  ),
);
assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
const winner = results.findIndex((r) => r.status === 201);
const placed = (await results[winner].json()).data;
const inventory = async () =>
  (await req("GET", "/products/" + limited._id)).data;
assert.equal((await inventory()).variants[0].stock, 0);
await req(
  "PATCH",
  "/orders/" + placed._id + "/cancel",
  undefined,
  shoppers[winner].token,
);
assert.equal((await inventory()).variants[0].stock, 1);
console.log("PASS concurrent checkout and variant restocking");
const A = admin.token,
  B = b.token;
const check = (method, url, body, t = A, status = 200) =>
  req(method, url, body, t, status);
for (let u of [
  "/",
  "/products/categories",
  "/admin/analytics/sales",
  "/admin/inventory",
  "/admin/categories",
  "/admin/brands",
  "/admin/reviews",
  "/admin/users",
  "/coupons",
  "/orders/" + order._id,
  "/payments/" + pay._id,
])
  await check("GET", u);
for (let [u, id] of [
  ["/brands", brand._id],
  ["/categories", cat._id],
]) {
  await check("GET", u);
  await check("GET", u + "/" + id);
  await check("PATCH", u + "/" + id, { name: "Updated " + run });
}
await check("PATCH", "/coupons/" + coupon._id, { value: 15 });
await check("PUT", "/products/" + p._id, { price: 1600 });
let form = new FormData();
form.append(
  "image",
  new Blob(
    [
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    ],
    { type: "image/png" },
  ),
  "test.png",
);
let up = await fetch(base + "/products/" + p._id + "/image", {
  method: "POST",
  headers: { Authorization: "Bearer " + A },
  body: form,
});
assert.equal(up.status, 200);
const uploaded = (await up.json()).data.images.at(-1);
const photo = await fetch(new URL(uploaded, base));
assert.equal(photo.status, 200);
assert.equal(photo.headers.get("content-type"), "image/png");
assert.ok((await photo.arrayBuffer()).byteLength >= 8);
if (process.env.TEST_NEXT === "YES") {
  const detail = await fetch(new URL("/products/" + p._id, base));
  assert.equal(detail.status, 200);
  assert.ok((await detail.text()).includes(p.name));
}
let rid = review.data._id;
await check(
  "PATCH",
  "/reviews/" + rid,
  { rating: 4 },
  (await req("POST", "/auth/login", { email: a.user.email, password: pw }))
    .token,
);
await check("PATCH", "/reviews/" + rid + "/moderate", { isVisible: false });
await check("DELETE", "/reviews/" + rid);
let added = await check(
  "POST",
  "/cart/items",
  { productId: p._id, quantity: 1, size: "M", color: "Black" },
  B,
);
if (added)
  await check("DELETE", "/cart/items/" + added.data.items[0]._id, undefined, B);
for (let [u, id] of [
  ["products", p._id],
  ["brands", brand._id],
  ["categories", cat._id],
  ["coupons", coupon._id],
])
  await check("DELETE", "/" + u + "/" + id);
await check(
  "PATCH",
  "/users/password",
  { currentPassword: pw, newPassword: pw + "2" },
  B,
);
await check("GET", "/auth/me", undefined, B, 401);
let fresh = await check("POST", "/auth/login", {
  email: b.user.email,
  password: pw + "2",
});
if (fresh) await check("POST", "/auth/logout-all", undefined, fresh.token);
await check("PATCH", "/admin/users/" + b.user._id + "/status", {
  isActive: false,
});

console.log(
  "Passed",
  passed,
  "HTTP response checks plus upload and concurrent checkout assertions",
);
