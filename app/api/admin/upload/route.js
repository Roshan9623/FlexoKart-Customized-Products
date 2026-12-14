import { NextResponse } from "next/server";
import sharp from "sharp";
import { requireAdmin } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Media from "@/lib/models/Media";

// Max file size - MongoDB has a 16MB hard limit per document, and Vercel's
// serverless functions have a ~4.5MB request body limit, so 4MB keeps well
// within both. (Compression below happens AFTER this check, so it doesn't
// let bigger raw uploads through - it just shrinks whatever comes in.)
const MAX_BYTES = 4 * 1024 * 1024; // 4MB

// Product/category/logo photos never need to be wider than this to look
// sharp on any screen - uploads bigger than this (common straight off a
// phone camera, often 8-12MB+ before this cap even triggers) were the main
// cause of slow-loading pages, since every visitor had to download the full
// original every time.
const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 82;

async function compressImageIfPossible(buffer, mimeType) {
  // Leave non-image files (PDFs, digital product downloads, etc.) and SVGs
  // (already tiny, vector, resizing would only hurt them) completely alone.
  if (!mimeType?.startsWith("image/") || mimeType === "image/svg+xml") {
    return { buffer, mimeType };
  }
  try {
    const compressed = await sharp(buffer)
      .rotate() // respect the phone's EXIF orientation before resizing
      .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
    // Only swap in the compressed version if it's actually smaller - a
    // tiny, already-optimized image can occasionally end up larger as WebP.
    if (compressed.length < buffer.length) {
      return { buffer: compressed, mimeType: "image/webp" };
    }
    return { buffer, mimeType };
  } catch {
    // If sharp can't read this file for any reason, store the original
    // untouched rather than failing the whole upload.
    return { buffer, mimeType };
  }
}

export async function POST(req) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file) {
      return NextResponse.json({ error: "Koi file nahi mili." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `File 4MB se badi hai. Bade file ke liye ek external link (Google Drive, Dropbox) use karein.` },
        { status: 400 }
      );
    }

    const originalBuffer = Buffer.from(await file.arrayBuffer());
    const { buffer, mimeType } = await compressImageIfPossible(
      originalBuffer,
      file.type || "application/octet-stream"
    );

    // Stored in its own small document (see lib/models/Media.js) instead of
    // embedding the file directly into Settings/Product - keeping those
    // documents small is what keeps every page load fast.
    await connectDB();
    const media = await Media.create({
      data: buffer,
      mimeType,
      fileName: file.name,
    });

    return NextResponse.json({ url: `/api/media/${media._id}`, name: file.name, size: buffer.length });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
