import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Quote from "@/lib/models/Quote";
import { getOrCreateSettings } from "@/lib/settings";

const str = (v, n = 300) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function POST(req) {
  try {
    const b = await req.json();
    const name = str(b.name, 100);
    const phone = str(b.phone, 20).replace(/[^\d+]/g, "");
    if (!name || phone.length < 8) {
      return NextResponse.json({ error: "Naam aur sahi phone number zaroori hai." }, { status: 400 });
    }
    await connectDB();
    const st = await getOrCreateSettings();
    if (st.features?.quotes === false) {
      return NextResponse.json({ error: "Quote requests abhi band hain." }, { status: 403 });
    }
    const quote = await Quote.create({
      name,
      phone,
      businessName: str(b.businessName, 150),
      email: str(b.email, 120),
      city: str(b.city, 80),
      productTitle: str(b.productTitle, 200),
      productId: str(b.productId, 40),
      qty: Math.max(0, parseInt(b.qty, 10) || 0),
      message: str(b.message, 1500),
    });
    return NextResponse.json({ ok: true, id: String(quote._id) });
  } catch {
    return NextResponse.json({ error: "Kuch gadbad hui, dobara try karein." }, { status: 500 });
  }
}
