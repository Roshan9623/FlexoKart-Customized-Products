import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import ActivityLog from "@/lib/models/ActivityLog";

export async function GET(req) {
  const guard = await requireAdmin("activity");
  if (guard) return guard;
  await connectDB();
  const sp = new URL(req.url).searchParams;
  const q = {};
  if (sp.get("area")) q.area = sp.get("area");
  if (sp.get("actor")) q.actorEmail = sp.get("actor");
  const logs = await ActivityLog.find(q).sort({ createdAt: -1 }).limit(500).lean();
  return NextResponse.json({ logs });
}

// delete logs older than N days
export async function DELETE(req) {
  const guard = await requireAdmin("activity");
  if (guard) return guard;
  await adminLog(req, "activity");
  await connectDB();
  const days = Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 90);
  const r = await ActivityLog.deleteMany({ createdAt: { $lt: new Date(Date.now() - days * 86400000) } });
  return NextResponse.json({ ok: true, deleted: r.deletedCount });
}
