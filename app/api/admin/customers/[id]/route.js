import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";

export async function PATCH(req, { params }) {
  const guard = await requireAdmin("customers");
  if (guard) return guard;
  await adminLog(req, "customers");
  await connectDB();
  const { id } = await params;
  const b = await req.json();
  const set = {};
  if (["approved", "pending", "rejected"].includes(b.approvalStatus)) set.approvalStatus = b.approvalStatus;
  for (const k of ["creditLimit", "creditUsed"]) if (b[k] !== undefined) set[k] = Math.max(0, Number(b[k]) || 0);
  for (const k of ["adminNote", "businessName"]) if (typeof b[k] === "string") set[k] = b[k].slice(0, 300);
  if (Array.isArray(b.tags)) set.tags = b.tags.map((t) => String(t).slice(0, 30)).slice(0, 10);
  await User.updateOne({ _id: id }, { $set: set });
  return NextResponse.json({ ok: true });
}
