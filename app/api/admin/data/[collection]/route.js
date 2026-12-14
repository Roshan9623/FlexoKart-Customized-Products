import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import { COLLECTIONS, fetchRows, toCsv, toXlsxBuffer, parseUpload, importRows } from "@/lib/dataIO";

export const maxDuration = 60;

// GET /api/admin/data/products?format=xlsx|csv|json   (collection "all" = everything)
export async function GET(req, { params }) {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await connectDB();
  const { collection } = await params;
  const format = new URL(req.url).searchParams.get("format") || "json";
  const stamp = new Date().toISOString().slice(0, 10);

  if (collection === "all") {
    const all = {};
    for (const k of Object.keys(COLLECTIONS)) all[k] = await fetchRows(k);
    if (format === "xlsx") {
      const buf = await toXlsxBuffer(all);
      return new Response(buf, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="flexokart-full-backup-${stamp}.xlsx"` } });
    }
    return new Response(JSON.stringify(all, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="flexokart-full-backup-${stamp}.json"` } });
  }

  if (!COLLECTIONS[collection]) return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
  const rows = await fetchRows(collection);
  const base = `flexokart-${collection}-${stamp}`;
  if (format === "xlsx") {
    const buf = await toXlsxBuffer({ [collection]: rows });
    return new Response(buf, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${base}.xlsx"` } });
  }
  if (format === "csv") {
    return new Response("\ufeff" + toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${base}.csv"` } });
  }
  return new Response(JSON.stringify(rows, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${base}.json"` } });
}

// POST multipart form: file=<json|csv|xlsx>
export async function POST(req, { params }) {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await adminLog(req, "data");
  await connectDB();
  const { collection } = await params;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file) return NextResponse.json({ error: "File nahi mili." }, { status: 400 });
    const parsed = await parseUpload(file);

    const result = {};
    if (collection === "all" || parsed.sheets) {
      const sheets = parsed.sheets || {};
      for (const [name, rows] of Object.entries(sheets)) {
        if (COLLECTIONS[name] && Array.isArray(rows)) result[name] = await importRows(name, rows);
      }
      if (!Object.keys(result).length) return NextResponse.json({ error: "File me koi pehchani hui collection nahi mili." }, { status: 400 });
    } else {
      if (!COLLECTIONS[collection]) return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
      result[collection] = await importRows(collection, parsed.rows || []);
    }
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
