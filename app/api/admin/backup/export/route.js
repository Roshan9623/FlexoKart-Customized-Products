import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import ExportLog from "@/lib/models/ExportLog";
import { runBackupExport } from "@/lib/backupService";

// Manual "Export Now" button + view history
export async function GET() {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await connectDB();
  const logs = await ExportLog.find().sort({ createdAt: -1 }).limit(20).lean();
  return NextResponse.json({ logs });
}

export async function POST() {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  try {
    const log = await runBackupExport({ triggeredBy: "manual" });
    return NextResponse.json({ ok: true, log });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
