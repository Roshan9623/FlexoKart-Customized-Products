import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { signToken, setAdminCookie } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Staff from "@/lib/models/Staff";
import ActivityLog from "@/lib/models/ActivityLog";

export async function POST(req) {
  const { email, password } = await req.json();
  const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    return NextResponse.json(
      { error: "ADMIN_EMAIL / ADMIN_PASSWORD .env.local me set nahi hai." },
      { status: 500 }
    );
  }

  // 1) Owner login (from environment variables) - full access
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    const token = signToken({ role: "admin", owner: true, name: "Owner", email, perms: ["*"] }, "7d");
    await setAdminCookie(token);
    return NextResponse.json({ ok: true });
  }

  // 2) Staff login (created by owner in Admin > Staff & Roles)
  try {
    await connectDB();
    const st = await Staff.findOne({ email: String(email || "").toLowerCase().trim() });
    if (st && st.active && (await bcrypt.compare(String(password || ""), st.passwordHash))) {
      st.lastLoginAt = new Date();
      await st.save();
      const token = signToken({ role: "admin", staffId: String(st._id), name: st.name, email: st.email, perms: st.perms }, "7d");
      await setAdminCookie(token);
      await ActivityLog.create({ actorName: st.name, actorEmail: st.email, action: "logged in", area: "login", method: "POST", path: "/api/admin/login" }).catch(() => {});
      return NextResponse.json({ ok: true });
    }
  } catch {}

  return NextResponse.json({ error: "Galat email ya password." }, { status: 401 });
}
