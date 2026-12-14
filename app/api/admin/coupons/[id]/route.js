import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Coupon from "@/lib/models/Coupon";

export async function PUT(req, { params }) {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await adminLog(req, "marketing");
  await connectDB();
  const { id } = await params;
  const body = await req.json();
  const coupon = await Coupon.findByIdAndUpdate(id, body, { new: true });
  return NextResponse.json({ coupon });
}

export async function DELETE(req, { params }) {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await adminLog(req, "marketing");
  await connectDB();
  const { id } = await params;
  await Coupon.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
