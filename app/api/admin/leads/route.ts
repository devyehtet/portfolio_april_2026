import { adminJson, isAuthenticatedAdmin } from "@/lib/admin-http";
import { readLeadFilters } from "@/lib/lead-data";
import { queryLeads } from "@/lib/lead-store";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (!await isAuthenticatedAdmin()) return adminJson({ error: "Please sign in." }, 401);
    return adminJson(await queryLeads(readLeadFilters(new URL(request.url).searchParams)));
  } catch { return adminJson({ error: "Unable to load leads. Please try again." }, 503); }
}
