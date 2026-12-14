import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import AbandonedCheckout from "@/lib/models/AbandonedCheckout";
import { getAbandonedList } from "@/lib/abandoned";

export async function GET() {
  const guard = await requireAdmin("orders");
  if (guard) return guard;
  await connectDB();
  const entries = await getAbandonedList();
  return NextResponse.json({ entries });
}

// Update follow-up status / note of a draft
export async function PATCH(req) {
  const guard = await requireAdmin("orders");
  if (guard) return guard;
  await adminLog(req, "orders");
  await connectDB();
  const { id, followUpStatus, adminNote } = await req.json();
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const set = {};
  if (["new", "called", "no_answer", "will_order", "not_interested"].includes(followUpStatus)) {
    set.followUpStatus = followUpStatus;
  }
  if (typeof adminNote === "string") set.adminNote = adminNote.slice(0, 500);
  await AbandonedCheckout.updateOne({ _id: id }, { $set: set });
  return NextResponse.json({ ok: true });
}

// Remove an entry from the list (?id=...&source=draft|order)
export async function DELETE(req) {
  const guard = await requireAdmin("orders");
  if (guard) return guard;
  await adminLog(req, "orders");
  await connectDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const source = searchParams.get("source");
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  if (source === "order") {
    // old pending order: mark abandoned/dismissed instead of deleting the order
    await Order.updateOne({ _id: id, status: "pending_payment" }, { $set: { status: "abandoned" } });
  } else {
    await AbandonedCheckout.deleteOne({ _id: id });
  }
  return NextResponse.json({ ok: true });
}
