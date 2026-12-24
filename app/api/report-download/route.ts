import { NextResponse } from "next/server";
import { completeReportRequest, configuredReportLinks } from "@/lib/report-access";
import { getStoredReportLinks, saveReportLead } from "@/lib/lead-store";
import { sendPortfolioEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getJsonRequestError, readJsonObject } from "@/lib/request-validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const reply = (body: object, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!checkRateLimit(`report-download:${getClientIp(request)}`)) return reply({ error: "Too many requests. Please wait a minute and try again." }, 429);
  const requestError = getJsonRequestError(request);
  if (requestError) return requestError;
  let links: Record<string, unknown> = {};
  try {
    links = configuredReportLinks();
    for (const stored of await getStoredReportLinks()) links[stored.reportId] = stored.url;
  } catch {
    return reply({ error: "Report downloads are temporarily unavailable." }, 503);
  }
  const result = await completeReportRequest(await readJsonObject(request), links, async (lead, title, downloadReady) => {
    await saveReportLead(lead, title, downloadReady);
    if (process.env.REPORT_EMAIL_NOTIFICATIONS !== "true") return;
    const message = ["Report download lead", `Report: ${title}`, `Report ID: ${lead.reportId}`, `Name: ${lead.name}`, `Email: ${lead.email}`, `Phone: ${lead.phone}`, `Company: ${lead.company}`].join("\n");
    try { await sendPortfolioEmail({ fromLabel: "Report Download", replyTo: lead.email, subject: `Report download: ${title}`, text: message, html: "" }); } catch { console.error("Report notification failed; lead remains saved in the admin dashboard."); }
  });
  if (result.error) return reply({ error: result.error }, result.status);
  return reply({ saved: result.saved, downloadUrl: result.downloadUrl, message: result.message }, result.status);
}
