import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET || "flexokart-dev-secret-change-me";

export function signToken(payload, expiresIn = "30d") {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return null;
  }
}

// ----- Customer session -----
export async function setUserCookie(token) {
  const c = await cookies();
  c.set("gs_user_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getUserFromCookies() {
  const c = await cookies();
  const token = c.get("gs_user_token")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function clearUserCookie() {
  const c = await cookies();
  c.delete("gs_user_token");
}

// ----- Admin session -----
export async function setAdminCookie(token) {
  const c = await cookies();
  c.set("gs_admin_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getAdminFromCookies() {
  const c = await cookies();
  const token = c.get("gs_admin_token")?.value;
  if (!token) return null;
  const data = verifyToken(token);
  if (!data || data.role !== "admin") return null;
  return data;
}

export async function clearAdminCookie() {
  const c = await cookies();
  c.delete("gs_admin_token");
}

export function getBearerUser(req) {
  // fallback: read cookie header manually inside route handlers if needed
  const token = req.cookies.get("gs_user_token")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function getBearerAdmin(req) {
  const token = req.cookies.get("gs_admin_token")?.value;
  if (!token) return null;
  const data = verifyToken(token);
  if (!data || data.role !== "admin") return null;
  return data;
}
