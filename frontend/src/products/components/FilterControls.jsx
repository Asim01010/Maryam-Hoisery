// Reusable filter building blocks
import { useState } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Check, Star } from "lucide-react";
import { formatPKR } from "../utils/formatPKR";

export const FilterSection = ({ title, count = 0, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-200 py-5">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="w-full flex items-center justify-between text-left">
        <span className="font-semibold text-gray-900">
          {title}
          {count > 0 && <span className="ml-2 px-1.5 py-0.5 text-xs bg-[#48CAB2] text-white rounded-full">{count}</span>}
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <Motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="pt-4">{children}</div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Box = ({ checked, round }) => (
  <span className={`w-4 h-4 shrink-0 border flex items-center justify-center transition-colors ${round ? "rounded-full" : ""} ${
    checked ? "bg-[#48CAB2] border-[#48CAB2]" : "border-gray-400 group-hover:border-[#48CAB2]"}`}>
    {checked && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
  </span>
);

// Multi-select checkbox list. options: string[] ; renderLabel optional
export const CheckList = ({ options, selected, onToggle, renderLabel, scroll }) => (
  <ul className={`space-y-2.5 ${scroll ? "max-h-52 overflow-y-auto pr-1" : ""}`}>
    {options.map((o) => (
      <li key={o}>
        <label className="group flex items-center gap-3 cursor-pointer text-sm text-gray-700 hover:text-black">
          <input type="checkbox" className="sr-only" checked={selected.includes(o)} onChange={() => onToggle(o)} />
          <Box checked={selected.includes(o)} />
          {renderLabel ? renderLabel(o) : o}
        </label>
      </li>
    ))}
  </ul>
);

// Single-select (radio style) list. value 0 = none
export const RadioList = ({ options, value, onChange, renderLabel }) => (
  <ul className="space-y-2.5">
    {options.map((o) => (
      <li key={o}>
        <label className="group flex items-center gap-3 cursor-pointer text-sm text-gray-700 hover:text-black">
          <input type="radio" className="sr-only" checked={value === o} onChange={() => onChange(value === o ? 0 : o)}
            onClick={() => value === o && onChange(0)} />
          <Box checked={value === o} round />
          {renderLabel(o)}
        </label>
      </li>
    ))}
  </ul>
);

export const Stars = ({ value, className = "w-4 h-4" }) => (
  <span className="inline-flex">
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} className={`${className} ${i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
    ))}
  </span>
);

export const SizeGrid = ({ groups, selected, onToggle }) => (
  <div className="space-y-4">
    {groups.map((g) => (
      <div key={g.label}>
        <p className="text-xs text-gray-500 mb-2">{g.label}</p>
        <div className="flex flex-wrap gap-2">
          {g.sizes.map((s) => (
            <button key={s} type="button" onClick={() => onToggle(s)} aria-pressed={selected.includes(s)}
              className={`min-w-[2.75rem] px-3 py-2 text-sm border transition-colors duration-200 ${
                selected.includes(s) ? "bg-black text-white border-black" : "border-gray-300 text-gray-700 hover:border-black"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>
    ))}
  </div>
);

export const ColorSwatches = ({ colors, selected, onToggle }) => (
  <>
    <div className="grid grid-cols-6 gap-2.5">
      {colors.map((c) => {
        const on = selected.includes(c.name);
        return (
          <button key={c.name} type="button" title={c.name} aria-label={c.name} aria-pressed={on} onClick={() => onToggle(c.name)}
            className={`relative w-9 h-9 rounded-full border border-gray-300 transition-transform hover:scale-110 ${
              on ? "ring-2 ring-offset-2 ring-[#48CAB2]" : ""}`}
            style={{ background: c.hex }}>
            {on && <Check className={`absolute inset-0 m-auto w-4 h-4 ${["White", "Cream", "Yellow", "Beige"].includes(c.name) ? "text-black" : "text-white"}`} strokeWidth={3} />}
          </button>
        );
      })}
    </div>
    <p className="mt-3 text-xs text-gray-500 min-h-4">{selected.length ? selected.join(", ") : "Hover a swatch to see its name"}</p>
  </>
);

// Dual-range slider + min/max inputs + Apply / Reset
export const PriceRange = ({ max, applied, onApply }) => {
  const [lo, setLo] = useState(applied[0] ?? 0);
  const [hi, setHi] = useState(applied[1] ?? max);
  const [err, setErr] = useState("");
  const pct = (n) => (n / max) * 100;

  const apply = () => {
    const a = Number(lo), b = Number(hi);
    if (Number.isNaN(a) || Number.isNaN(b) || a < 0 || b < 0) return setErr("Prices can't be negative.");
    if (a > b) return setErr("Minimum can't be higher than maximum.");
    setErr(""); onApply([a === 0 ? null : a, b >= max ? null : b]);
  };
  const reset = () => { setLo(0); setHi(max); setErr(""); onApply([null, null]); };

  return (
    <div>
      <style>{`.dual{position:absolute;inset:0;width:100%;height:100%;appearance:none;background:none;pointer-events:none;margin:0}
      .dual::-webkit-slider-thumb{appearance:none;pointer-events:auto;width:18px;height:18px;border-radius:50%;background:#fff;border:2px solid #48CAB2;cursor:grab;box-shadow:0 1px 4px rgba(0,0,0,.25)}
      .dual::-moz-range-thumb{pointer-events:auto;width:16px;height:16px;border-radius:50%;background:#fff;border:2px solid #48CAB2;cursor:grab}`}</style>
      <div className="relative h-5 mb-5 mt-1">
        <div className="absolute top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 rounded" />
        <div className="absolute top-1/2 -translate-y-1/2 h-1 bg-[#48CAB2] rounded"
          style={{ left: `${pct(Math.min(lo, hi))}%`, right: `${100 - pct(Math.max(lo, hi))}%` }} />
        <input type="range" className="dual" min={0} max={max} step={100} value={lo} aria-label="Minimum price"
          onChange={(e) => setLo(Math.min(Number(e.target.value), hi))} />
        <input type="range" className="dual" min={0} max={max} step={100} value={hi} aria-label="Maximum price"
          onChange={(e) => setHi(Math.max(Number(e.target.value), lo))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[["Min (Rs.)", lo, setLo], ["Max (Rs.)", hi, setHi]].map(([label, val, set]) => (
          <label key={label} className="text-xs text-gray-500">
            {label}
            <input type="number" min={0} value={val} onChange={(e) => set(e.target.value === "" ? "" : Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 border border-gray-300 text-sm text-gray-900 outline-none focus:border-[#48CAB2] focus:ring-1 focus:ring-[#48CAB2]" />
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-500">{formatPKR(lo || 0)} – {formatPKR(hi === "" ? max : hi)}</p>
      {err && <p role="alert" className="mt-2 text-xs text-red-500">{err}</p>}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <button type="button" onClick={apply} className="py-2 text-sm font-medium bg-[#48CAB2] hover:bg-[#3da890] text-white transition-colors">Apply Price</button>
        <button type="button" onClick={reset} className="py-2 text-sm font-medium border border-black hover:bg-black hover:text-white transition-colors">Reset</button>
      </div>
    </div>
  );
};
