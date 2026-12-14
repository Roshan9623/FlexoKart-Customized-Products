import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { signToken, setUserCookie } from "@/lib/auth";

export async function POST(req) {
  try {
    const { phone, password } = await req.json();
    await connectDB();
    const user = await User.findOne({ phone });
    if (!user) {
      return NextResponse.json({ error: "Account nahi mila." }, { status: 404 });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Password galat hai." }, { status: 401 });
    }
    const token = signToken({ id: user._id.toString(), role: "user", name: user.name });
    await setUserCookie(token);
    return NextResponse.json({ user: { id: user._id, name: user.name, phone: user.phone } });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
