import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Quote from "@/lib/models/Quote";

export async function PATCH(req, { params }) {
  const guard = await requireAdmin("quotes");
  if (guard) return guard;
  await adminLog(req, "quotes");
  await connectDB();
  const { id } = await params;
  const b = await req.json();
  const set = {};
  if (["new", "contacted", "quoted", "won", "lost"].includes(b.status)) set.status = b.status;
  if (typeof b.adminNote === "string") set.adminNote = b.adminNote.slice(0, 800);
  if (typeof b.quotedPrice === "string") set.quotedPrice = b.quotedPrice.slice(0, 100);
  await Quote.updateOne({ _id: id }, { $set: set });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const guard = await requireAdmin("quotes");
  if (guard) return guard;
  await adminLog(req, "quotes");
  await connectDB();
  const { id } = await params;
  await Quote.deleteOne({ _id: id });
  return NextResponse.json({ ok: true });
}
