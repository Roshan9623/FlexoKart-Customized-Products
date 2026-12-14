import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Language from "@/lib/models/Language";

export async function PUT(req, { params }) {
  const guard = await requireAdmin("settings");
  if (guard) return guard;
  await adminLog(req, "settings");
  await connectDB();
  const { id } = await params;
  const body = await req.json();

  const target = await Language.findById(id);
  if (target?.isDefault && body.active === false) {
    return NextResponse.json(
      { error: "Default language ko hidden nahi kar sakte. Pehle kisi aur language ko default banayein." },
      { status: 400 }
    );
  }

  // only one language can be default at a time
  if (body.isDefault) {
    await Language.updateMany({}, { isDefault: false });
  }

  const language = await Language.findByIdAndUpdate(id, body, { new: true });
  return NextResponse.json({ language });
}

export async function DELETE(req, { params }) {
  const guard = await requireAdmin("settings");
  if (guard) return guard;
  await adminLog(req, "settings");
  await connectDB();
  const { id } = await params;
  const language = await Language.findById(id);
  if (language?.isDefault) {
    return NextResponse.json({ error: "Default language delete nahi ho sakti." }, { status: 400 });
  }
  await Language.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
