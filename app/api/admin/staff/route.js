import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { getAdminFromCookies } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Staff from "@/lib/models/Staff";
import { ALL_KEYS } from "@/lib/permissions";

// Only the OWNER (ADMIN_EMAIL login) can manage staff.
async function ownerOnly() {
  const guard = await requireAdmin();
  if (guard) return guard;
  const a = await getAdminFromCookies();
  if (!a?.owner) return NextResponse.json({ error: "Sirf owner staff manage kar sakta hai." }, { status: 403 });
  return null;
}

export async function GET() {
  const g = await ownerOnly();
  if (g) return g;
  await connectDB();
  const staff = await Staff.find().select("-passwordHash").sort({ createdAt: -1 }).lean();
  return NextResponse.json({ staff });
}

export async function POST(req) {
  const g = await ownerOnly();
  if (g) return g;
  await adminLog(req, "staff");
  await connectDB();
  const b = await req.json();
  const email = String(b.email || "").toLowerCase().trim();
  if (!b.name || !email || String(b.password || "").length < 6) {
    return NextResponse.json({ error: "Naam, email aur kam se kam 6 character ka password zaroori hai." }, { status: 400 });
  }
  if (await Staff.findOne({ email })) return NextResponse.json({ error: "Is email ka staff pehle se hai." }, { status: 409 });
  const perms = (b.perms || []).filter((k) => ALL_KEYS.includes(k));
  const st = await Staff.create({ name: b.name, email, passwordHash: await bcrypt.hash(b.password, 10), perms });
  return NextResponse.json({ ok: true, id: st._id });
}
