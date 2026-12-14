import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Translation from "@/lib/models/Translation";
import { getLanguageBundle } from "@/lib/i18nService";

export async function GET() {
  const guard = await requireAdmin("settings");
  if (guard) return guard;
  await connectDB();
  await getLanguageBundle(); // ensures defaults are seeded
  const translations = await Translation.find().sort({ group: 1, key: 1 }).lean();
  return NextResponse.json({
    translations: translations.map((t) => ({
      ...t,
      values: Object.fromEntries(t.values instanceof Map ? t.values : Object.entries(t.values || {})),
    })),
  });
}

// Update (or create) the values for one translation key.
// Body: { key, group, values: { en: "...", hi: "...", fr: "..." } }
export async function PUT(req) {
  const guard = await requireAdmin("settings");
  if (guard) return guard;
  await adminLog(req, "settings");
  await connectDB();
  const { key, group, values } = await req.json();
  if (!key) return NextResponse.json({ error: "Key zaroori hai." }, { status: 400 });

  const translation = await Translation.findOneAndUpdate(
    { key },
    { key, group: group || "general", values },
    { new: true, upsert: true }
  );
  return NextResponse.json({ translation });
}
