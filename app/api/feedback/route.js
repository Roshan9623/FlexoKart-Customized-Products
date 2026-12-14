import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Feedback from "@/lib/models/Feedback";

export async function POST(req) {
  await connectDB();
  const { name, phone, email, message, rating } = await req.json();
  if (!name || !message) {
    return NextResponse.json({ error: "Naam aur message zaroori hai." }, { status: 400 });
  }
  const feedback = await Feedback.create({ name, phone, email, message, rating });
  return NextResponse.json({ feedback });
}
