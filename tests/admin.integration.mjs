import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3005";
assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname), "This integration test only runs against local preview.");
const config = await readFile(".env.local", "utf8");
assert.ok(!/^REPORT_EMAIL_NOTIFICATIONS=true$/m.test(config), "Disable report email notifications before this test.");
const credentials = await readFile(".data/admin-login.txt", "utf8");
const password = credentials.match(/^Password: (.+)$/m)?.[1];
assert.ok(password, "Run node scripts/create-admin.mjs first.");
const company = `Integration test ${randomUUID()}`;
const db = createClient({ url: "file:.data/leads.db" });
let cookie = "";
const json = (body, authenticated = false) => ({ method: "POST", headers: { Origin: base, "Content-Type": "application/json", ...(authenticated ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
try {
  for (const path of ["/api/admin/leads", "/api/admin/leads/export", "/api/admin/report-links"]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 401);
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
  const anonymousPage = await fetch(base + "/admin", { redirect: "manual" });
  assert.equal(anonymousPage.status, 307);
  assert.match(anonymousPage.headers.get("location"), /\/admin\/login$/);
  const loginPage = await (await fetch(base + "/admin/login")).text();
  assert.ok(!/<script[^>]+src=["'][^"']*(googletagmanager|facebook)/.test(loginPage));
  assert.ok(!/<noscript[^>]*>\s*<img[^>]*facebook/.test(loginPage));
  const foreign = await fetch(base + "/api/admin/login", { ...json({ username: "admin", password: "wrong" }), headers: { Origin: "https://foreign.example", "Content-Type": "application/json" } });
  assert.equal(foreign.status, 403);
  assert.equal((await fetch(base + "/api/admin/login", json({ username: "admin", password: "wrong" }))).status, 401);
  const login = await fetch(base + "/api/admin/login", json({ username: "admin", password }));
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=strict/i);
  cookie = setCookie.split(";")[0];
  const reportId = "business-investment";
  const originalLink = await db.execute({ sql: "SELECT * FROM report_download_links WHERE report_id = ?", args: [reportId] });
  try {
    const update = (body, headers = {}, authenticated = true) => fetch(base + "/api/admin/report-links", { ...json(body, authenticated), method: "PUT", headers: { ...json(body, authenticated).headers, ...headers } });
    assert.equal((await update({ reportId, url: "https://downloads.example.com/business.pdf" }, {}, false)).status, 401);
    assert.equal((await update({ reportId, url: "https://downloads.example.com/business.pdf" }, { Origin: "https://foreign.example" })).status, 403);
    for (const url of ["javascript:alert(1)", "http://example.com/file", "https://user:password@example.com/file", "https://example.com/" + "x".repeat(2048)]) assert.equal((await update({ reportId, url })).status, 400);
    assert.equal((await update({ reportId: "unknown", url: "https://example.com/file" })).status, 400);
    for (const url of ["https://downloads.example.com/business.pdf", "https://downloads.example.com/revised.pdf", ""]) {
      assert.equal((await update({ reportId, url })).status, 200);
      const settings = await (await fetch(base + "/api/admin/report-links", { headers: { Cookie: cookie } })).json();
      assert.equal(settings.reports.length, 12);
      assert.equal(settings.reports.find((report) => report.id === reportId).url, url);
      const download = await fetch(base + "/api/report-download", json({ name: "Report link test", email: "report-link-test@example.com", phone: "+66 81 234 5678", company, reportId }));
      assert.equal(download.status, url ? 200 : 202);
      assert.equal((await download.json()).downloadUrl, url || undefined);
    }
  } finally {
    if (originalLink.rows.length) {
      const row = originalLink.rows[0];
      await db.execute({ sql: "UPDATE report_download_links SET url = ?, updated_at = ? WHERE report_id = ?", args: [row.url, row.updated_at, reportId] });
    } else await db.execute({ sql: "DELETE FROM report_download_links WHERE report_id = ?", args: [reportId] });
    await db.execute({ sql: "DELETE FROM report_leads WHERE company = ?", args: [company] });
  }
  assert.ok(!(await (await fetch(base + "/api/admin/leads")).text()).includes(company));
  const body = { name: "Test Visitor မြန်မာ", email: `${randomUUID()}@example.com`, phone: "+66 81 234 5678", company, reportId: "travel-tourism" };
  const saved = await fetch(base + "/api/report-download", json(body));
  assert.ok([200, 202].includes(saved.status));
  assert.equal((await saved.json()).saved, true);
  for (let index = 0; index < 26; index++) {
    await db.execute({ sql: "INSERT INTO report_leads(id, created_at, name, email, phone, company, report_id, report_title, download_ready) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", args: [randomUUID(), new Date().toISOString(), index === 0 ? "=SUM(1,1)" : `Test Visitor ${index}`, `${randomUUID()}@example.com`, "+95 9123456789", company, index % 2 ? "education" : "travel-tourism", index % 2 ? "Education & Professional Development" : "Travel & Tourism", 1] });
  }
  const query = new URLSearchParams({ search: company });
  const get = (path) => fetch(base + path, { headers: { Cookie: cookie } });
  const all = await (await get(`/api/admin/leads?${query}`)).json();
  assert.equal(all.total, 27);
  assert.equal(all.leads.length, 25);
  const second = await (await get(`/api/admin/leads?${query}&page=2`)).json();
  assert.equal(second.leads.length, 2);
  assert.ok(!all.leads.some((lead) => second.leads.some((other) => other.id === lead.id)));
  const filtered = await (await get(`/api/admin/leads?${query}&report=education`)).json();
  assert.equal(filtered.total, 13);
  assert.ok(filtered.leads.every((lead) => lead.reportId === "education"));
  const future = await (await get(`/api/admin/leads?${query}&from=2099-01-01`)).json();
  assert.equal(future.total, 0);
  const literal = await (await get("/api/admin/leads?search=%25%27%20OR%201%3D1--")).json();
  assert.equal(literal.total, 0);
  const csvResponse = await get(`/api/admin/leads/export?${query}`);
  assert.equal(csvResponse.status, 200);
  assert.match(csvResponse.headers.get("content-disposition"), /attachment/);
  assert.match(csvResponse.headers.get("cache-control"), /no-store/);
  const csv = await csvResponse.text();
  assert.equal(csv.trim().split("\r\n").length, 28);
  assert.ok(csv.includes("မြန်မာ"));
  assert.ok(csv.includes("'=SUM(1,1)"));
  assert.ok(csv.includes("'+66 81 234 5678"));
  const filteredCsv = await (await get(`/api/admin/leads/export?${query}&report=education`)).text();
  assert.equal(filteredCsv.trim().split("\r\n").length, 14);
  const deleteId = all.leads[0].id;
  const remove = (body, headers = {}) => fetch(base + "/api/admin/leads", { ...json(body, true), method: "DELETE", headers: { ...json(body, true).headers, ...headers } });
  const anonymousDelete = await fetch(base + "/api/admin/leads", { ...json({ id: deleteId, confirmed: true }), method: "DELETE" });
  assert.equal(anonymousDelete.status, 401);
  assert.equal((await remove({ id: deleteId, confirmed: true }, { Origin: "https://foreign.example" })).status, 403);
  assert.equal((await remove({ id: deleteId })).status, 400);
  assert.equal((await remove({ id: "invalid-id", confirmed: true })).status, 400);
  const untouched = await (await get(`/api/admin/leads?${query}`)).json();
  assert.equal(untouched.total, 27);
  const removed = await remove({ id: deleteId, confirmed: true });
  assert.equal(removed.status, 200);
  assert.match(removed.headers.get("cache-control"), /no-store/);
  const remaining = await (await get(`/api/admin/leads?${query}`)).json();
  assert.equal(remaining.total, 26);
  assert.ok(!remaining.leads.some((lead) => lead.id === deleteId));
  const missing = await db.execute({ sql: "SELECT COUNT(*) AS total FROM report_leads WHERE id = ?", args: [deleteId] });
  assert.equal(Number(missing.rows[0].total), 0);
  assert.equal((await remove({ id: deleteId, confirmed: true })).status, 404);
  const afterDeleteCsv = await (await get(`/api/admin/leads/export?${query}`)).text();
  assert.equal(afterDeleteCsv.trim().split("\r\n").length, 27);
  const badLogout = await fetch(base + "/api/admin/logout", { method: "POST", headers: { Cookie: cookie, Origin: "https://foreign.example" } });
  assert.equal(badLogout.status, 403);
  const logout = await fetch(base + "/api/admin/logout", json({}, true));
  assert.equal(logout.status, 200);
  assert.equal((await get("/api/admin/leads")).status, 401);
  assert.equal((await get("/api/admin/leads/export")).status, 401);
  console.log("PASS: admin authentication, private pages/API, durable lead capture, pagination, search, report/date filters, CSV export, formula-safe cells, confirmed single-lead deletion, and session revocation.");
} finally {
  // Only remove fake records created by this test's unique company marker.
  await db.execute({ sql: "DELETE FROM report_leads WHERE company = ?", args: [company] }).catch(() => {});
  if (cookie) await fetch(base + "/api/admin/logout", json({}, true)).catch(() => {});
  db.close();
}
