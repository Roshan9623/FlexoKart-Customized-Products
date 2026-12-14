import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Language from "@/lib/models/Language";
import { getLanguageBundle } from "@/lib/i18nService";

export async function GET() {
  const guard = await requireAdmin("settings");
  if (guard) return guard;
  await connectDB();
  await getLanguageBundle(); // ensures defaults are seeded
  const languages = await Language.find().sort({ isDefault: -1, name: 1 }).lean();
  return NextResponse.json({ languages });
}

export async function POST(req) {
  const guard = await requireAdmin("settings");
  if (guard) return guard;
  await adminLog(req, "settings");
  await connectDB();
  const { code, name, nativeName } = await req.json();
  if (!code || !name) {
    return NextResponse.json({ error: "Language code aur name zaroori hai." }, { status: 400 });
  }
  const existing = await Language.findOne({ code: code.toLowerCase() });
  if (existing) {
    return NextResponse.json({ error: "Ye language code pehle se maujood hai." }, { status: 409 });
  }
  const language = await Language.create({ code: code.toLowerCase(), name, nativeName });
  return NextResponse.json({ language });
}
