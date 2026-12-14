import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Media from "@/lib/models/Media";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
const MAX = 3 * 1024 * 1024; // 3 MB (also keeps the database small)
const hits = new Map(); // tiny per-instance rate limit: 15 uploads / 10 min / IP

export async function POST(req) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < 600000);
    if (recent.length >= 15) return NextResponse.json({ error: "Bahut zyada uploads. Thodi der baad try karein." }, { status: 429 });
    hits.set(ip, [...recent, now]);

    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") return NextResponse.json({ error: "File nahi mili." }, { status: 400 });
    if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Sirf image (JPG/PNG/WebP) ya PDF chalegi." }, { status: 400 });
    if (file.size > MAX) return NextResponse.json({ error: "File 3 MB se choti honi chahiye." }, { status: 400 });

    await connectDB();
    const m = await Media.create({
      data: Buffer.from(await file.arrayBuffer()),
      mimeType: file.type,
      fileName: `customer-${String(file.name || "upload").slice(0, 60)}`,
    });
    return NextResponse.json({ url: `/api/media/${m._id}` });
  } catch {
    return NextResponse.json({ error: "Upload fail ho gaya." }, { status: 500 });
  }
}
