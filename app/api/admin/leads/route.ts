import { adminJson, isAuthenticatedAdmin } from "@/lib/admin-http";
import { readLeadFilters } from "@/lib/lead-data";
import { deleteStoredLead, queryLeads } from "@/lib/lead-store";
import { sameOriginRequest } from "@/lib/admin-auth";
import { getJsonRequestError, readJsonObject } from "@/lib/request-validation";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (!await isAuthenticatedAdmin()) return adminJson({ error: "Please sign in." }, 401);
    return adminJson(await queryLeads(readLeadFilters(new URL(request.url).searchParams)));
  } catch { return adminJson({ error: "Unable to load leads. Please try again." }, 503); }
}

export async function DELETE(request: Request) {
  try {
    if (!await isAuthenticatedAdmin()) return adminJson({ error: "Please sign in." }, 401);
    if (!sameOriginRequest(request)) return adminJson({ error: "Request origin is not allowed." }, 403);
    const invalid = getJsonRequestError(request, 1024);
    if (invalid) return invalid;
    const body = await readJsonObject(request);
    if (body?.confirmed !== true || typeof body.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(body.id)) {
      return adminJson({ error: "Select a lead and confirm its deletion." }, 400);
    }
    if (!await deleteStoredLead(body.id)) return adminJson({ error: "This lead has already been deleted. Refresh the list." }, 404);
    return adminJson({ ok: true });
  } catch {
    return adminJson({ error: "Unable to delete the lead. Please try again." }, 503);
  }
}
