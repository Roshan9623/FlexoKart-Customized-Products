import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { signToken, setUserCookie } from "@/lib/auth";
import { getOrCreateSettings } from "@/lib/settings";

export async function POST(req) {
  try {
    const { name, phone, password, businessName } = await req.json();
    if (!name || !phone || !password) {
      return NextResponse.json(
        { error: "Name, phone number aur password zaroori hai." },
        { status: 400 }
      );
    }
    await connectDB();

    const existing = await User.findOne({ phone });
    if (existing) {
      return NextResponse.json(
        { error: "Is phone number se account pehle se bana hua hai." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const settings = await getOrCreateSettings();
    const needsApproval = settings.features?.buyerApproval === true;
    const user = await User.create({
      name,
      phone,
      passwordHash,
      businessName: String(businessName || "").slice(0, 150),
      approvalStatus: needsApproval ? "pending" : "approved",
    });

    const token = signToken({ id: user._id.toString(), role: "user", name: user.name });
    await setUserCookie(token);

    return NextResponse.json({
      user: { id: user._id, name: user.name, phone: user.phone },
      pendingApproval: needsApproval,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
