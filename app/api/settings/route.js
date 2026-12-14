import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";

// Public settings (safe subset only - never leak googleDrive secrets to frontend)
export async function GET() {
  await connectDB();
  const settings = await getPublicSettings();
  return NextResponse.json(settings, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}





// import { NextResponse } from "next/server";
// import { connectDB } from "@/lib/db";
// import { getPublicSettings } from "@/lib/settings";

// // Public settings (safe subset only - never leak googleDrive secrets to frontend)
// export async function GET() {
//   await connectDB();
//   const settings = await getPublicSettings();
//   return NextResponse.json(settings);
// }
