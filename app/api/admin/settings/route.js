import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Settings from "@/lib/models/Settings";
import { getOrCreateSettings } from "@/lib/settings";
import { normalizePaymentOptions } from "@/lib/paymentRules";

export async function GET() {
  const guard = await requireAdmin(["settings", "content"]);
  if (guard) return guard;
  await connectDB();
  const settings = await getOrCreateSettings(false);
  return NextResponse.json({ settings });
}

export async function PUT(req) {
  const guard = await requireAdmin(["settings", "content"]);
  if (guard) return guard;
  await adminLog(req, "settings/content");
  await connectDB();
  const body = await req.json();

  // Clean up the payment-methods block (sane numbers, no junk ids)
  if (body.paymentOptions) {
    const po = normalizePaymentOptions(body.paymentOptions);
    if (po.partial.advanceType === "percent") {
      po.partial.advanceValue = Math.min(99, Math.max(1, po.partial.advanceValue));
    } else {
      po.partial.advanceValue = Math.max(1, po.partial.advanceValue);
    }
    body.paymentOptions = po;
  }

  const settings = await Settings.findOneAndUpdate({ key: "main" }, body, {
    new: true,
    upsert: true,
  });
  return NextResponse.json({ settings });
}
