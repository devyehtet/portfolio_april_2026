import { cookies } from "next/headers";
import { ADMIN_COOKIE, revokeAdminSession, sameOriginRequest } from "@/lib/admin-auth";
import { adminJson } from "@/lib/admin-http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!sameOriginRequest(request)) return adminJson({ error: "Request origin is not allowed." }, 403);
  try {
    await revokeAdminSession((await cookies()).get(ADMIN_COOKIE)?.value);
    const response = adminJson({ ok: true });
    response.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "strict", secure: new URL(request.url).protocol === "https:" || !!process.env.VERCEL, maxAge: 0, path: "/" });
    return response;
  } catch { return adminJson({ error: "Unable to sign out. Please try again." }, 503); }
}
