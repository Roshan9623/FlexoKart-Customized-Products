import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getOrCreateSettings } from "@/lib/settings";
import { runBackupExport } from "@/lib/backupService";

// Hit by Vercel Cron (see vercel.json) once a day. Only actually runs the
// export if the admin has enabled auto-export and enough days have passed.
export async function GET(req) {
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const settings = await getOrCreateSettings();
  if (!settings?.autoExport?.enabled) {
    return NextResponse.json({ skipped: true, reason: "Auto export off hai." });
  }
  const last = settings.autoExport.lastRunAt;
  const freq = settings.autoExport.frequencyDays || 2;
  const dueDate = last ? new Date(last.getTime() + freq * 24 * 60 * 60 * 1000) : new Date(0);
  if (new Date() < dueDate) {
    return NextResponse.json({ skipped: true, reason: "Abhi due nahi hai." });
  }

  try {
    const log = await runBackupExport({ triggeredBy: "auto" });
    return NextResponse.json({ ok: true, log });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
