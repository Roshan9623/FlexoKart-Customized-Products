import { NextResponse } from "next/server";
import { getAdminFromCookies } from "./auth";
import { can } from "./permissions";
import { connectDB } from "./db";
import Staff from "./models/Staff";
import ActivityLog from "./models/ActivityLog";
import Settings from "./models/Settings";

// Use inside any admin API route:
//   const guard = await requireAdmin("orders");   // permission key (optional)
//   if (guard) return guard;                       // 401 / 403 NextResponse
export async function requireAdmin(perm) {
  const admin = await getAdminFromCookies();
  if (!admin) {
    return NextResponse.json({ error: "Admin login zaroori hai." }, { status: 401 });
  }
  // staff can be switched off any time - check on every request
  if (admin.staffId) {
    await connectDB();
    const st = await Staff.findById(admin.staffId).select("active perms").lean();
    if (!st || !st.active) {
      return NextResponse.json({ error: "Aapka staff account band kar diya gaya hai." }, { status: 401 });
    }
    admin.perms = st.perms; // always use the latest permissions
  }
  if (!can(admin, perm)) {
    return NextResponse.json({ error: "Is section ka access aapko nahi diya gaya." }, { status: 403 });
  }
  return null;
}

// Records who did what (shown in Admin > Activity Log). Never throws.
export async function adminLog(req, area) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) return;
    await connectDB();
    const st = await Settings.findOne({ key: "main" }).select("features.activityLog").lean();
    if (st?.features?.activityLog === false) return;
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean); // api admin <area> [id]
    const targetId = parts.length > 3 ? parts[parts.length - 1] : "";
    const verb = { POST: "created / ran", PUT: "updated", PATCH: "updated", DELETE: "deleted" }[req.method] || req.method;
    await ActivityLog.create({
      actorName: admin.name || "Owner",
      actorEmail: admin.email || "",
      isOwner: !!admin.owner,
      action: verb,
      area,
      method: req.method,
      path: url.pathname,
      targetId,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "",
    });
  } catch {}
}
