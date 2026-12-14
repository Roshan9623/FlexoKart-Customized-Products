import mongoose from "mongoose";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import Product from "@/lib/models/Product";
import Order from "@/lib/models/Order";
import User from "@/lib/models/User";
import Coupon from "@/lib/models/Coupon";
import Review from "@/lib/models/Review";
import Quote from "@/lib/models/Quote";
import AbandonedCheckout from "@/lib/models/AbandonedCheckout";
import ProductRequest from "@/lib/models/ProductRequest";
import Feedback from "@/lib/models/Feedback";
import Settings from "@/lib/models/Settings";

// collection key -> { model, upsertKey }. upsertKey = unique business field used
// to update existing rows on import (instead of creating duplicates).
export const COLLECTIONS = {
  products: { model: Product, key: "slug", label: "Products" },
  orders: { model: Order, key: "orderNumber", label: "Orders" },
  customers: { model: User, key: "phone", label: "Customers" },
  coupons: { model: Coupon, key: "code", label: "Coupons" },
  reviews: { model: Review, key: null, label: "Reviews" },
  quotes: { model: Quote, key: null, label: "Quote Requests" },
  abandoned: { model: AbandonedCheckout, key: "sessionId", label: "Abandoned Checkouts" },
  requests: { model: ProductRequest, key: null, label: "Product Requests" },
  feedback: { model: Feedback, key: null, label: "Feedback" },
  settings: { model: Settings, key: "key", label: "Site Settings" },
};

const SECRET_PATHS = ["googleDrive"];

export async function fetchRows(name) {
  const c = COLLECTIONS[name];
  let q = c.model.find({});
  if (name === "products") q = q.select("+costPrice");
  let rows = await q.lean();
  rows = JSON.parse(JSON.stringify(rows)); // ObjectId/Date -> strings
  return rows.map((r) => {
    delete r.__v;
    if (name === "settings") SECRET_PATHS.forEach((p) => delete r[p]);
    return r;
  });
}

const cellStr = (v) => (v !== null && typeof v === "object" ? JSON.stringify(v) : v ?? "");

export function rowsToTable(rows) {
  const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return { headers, data: rows.map((r) => headers.map((h) => cellStr(r[h]))) };
}

export async function toXlsxBuffer(sheets) {
  const wb = new ExcelJS.Workbook();
  for (const [name, rows] of Object.entries(sheets)) {
    const ws = wb.addWorksheet(name.slice(0, 31));
    const { headers, data } = rowsToTable(rows);
    ws.addRow(headers);
    ws.getRow(1).font = { bold: true };
    data.forEach((d) => ws.addRow(d));
    ws.columns.forEach((col) => (col.width = 22));
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function toCsv(rows) {
  const { headers, data } = rowsToTable(rows);
  return Papa.unparse({ fields: headers, data });
}

function cleanRow(raw) {
  const out = {};
  for (const [k, v0] of Object.entries(raw)) {
    let v = v0;
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date)) {
      v = v.text ?? v.result ?? (v.richText ? v.richText.map((t) => t.text).join("") : JSON.stringify(v));
    }
    if (v === "" || v === null || v === undefined) continue;
    if (typeof v === "string") {
      const t = v.trim();
      if ((t.startsWith("{") && t.endsWith("}")) || (t.startsWith("[") && t.endsWith("]"))) {
        try { v = JSON.parse(t); } catch {}
      }
    }
    out[k] = v;
  }
  delete out.__v;
  return out;
}

export async function parseUpload(file) {
  const name = (file.name || "").toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  if (name.endsWith(".json")) {
    const j = JSON.parse(buf.toString("utf8"));
    return Array.isArray(j) ? { rows: j } : { sheets: j };
  }
  if (name.endsWith(".csv")) {
    const p = Papa.parse(buf.toString("utf8"), { header: true, skipEmptyLines: true });
    return { rows: p.data };
  }
  if (name.endsWith(".xlsx")) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const sheets = {};
    wb.eachSheet((ws) => {
      const rows = [];
      let headers = [];
      ws.eachRow((row, i) => {
        const vals = row.values.slice(1);
        if (i === 1) headers = vals.map((h) => String(h ?? ""));
        else {
          const o = {};
          headers.forEach((h, idx) => { if (h) o[h] = vals[idx]; });
          rows.push(o);
        }
      });
      sheets[ws.name] = rows;
    });
    const names = Object.keys(sheets);
    return names.length === 1 ? { rows: sheets[names[0]] } : { sheets };
  }
  throw new Error("Sirf .json, .csv ya .xlsx file chalegi.");
}

export async function importRows(name, rawRows) {
  const c = COLLECTIONS[name];
  const res = { added: 0, updated: 0, failed: 0, errors: [] };
  for (const raw of rawRows) {
    try {
      const doc = cleanRow(raw);
      if (name === "settings") SECRET_PATHS.forEach((p) => delete doc[p]);
      const id = doc._id && mongoose.isValidObjectId(doc._id) ? doc._id : null;
      delete doc._id;
      let filter = null;
      if (id) filter = { _id: id };
      else if (c.key && doc[c.key]) filter = { [c.key]: doc[c.key] };

      if (filter) {
        const r = await c.model.findOneAndUpdate(filter, { $set: doc }, { upsert: true, new: true, includeResultMetadata: true });
        r.lastErrorObject?.updatedExisting ? res.updated++ : res.added++;
      } else {
        await c.model.create(doc);
        res.added++;
      }
    } catch (e) {
      res.failed++;
      if (res.errors.length < 5) res.errors.push(e.message.slice(0, 160));
    }
  }
  return res;
}
