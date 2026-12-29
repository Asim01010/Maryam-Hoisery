import { useSyncExternalStore } from "react";
const root = import.meta.env.VITE_API_URL || "/api/v1";
const key = "maryam.session";
let session;
try {
  session = JSON.parse(
    sessionStorage.getItem(key) || localStorage.getItem(key) || "null",
  );
} catch {
  session = null;
}
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const useUser = () =>
  useSyncExternalStore(subscribe, () => session?.user);
function store(data, remember) {
  session = data
    ? {
        token: data.token,
        refreshToken: data.refreshToken,
        user: data.user,
        remember,
      }
    : null;
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
  if (session)
    (remember ? localStorage : sessionStorage).setItem(
      key,
      JSON.stringify(session),
    );
  listeners.forEach((fn) => fn());
}
let refreshing;
export async function api(
  path,
  method = "GET",
  data,
  extra = {},
  retry = true,
) {
  const current = session;
  const form = data instanceof FormData;
  const res = await fetch(root + path, {
    method,
    headers: {
      ...(!form && data ? { "Content-Type": "application/json" } : {}),
      ...(current?.token ? { Authorization: "Bearer " + current.token } : {}),
      ...extra,
    },
    body: form ? data : JSON.stringify(data),
  });
  const out = await res.json().catch(() => null);
  if (
    res.status === 401 &&
    current &&
    retry &&
    !["/auth/login", "/auth/register", "/auth/refresh"].includes(path)
  ) {
    if (current === session) {
      refreshing ??= api(
        "/auth/refresh",
        "POST",
        { refreshToken: current.refreshToken },
        {},
        false,
      )
        .then((next) => {
          if (session === current) store(next, current.remember);
        })
        .catch((e) => {
          if (session === current && e.status === 401) store(null);
          throw e;
        })
        .finally(() => {
          refreshing = null;
        });
      await refreshing;
    }
    if (session?.user._id === current.user._id)
      return api(path, method, data, extra, false);
  }
  if (!res.ok || !out?.success)
    throw Object.assign(
      new Error(
        out?.errors?.[0]?.message ||
          out?.message ||
          "Store service unavailable. Please try again.",
      ),
      { status: res.status },
    );
  return out;
}
export async function signIn(path, values, remember = false) {
  const data = await api("/auth/" + path, "POST", values);
  store(data, remember);
  return data.user;
}
export async function logout() {
  try {
    await api("/auth/logout", "POST");
  } finally {
    store(null);
    location.assign("/");
  }
}
export async function pages(path) {
  const url = path + (path.includes("?") ? "&" : "?") + "limit=100&page=";
  const first = await api(url + 1);
  const list = first.data;
  for (let page = 2; page <= first.totalPages; page++)
    list.push(...(await api(url + page)).data);
  return list;
}
export const imageUrl = (url) =>
  url?.startsWith("/uploads/")
    ? root.replace(/\/api(?:\/v1)?$/, "") + url
    : url;
export const linesFor = (items) =>
  items.map((i) => ({
    product: i.productId,
    quantity: i.qty,
    color: i.color,
    size: i.size,
  }));
export function adapt(p) {
  const sizes = p.sizes?.length ? p.sizes : [""],
    colors = p.colors?.length ? p.colors : [""];
  const sale = p.regularPrice > p.price;
  return {
    ...p,
    id: p._id,
    gender: p.gender[0].toUpperCase() + p.gender.slice(1),
    regularPrice: sale ? p.regularPrice : p.price,
    salePrice: sale ? p.price : null,
    images: p.images?.length ? p.images.map(imageUrl) : ["/logo.gif"],
    variants: p.variants?.length
      ? p.variants
      : sizes.flatMap((size) =>
          colors.map((color) => ({ size, color, stock: p.stock })),
        ),
    rating: p.rating || 0,
    reviews: p.reviews || 0,
    sold: p.sold || 0,
    addedDaysAgo: Math.floor((Date.now() - new Date(p.createdAt)) / 86400000),
    sub: "",
  };
}
