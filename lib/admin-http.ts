import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, validAdminSession } from "./admin-auth";

export const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow", "Vary": "Cookie" };
export const adminJson = (body: object, status = 200) => NextResponse.json(body, { status, headers: privateHeaders });
export async function isAuthenticatedAdmin() {
  return validAdminSession((await cookies()).get(ADMIN_COOKIE)?.value);
}
