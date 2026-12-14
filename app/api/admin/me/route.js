import { NextResponse } from "next/server";
import { getAdminFromCookies } from "@/lib/auth";
import { requireAdmin } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Staff from "@/lib/models/Staff";
import { ALL_KEYS } from "@/lib/permissions";

export async function GET() {
  const guard = await requireAdmin();
  if (guard) return guard;
  const admin = await getAdminFromCookies();
  let perms = admin.owner ? ALL_KEYS : admin.perms || [];
  if (admin.staffId) {
    await connectDB();
    const st = await Staff.findById(admin.staffId).select("perms").lean();
    perms = st?.perms || [];
  }
  return NextResponse.json({ name: admin.name || "Owner", email: admin.email, owner: !!admin.owner, perms });
}
