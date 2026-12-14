// Product customization + quantity helpers. Pure functions: used by the
// storefront (live price preview) AND by the server (authoritative check -
// the server never trusts prices sent by the browser).

export const FIELD_TYPES = [
  { value: "text", label: "Short text (name, message)" },
  { value: "textarea", label: "Long text (instructions)" },
  { value: "select", label: "Choose one (dropdown / swatches)" },
  { value: "multiselect", label: "Choose many (add-ons)" },
  { value: "image", label: "Customer uploads photo / logo" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
];

export const UNIT_OPTIONS = ["pcs", "kg", "g", "litre", "ml", "box", "packet", "dozen", "pair", "set", "meter", "carton", "bag"];
export const DECIMAL_UNITS = ["kg", "g", "litre", "ml", "meter"];

export const roundQty = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
export const fmtQty = (n) => String(roundQty(n));

// same product + same customization => same cart line (qty is merged)
export function customKey(custom) {
  return (custom || [])
    .map((c) => `${c.key}=${Array.isArray(c.value) ? c.value.join("+") : c.value}`)
    .sort()
    .join("|");
}
export const makeLineId = (productId, custom) => `${productId}#${customKey(custom)}`;

// extra money added by customization for a line of `qty` units
export function customExtra(custom, qty) {
  let perUnit = 0, flat = 0;
  for (const c of custom || []) {
    if (c.priceMode === "flat") flat += Number(c.priceAdd) || 0;
    else perUnit += Number(c.priceAdd) || 0;
  }
  return { perUnit, flat, total: +(perUnit * qty + flat).toFixed(2) };
}

const MEDIA_RE = /^\/api\/media\/[a-f0-9]{24}$/;

// Validate what the customer chose against the product's definition.
// Returns { entries, perUnit, flat, error }.
export function resolveCustomization(product, submitted, opts = {}) {
  const out = { entries: [], perUnit: 0, flat: 0, error: "" };
  const cfg = product?.customization;
  if (!cfg?.enabled) return out;
  const given = new Map((Array.isArray(submitted) ? submitted : []).map((s) => [String(s?.key), s?.value]));

  for (const f of cfg.fields || []) {
    let v = given.get(String(f.key));
    const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (f.required && !opts.lenient) { out.error = `"${f.label}" bharna / chunna zaroori hai.`; return out; }
      continue;
    }
    let display = "";
    let add = 0;
    let mode = f.priceMode === "flat" ? "flat" : "per_unit";

    if (f.type === "select") {
      const opt = (f.options || []).find((o) => o.label === String(v));
      if (!opt) { out.error = `"${f.label}" ka option galat hai.`; return out; }
      display = opt.label; add = opt.priceAdd || 0;
    } else if (f.type === "multiselect") {
      const arr = (Array.isArray(v) ? v : [v]).map(String);
      const opts = arr.map((l) => (f.options || []).find((o) => o.label === l));
      if (opts.some((o) => !o)) { out.error = `"${f.label}" ka option galat hai.`; return out; }
      if (f.maxSelect && arr.length > f.maxSelect) { out.error = `"${f.label}" me max ${f.maxSelect} option chun sakte hain.`; return out; }
      display = arr.join(", "); add = opts.reduce((s, o) => s + (o.priceAdd || 0), 0); v = arr;
    } else if (f.type === "image") {
      if (!MEDIA_RE.test(String(v))) { out.error = `"${f.label}": file upload sahi se nahi hui.`; return out; }
      display = "Uploaded file"; add = f.priceAdd || 0;
    } else if (f.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n)) { out.error = `"${f.label}" me number daalein.`; return out; }
      display = String(n); add = f.priceAdd || 0; v = String(n);
    } else {
      const max = f.maxLength || (f.type === "textarea" ? 1000 : 150);
      display = String(v).trim().slice(0, max); v = display; add = f.priceAdd || 0;
    }
    if (f.type === "select" || f.type === "multiselect") {
      // option-level price: each option decides its own mode if set
      const optModes = (f.type === "select" ? [f.options.find((o) => o.label === String(v))] : (f.options || []).filter((o) => v.includes(o.label)));
      if (optModes.some((o) => o?.priceMode === "flat")) mode = "flat";
    }
    out.entries.push({
      key: String(f.key), label: f.label, type: f.type,
      value: Array.isArray(v) ? v.join(", ") : String(v), display,
      priceAdd: +Number(add).toFixed(2), priceMode: mode,
    });
    if (mode === "flat") out.flat += add; else out.perUnit += add;
  }
  out.perUnit = +out.perUnit.toFixed(2);
  out.flat = +out.flat.toFixed(2);
  return out;
}
