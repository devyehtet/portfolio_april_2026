export type StoredLead = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  reportId: string;
  reportTitle: string;
  downloadReady: boolean;
};

export type LeadFilters = { search: string; report: string; from: string; to: string; page: number };

export function readLeadFilters(params: URLSearchParams): LeadFilters {
  const date = (name: string) => {
    const value = params.get(name) ?? "";
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : "";
  };
  return {
    search: (params.get("search") ?? "").trim().slice(0, 200),
    report: (params.get("report") ?? "").slice(0, 80),
    from: date("from"),
    to: date("to"),
    page: Math.min(100000, Math.max(1, Math.floor(Number(params.get("page")) || 1))),
  };
}

export function csvCell(value: string): string {
  // Quoting alone does not prevent spreadsheet formulas from running.
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function leadCsv(leads: StoredLead[]): string {
  const heading = ["Submitted at (UTC)", "Name", "Email", "Phone", "Company name", "Report", "Download status"];
  return "\uFEFF" + [heading, ...leads.map((lead) => [lead.createdAt, lead.name, lead.email, lead.phone, lead.company, lead.reportTitle, lead.downloadReady ? "Download ready" : "Awaiting download link"])].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
