import { connectDB } from "@/lib/db";
import Media from "@/lib/models/Media";

// Serves an uploaded file by id (e.g. <img src="/api/media/abc123" />).
// Cached aggressively by the browser/CDN since an uploaded file's content
// never changes once uploaded (a re-upload creates a new Media document
// with a new id, it never mutates an existing one).
export async function GET(req, { params }) {
  await connectDB();
  const { id } = await params;

  let media;
  try {
    media = await Media.findById(id).lean();
  } catch {
    media = null; // invalid ObjectId format
  }
  if (!media) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(media.data.buffer ?? media.data, {
    headers: {
      "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
