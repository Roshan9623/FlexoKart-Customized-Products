import { NextResponse } from "next/server";
import { getUserFromCookies } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";

export async function GET() {
  const session = await getUserFromCookies();
  if (!session) return NextResponse.json({ user: null });
  await connectDB();
  const user = await User.findById(session.id).select("-passwordHash");
  return NextResponse.json({ user });
}
