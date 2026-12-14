import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { getAdminFromCookies } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Staff from "@/lib/models/Staff";
import { ALL_KEYS } from "@/lib/permissions";

async function ownerOnly() {
  const guard = await requireAdmin();
  if (guard) return guard;
  const a = await getAdminFromCookies();
  if (!a?.owner) return NextResponse.json({ error: "Sirf owner staff manage kar sakta hai." }, { status: 403 });
  return null;
}

export async function PUT(req, { params }) {
  const g = await ownerOnly();
  if (g) return g;
  await adminLog(req, "staff");
  await connectDB();
  const { id } = await params;
  const b = await req.json();
  const set = {};
  if (typeof b.name === "string") set.name = b.name;
  if (typeof b.active === "boolean") set.active = b.active;
  if (Array.isArray(b.perms)) set.perms = b.perms.filter((k) => ALL_KEYS.includes(k));
  if (b.password) {
    if (String(b.password).length < 6) return NextResponse.json({ error: "Password kam se kam 6 character ka ho." }, { status: 400 });
    set.passwordHash = await bcrypt.hash(b.password, 10);
  }
  await Staff.updateOne({ _id: id }, { $set: set });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const g = await ownerOnly();
  if (g) return g;
  await adminLog(req, "staff");
  await connectDB();
  const { id } = await params;
  await Staff.deleteOne({ _id: id });
  return NextResponse.json({ ok: true });
}
