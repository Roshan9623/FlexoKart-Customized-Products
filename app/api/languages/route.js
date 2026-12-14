import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getLanguageBundle } from "@/lib/i18nService";

export async function GET() {
  await connectDB();
  const bundle = await getLanguageBundle();
  return NextResponse.json(bundle, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}







// import { NextResponse } from "next/server";
// import { connectDB } from "@/lib/db";
// import { getLanguageBundle } from "@/lib/i18nService";

// export async function GET() {
//   await connectDB();
//   const bundle = await getLanguageBundle();
//   return NextResponse.json(bundle);
// }
