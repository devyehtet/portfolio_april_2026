import { createClient, type Client } from "@libsql/client";
import { mkdir, chmod } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import type { ReportLead } from "./report-access";
import type { LeadFilters, StoredLead } from "./lead-data";

let pending: Promise<Client> | undefined;

export async function getLeadDatabase(): Promise<Client> {
  if (!pending) pending = openDatabase().catch((error) => { pending = undefined; throw error; });
  return pending;
}

async function openDatabase() {
  let url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL) throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for persistent lead storage on Vercel.");
    const directory = resolve(process.env.LEADS_DATA_DIR || ".data");
    await mkdir(directory, { recursive: true, mode: 0o700 });
    url = `file:${resolve(directory, "leads.db")}`;
  }
  const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  await db.batch([
    `CREATE TABLE IF NOT EXISTS report_leads (
      id TEXT PRIMARY KEY, created_at TEXT NOT NULL, name TEXT NOT NULL,
      email TEXT NOT NULL, phone TEXT NOT NULL, company TEXT NOT NULL,
      report_id TEXT NOT NULL, report_title TEXT NOT NULL, download_ready INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS leads_created_at ON report_leads(created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS leads_report ON report_leads(report_id, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, credential_tag TEXT NOT NULL, expires_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS admin_login_attempts (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, reset_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS report_download_links (report_id TEXT PRIMARY KEY, url TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  ], "write");
  if (url.startsWith("file:") && !url.includes(":memory:")) await chmod(url.slice(5), 0o600);
  return db;
}

export async function saveReportLead(lead: ReportLead, reportTitle: string, downloadReady: boolean) {
  const db = await getLeadDatabase();
  await db.execute({ sql: "INSERT INTO report_leads (id, created_at, name, email, phone, company, report_id, report_title, download_ready) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", args: [randomUUID(), new Date().toISOString(), lead.name, lead.email, lead.phone, lead.company, lead.reportId, reportTitle, downloadReady ? 1 : 0] });
}

export async function deleteStoredLead(id: string) {
  const db = await getLeadDatabase();
  const result = await db.execute({ sql: "DELETE FROM report_leads WHERE id = ?", args: [id] });
  return result.rowsAffected === 1;
}

export async function getStoredReportLinks() {
  const db = await getLeadDatabase();
  const result = await db.execute("SELECT report_id, url, updated_at FROM report_download_links");
  return result.rows.map((row) => ({ reportId: String(row.report_id), url: String(row.url), updatedAt: String(row.updated_at) }));
}

export async function saveReportLink(reportId: string, url: string) {
  const db = await getLeadDatabase();
  const updatedAt = new Date().toISOString();
  await db.execute({ sql: "INSERT INTO report_download_links (report_id, url, updated_at) VALUES (?, ?, ?) ON CONFLICT(report_id) DO UPDATE SET url = excluded.url, updated_at = excluded.updated_at", args: [reportId, url, updatedAt] });
  return updatedAt;
}

function buildWhere(filters: LeadFilters) {
  const clauses: string[] = [];
  const args: string[] = [];
  if (filters.search) {
    clauses.push("(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR company LIKE ? ESCAPE '\\')");
    const search = `%${filters.search.replace(/[\\%_]/g, "\\$&")}%`;
    args.push(search, search, search, search);
  }
  if (filters.report) { clauses.push("report_id = ?"); args.push(filters.report); }
  if (filters.from) { clauses.push("created_at >= ?"); args.push(`${filters.from}T00:00:00.000Z`); }
  if (filters.to) { clauses.push("created_at <= ?"); args.push(`${filters.to}T23:59:59.999Z`); }
  return { sql: clauses.length ? ` WHERE ${clauses.join(" AND ")}` : "", args };
}

function mapLead(row: Record<string, unknown>): StoredLead {
  return { id: String(row.id), createdAt: String(row.created_at), name: String(row.name), email: String(row.email), phone: String(row.phone), company: String(row.company), reportId: String(row.report_id), reportTitle: String(row.report_title), downloadReady: Number(row.download_ready) === 1 };
}

export async function queryLeads(filters: LeadFilters, forExport = false) {
  const db = await getLeadDatabase();
  const where = buildWhere(filters);
  const count = await db.execute({ sql: `SELECT COUNT(*) AS total FROM report_leads${where.sql}`, args: where.args });
  const total = Number(count.rows[0].total);
  if (forExport && total > 50000) throw new Error("EXPORT_TOO_LARGE");
  const page = Math.min(filters.page, Math.max(1, Math.ceil(total / 25)));
  const rows = await db.execute({ sql: `SELECT * FROM report_leads${where.sql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, args: [...where.args, forExport ? 50000 : 25, forExport ? 0 : (page - 1) * 25] });
  const summary = await db.execute("SELECT COUNT(*) AS total, COUNT(DISTINCT lower(email)) AS contacts, COUNT(DISTINCT report_id) AS reports, SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT00:00:00.000Z', 'now') THEN 1 ELSE 0 END) AS today FROM report_leads");
  const stats = summary.rows[0];
  return { leads: rows.rows.map(mapLead), total, page, pageSize: 25, stats: { total: Number(stats.total), contacts: Number(stats.contacts), reports: Number(stats.reports), today: Number(stats.today || 0) } };
}
