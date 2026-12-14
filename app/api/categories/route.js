import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAllCategoriesAndTags } from "@/lib/categories";

export async function GET() {
  await connectDB();
  const categories = await getAllCategoriesAndTags();
  return NextResponse.json(
    { categories },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}






// import { NextResponse } from "next/server";
// import { connectDB } from "@/lib/db";
// import { getAllCategoriesAndTags } from "@/lib/categories";

// export async function GET() {
//   await connectDB();
//   const categories = await getAllCategoriesAndTags();
//   return NextResponse.json({ categories });
// }
