import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Media from "@/lib/models/Media";
import Product from "@/lib/models/Product";
import Settings from "@/lib/models/Settings";
import Visit from "@/lib/models/Visit";
import Order from "@/lib/models/Order";

const LIMIT_MB = Number(process.env.STORAGE_LIMIT_MB) || 512; // Atlas free (M0) = 512 MB

export async function GET() {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await connectDB();
  const db = mongoose.connection.db;

  let stats = {};
  try { stats = await db.command({ dbStats: 1, scale: 1 }); } catch {}

  // per-collection usage
  const collections = [];
  try {
    const list = await db.listCollections().toArray();
    for (const c of list) {
      try {
        const cs = await db.command({ collStats: c.name });
        collections.push({ name: c.name, count: cs.count || 0, bytes: (cs.storageSize || 0) + (cs.totalIndexSize || 0), dataBytes: cs.size || 0 });
      } catch {
        collections.push({ name: c.name, count: 0, bytes: 0, dataBytes: 0 });
      }
    }
  } catch {}
  collections.sort((a, b) => b.bytes - a.bytes);

  // uploaded files, biggest first, with "where is it used"
  const files = await Media.aggregate([
    { $project: { fileName: 1, mimeType: 1, createdAt: 1, size: { $binarySize: "$data" } } },
    { $sort: { size: -1 } },
    { $limit: 300 },
  ]);

  const settingsStr = JSON.stringify(await Settings.findOne({ key: "main" }).lean());
  const prods = await Product.find({}).select("title images description digitalFileUrl").lean();
  const usage = {};
  const mark = (id, label) => { (usage[id] ||= new Set()).add(label); };
  const re = /\/api\/media\/([a-f0-9]{24})/g;
  let m;
  while ((m = re.exec(settingsStr))) mark(m[1], "Site settings (logo/slider/category)");
  for (const p of prods) {
    const hay = `${(p.images || []).join(" ")} ${p.description || ""} ${p.digitalFileUrl || ""}`;
    const r2 = /\/api\/media\/([a-f0-9]{24})/g;
    let mm;
    while ((mm = r2.exec(hay))) mark(mm[1], `Product: ${p.title}`);
  }

  // customer-uploaded design files attached to orders must never look "unused"
  const ordersWithFiles = await Order.find({ "items.custom.type": "image" }).select("orderNumber items.custom").lean();
  for (const o of ordersWithFiles)
    for (const it of o.items || [])
      for (const c of it.custom || [])
        if (c.type === "image") { const mm = /\/api\/media\/([a-f0-9]{24})/.exec(c.value || ""); if (mm) mark(mm[1], `Order #${o.orderNumber} (customer file)`); }

  const mediaBytes = files.reduce((s, f) => s + f.size, 0);
  const out = files.map((f) => ({
    id: String(f._id),
    name: f.fileName,
    type: f.mimeType,
    size: f.size,
    createdAt: f.createdAt,
    usedBy: [...(usage[String(f._id)] || [])].slice(0, 3),
  }));

  const used = (stats.storageSize || 0) + (stats.indexSize || 0);
  return NextResponse.json({
    limitBytes: LIMIT_MB * 1024 * 1024,
    usedBytes: used,
    dataBytes: stats.dataSize || 0,
    mediaBytes,
    collections,
    files: out,
    visitCount: await Visit.estimatedDocumentCount(),
  });
}

export async function DELETE(req) {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await adminLog(req, "data");
  await connectDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  await Media.deleteOne({ _id: id });
  return NextResponse.json({ ok: true });
}

// POST { action: "delete_unused" | "purge_visits", days }
export async function POST(req) {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await adminLog(req, "data");
  await connectDB();
  const { action, days } = await req.json();

  if (action === "purge_visits") {
    const cutoff = new Date(Date.now() - Math.max(1, Number(days) || 30) * 86400000);
    const r = await Visit.deleteMany({ createdAt: { $lt: cutoff } });
    return NextResponse.json({ ok: true, deleted: r.deletedCount });
  }

  if (action === "delete_unused") {
    const settingsStr = JSON.stringify(await Settings.findOne({ key: "main" }).lean());
    const prods = await Product.find({}).select("images description digitalFileUrl").lean();
    const usedIds = new Set();
    const re = /\/api\/media\/([a-f0-9]{24})/g;
    const scan = (str) => { let m; const r = new RegExp(re); while ((m = r.exec(str))) usedIds.add(m[1]); };
    scan(settingsStr);
    for (const p of prods) scan(`${(p.images || []).join(" ")} ${p.description || ""} ${p.digitalFileUrl || ""}`);
    const oFiles = await Order.find({ "items.custom.type": "image" }).select("items.custom").lean();
    for (const o of oFiles) for (const it of o.items || []) for (const c of it.custom || []) scan(c.value || "");
    const all = await Media.find({}).select("_id").lean();
    const unused = all.filter((x) => !usedIds.has(String(x._id))).map((x) => x._id);
    const r = unused.length ? await Media.deleteMany({ _id: { $in: unused } }) : { deletedCount: 0 };
    return NextResponse.json({ ok: true, deleted: r.deletedCount });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
