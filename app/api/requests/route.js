import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ProductRequest from "@/lib/models/ProductRequest";

export async function POST(req) {
  await connectDB();
  const { name, phone, productName, details } = await req.json();
  if (!name || !phone || !productName) {
    return NextResponse.json({ error: "Naam, phone aur product name zaroori hai." }, { status: 400 });
  }
  const request = await ProductRequest.create({ name, phone, productName, details });
  return NextResponse.json({ request });
}
