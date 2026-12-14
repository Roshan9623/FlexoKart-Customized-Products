import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import ProductRequest from "@/lib/models/ProductRequest";

export async function PUT(req, { params }) {
  const guard = await requireAdmin("reviews");
  if (guard) return guard;
  await adminLog(req, "reviews");
  await connectDB();
  const { id } = await params;
  const body = await req.json();
  const request = await ProductRequest.findByIdAndUpdate(id, body, { new: true });
  return NextResponse.json({ request });
}
