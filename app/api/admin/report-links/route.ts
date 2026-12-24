import { adminJson, isAuthenticatedAdmin } from "@/lib/admin-http";
import { sameOriginRequest } from "@/lib/admin-auth";
import { configuredReportLinks, normalizeDownloadUrl, reports } from "@/lib/report-access";
import { getStoredReportLinks, saveReportLink } from "@/lib/lead-store";
import { getJsonRequestError, readJsonObject } from "@/lib/request-validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    if (!await isAuthenticatedAdmin()) return adminJson({ error: "Please sign in." }, 401);
    const configured = configuredReportLinks();
    const stored = new Map((await getStoredReportLinks()).map((link) => [link.reportId, link]));
    return adminJson({ reports: reports.map((report) => {
      const saved = stored.get(report.id);
      return { ...report, url: saved ? saved.url : normalizeDownloadUrl(configured[report.id] ?? configured.all) ?? "", updatedAt: saved?.updatedAt ?? null };
    }) });
  } catch { return adminJson({ error: "Unable to load report links. Please try again." }, 503); }
}

export async function PUT(request: Request) {
  try {
    if (!await isAuthenticatedAdmin()) return adminJson({ error: "Please sign in." }, 401);
    if (!sameOriginRequest(request)) return adminJson({ error: "Request origin is not allowed." }, 403);
    const invalid = getJsonRequestError(request, 4096);
    if (invalid) return invalid;
    const body = await readJsonObject(request);
    if (!reports.some((report) => report.id === body?.reportId) || typeof body?.url !== "string") return adminJson({ error: "Choose a report and enter a download link." }, 400);
    const url = body.url.trim() === "" ? "" : normalizeDownloadUrl(body.url);
    if (url === null) return adminJson({ error: "Enter a valid HTTPS link, without a username or password (maximum 2,048 characters)." }, 400);
    const updatedAt = await saveReportLink(String(body.reportId), url);
    return adminJson({ ok: true, url, updatedAt });
  } catch { return adminJson({ error: "Unable to save the report link. Please try again." }, 503); }
}
