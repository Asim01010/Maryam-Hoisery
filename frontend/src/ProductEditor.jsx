import { useState } from "react";
import { api } from "./shop";

export default function ProductEditor({ product: p, onClose, onSave }) {
  const [variants, setVariants] = useState(p.variants || []),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(p._id);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    fail("");
    const {
      upload,
      images,
      price,
      regularPrice,
      stock,
      sizes,
      colors,
      ...values
    } = Object.fromEntries(new FormData(e.currentTarget));
    const split = (str) =>
      str
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    try {
      if (regularPrice && Number(regularPrice) <= Number(price))
        throw Error("Original price must exceed the selling price.");
      const data = {
        ...values,
        price: Number(price),
        regularPrice: regularPrice ? Number(regularPrice) : null,
        images: images
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean),
        ...(variants.length
          ? {
              variants: variants.map(({ sku, size, color, stock }) => ({
                sku,
                size,
                color,
                stock: Number(stock),
              })),
            }
          : {
              stock: Number(stock),
              sizes: split(sizes),
              colors: split(colors),
            }),
      };
      const result = await api(
        saved ? "/products/" + saved : "/products",
        saved ? "PUT" : "POST",
        data,
      );
      setSaved(result.data._id);
      if (upload?.size) {
        const body = new FormData();
        body.append("image", upload);
        try {
          await api("/products/" + result.data._id + "/image", "POST", body);
        } catch (err) {
          throw Error("Product saved. Image upload failed. " + err.message);
        }
      }
      onSave();
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="fixed inset-0 bg-black/50 z-[80] flex justify-end">
      <form
        role="dialog"
        aria-label="Product editor"
        onSubmit={submit}
        className="bg-white p-6 sm:p-9 w-full max-w-2xl overflow-auto"
      >
        <div className="flex justify-between mb-5">
          <h2>{saved ? "Edit product" : "Add product"}</h2>
          <button type="button" onClick={onClose} disabled={busy}>
            Close
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            ["name", "Product name"],
            ["category", "Category"],
            ["price", "Selling price (PKR)"],
            ["regularPrice", "Original price (optional)"],
            ["brand", "Brand"],
            ["fabric", "Fabric"],
          ].map(([name, label], i) => (
            <label key={name}>
              {label}
              <input
                name={name}
                required={i < 3}
                defaultValue={p[name] ?? ""}
                type={[2, 3].includes(i) ? "number" : "text"}
                min="0"
                step="0.01"
              />
            </label>
          ))}
          <label>
            Department
            <select name="gender" defaultValue={p.gender || "unisex"}>
              {["women", "men", "unisex", "kids"].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          {!variants.length && (
            <>
              <label>
                Stock
                <input
                  type="number"
                  required
                  min="0"
                  name="stock"
                  defaultValue={p.stock ?? 0}
                />
              </label>
              <label>
                Sizes, comma separated
                <input name="sizes" defaultValue={p.sizes?.join(", ")} />
              </label>
              <label>
                Colors, comma separated
                <input name="colors" defaultValue={p.colors?.join(", ")} />
              </label>
            </>
          )}
        </div>
        <div className="my-4">
          {variants.map((v, i) => (
            <div className="grid grid-cols-4 gap-2 mb-2" key={i}>
              {["sku", "size", "color", "stock"].map((field) => (
                <label key={field}>
                  {field}
                  <input
                    value={v[field]}
                    type={field === "stock" ? "number" : "text"}
                    min="0"
                    required={field === "stock" || field === "sku"}
                    readOnly={!!saved && field !== "stock"}
                    onChange={(e) =>
                      setVariants(
                        variants.map((x, j) =>
                          i === j ? { ...x, [field]: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
          ))}
          {!saved && (
            <>
              <button
                type="button"
                onClick={() =>
                  setVariants([
                    ...variants,
                    { sku: "", size: "", color: "", stock: 0 },
                  ])
                }
              >
                + Add size/color variant
              </button>
              {variants.length > 0 && (
                <button
                  type="button"
                  onClick={() => setVariants(variants.slice(0, -1))}
                >
                  Remove last
                </button>
              )}
            </>
          )}
        </div>
        <label>
          Description
          <textarea rows="3" name="description" defaultValue={p.description} />
        </label>
        <label>
          Image URLs (one HTTPS URL per line)
          <textarea name="images" defaultValue={p.images?.join("\n")} />
        </label>
        <label>
          Upload photo (JPG, PNG or WebP up to 2 MB)
          <input
            name="upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
        {error && (
          <p role="alert" className="text-red-700 my-3">
            {error}
          </p>
        )}
        <button className="primary w-full mt-5" disabled={busy}>
          {busy ? "Saving..." : "Save product"}
        </button>
      </form>
    </div>
  );
}
