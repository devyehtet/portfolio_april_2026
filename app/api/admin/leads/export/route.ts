import { adminJson, isAuthenticatedAdmin, privateHeaders } from "@/lib/admin-http";
import { leadCsv, readLeadFilters } from "@/lib/lead-data";
import { queryLeads } from "@/lib/lead-store";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (!await isAuthenticatedAdmin()) return adminJson({ error: "Please sign in." }, 401);
    const results = await queryLeads(readLeadFilters(new URL(request.url).searchParams), true);
    return new Response(leadCsv(results.leads), { headers: { ...privateHeaders, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="report-leads-${new Date().toISOString().slice(0, 10)}.csv"`, "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    if (error instanceof Error && error.message === "EXPORT_TOO_LARGE") return adminJson({ error: "More than 50,000 leads match. Narrow the date or report filters before exporting." }, 413);
    return adminJson({ error: "Unable to export leads. Please try again." }, 503);
  }
}
