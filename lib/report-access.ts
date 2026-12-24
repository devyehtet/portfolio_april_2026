export const reports = [
  { id: "travel-tourism", title: "Travel & Tourism", group: "Travel & living" },
  { id: "financial-services", title: "Financial Services & Remittance", group: "Money & commerce" },
  { id: "ecommerce", title: "E-commerce & Online Shopping", group: "Money & commerce" },
  { id: "food-grocery", title: "Food, Beverage & Grocery", group: "Everyday essentials" },
  { id: "housing", title: "Accommodation & Housing", group: "Travel & living" },
  { id: "healthcare", title: "Healthcare & Insurance", group: "Everyday essentials" },
  { id: "visa-employment", title: "Visa, Immigration & Employment", group: "Work & opportunity" },
  { id: "education", title: "Education & Professional Development", group: "Work & opportunity" },
  { id: "beauty-lifestyle", title: "Beauty, Fashion & Lifestyle", group: "Everyday essentials" },
  { id: "telecom-digital", title: "Telecom & Digital Consumption", group: "Everyday essentials" },
  { id: "logistics", title: "Logistics & Transportation", group: "Money & commerce" },
  { id: "business-investment", title: "Business & Investment", group: "Work & opportunity" },
] as const;

export type ReportLead = { name: string; email: string; phone: string; company: string; reportId: string };

export function normalizeDownloadUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length > 2048) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}

export function configuredReportLinks(): Record<string, unknown> {
  const configured: unknown = JSON.parse(process.env.REPORT_DOWNLOAD_URLS ?? "{}");
  if (!configured || typeof configured !== "object" || Array.isArray(configured)) throw new Error("Invalid report configuration");
  return { all: process.env.REPORT_DOWNLOAD_URL, ...configured };
}
type AccessResult =
  | { status: number; error: string; downloadUrl?: never; saved?: never; message?: never }
  | { status: 200; downloadUrl: string; saved: true; error?: never; message?: never }
  | { status: 202; saved: true; message: string; downloadUrl?: never; error?: never };

export function validateReportLead(body: unknown): { lead: ReportLead; error?: never } | { error: string; lead?: never } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Please complete all four contact fields." };
  const value = body as Record<string, unknown>;
  const limits = { name: 120, email: 254, phone: 40, company: 160, reportId: 80 };
  const lead = {} as ReportLead;
  for (const key of Object.keys(limits) as (keyof ReportLead)[]) {
    if (typeof value[key] !== "string" || !value[key].trim() || value[key].trim().length > limits[key]) {
      return { error: "Please enter your name, email, phone number, and company name, and select a report." };
    }
    lead[key] = value[key].trim();
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return { error: "Please enter a valid email address." };
  const digits = lead.phone.replace(/\D/g, "");
  if (!/^\+?[\d\s().-]+$/.test(lead.phone) || digits.length < 7 || digits.length > 15) return { error: "Please enter a valid phone number, including your country code." };
  if (!reports.some((report) => report.id === lead.reportId)) return { error: "Please select a report from the library." };
  return { lead };
}

export async function completeReportRequest(
  body: unknown,
  downloadLinks: Record<string, unknown>,
  saveLead: (lead: ReportLead, reportTitle: string, downloadReady: boolean) => Promise<void>,
): Promise<AccessResult> {
  const validation = validateReportLead(body);
  if (validation.error || !validation.lead) return { status: 400, error: validation.error! };
  const lead = validation.lead;
  const configuredLink = downloadLinks[lead.reportId] ?? downloadLinks.all;
  const downloadUrl = normalizeDownloadUrl(configuredLink);
  try {
    await saveLead(lead, reports.find((report) => report.id === lead.reportId)!.title, !!downloadUrl);
  } catch {
    return { status: 502, error: "We could not save your request. Your download has not started. Please try again." };
  }
  if (!downloadUrl) return { status: 202, saved: true, message: "Your request has been saved. This report’s download link is not available yet. Contact info@yehtet.com for availability." };
  return { status: 200, saved: true, downloadUrl: downloadUrl.toString() };
}
