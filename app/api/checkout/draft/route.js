import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { sanitizeDraft, hasAnyDetail, saveDraft } from "@/lib/abandoned";

// Called automatically from the checkout page while the customer is typing
// (and via sendBeacon when they close the tab). This is what feeds
// Admin > Abandoned Checkouts. It never creates a real order.
export async function POST(req) {
  try {
    const body = await req.json();
    await connectDB();
    const fields = await sanitizeDraft(body);
    if (!hasAnyDetail(fields) || fields.items.length === 0) {
      return NextResponse.json({ ok: true, saved: false });
    }
    await saveDraft(body.sessionId, fields);
    return NextResponse.json({ ok: true, saved: true });
  } catch {
    // tracking must never break the customer's checkout
    return NextResponse.json({ ok: false });
  }
}
