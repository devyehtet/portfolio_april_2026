import { ADMIN_COOKIE, SESSION_SECONDS, allowLogin, createAdminSession, isAdminConfigured, sameOriginRequest, verifyAdmin } from "@/lib/admin-auth";
import { adminJson } from "@/lib/admin-http";
import { getClientIp } from "@/lib/rate-limit";
import { getJsonRequestError, readJsonObject } from "@/lib/request-validation";

export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!sameOriginRequest(request)) return adminJson({ error: "Request origin is not allowed." }, 403);
  const invalid = getJsonRequestError(request, 2048);
  if (invalid) return invalid;
  if (!isAdminConfigured()) return adminJson({ error: "Admin access is not configured. Run the local admin setup script." }, 503);
  try {
    if (!await allowLogin(getClientIp(request)) || !await allowLogin("all-admin-logins", 50)) return adminJson({ error: "Too many login attempts. Try again in 15 minutes." }, 429);
    const body = await readJsonObject(request);
    if (!body || typeof body.username !== "string" || typeof body.password !== "string" || body.username.length > 120 || body.password.length > 128) return adminJson({ error: "Enter your admin username and password." }, 400);
    if (!await verifyAdmin(body.username.trim(), body.password)) return adminJson({ error: "Incorrect username or password." }, 401);
    const response = adminJson({ ok: true });
    response.cookies.set(ADMIN_COOKIE, await createAdminSession(), { httpOnly: true, sameSite: "strict", secure: new URL(request.url).protocol === "https:" || !!process.env.VERCEL, maxAge: SESSION_SECONDS, path: "/" });
    return response;
  } catch {
    return adminJson({ error: "Admin login is temporarily unavailable." }, 503);
  }
}
