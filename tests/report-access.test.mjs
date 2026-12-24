import assert from "node:assert/strict";
import { test } from "node:test";
import { completeReportRequest, reports, validateReportLead } from "../lib/report-access.ts";

const lead = { name: "Test Visitor", email: "visitor@example.com", phone: "+66 81 234 5678", company: "Example Company", reportId: "travel-tourism" };
const links = { "travel-tourism": "https://downloads.example.com/travel.pdf" };

test("every required contact field is enforced on the server", async () => {
  for (const field of ["name", "email", "phone", "company"]) {
    for (const value of [undefined, null, "", "   ", 123]) {
      let sent = false;
      const result = await completeReportRequest({ ...lead, [field]: value }, links, async () => { sent = true; });
      assert.equal(result.status, 400, `${field}: ${String(value)}`);
      assert.equal(sent, false);
      assert.equal(result.downloadUrl, undefined);
    }
  }
});

test("rejects malformed, excessively long, and unknown report input", () => {
  for (const body of [null, [], { ...lead, email: "invalid" }, { ...lead, phone: "abcdefg" }, { ...lead, phone: "123" }, { ...lead, phone: "1".repeat(16) }, { ...lead, name: "x".repeat(121) }, { ...lead, company: "x".repeat(161) }, { ...lead, reportId: "unknown" }]) assert.ok(validateReportLead(body).error);
});

test("trims contact data and supports international phone formatting", () => {
  const result = validateReportLead({ ...lead, name: "  Test Visitor  ", phone: "+95 (9) 123-456-789" });
  assert.equal(result.lead?.name, "Test Visitor");
  assert.equal(result.error, undefined);
});

test("download waits for confirmed delivery and includes the selected report", async () => {
  let delivered = false;
  const result = await completeReportRequest(lead, links, async (saved, title) => {
    await Promise.resolve();
    assert.deepEqual(saved, lead);
    assert.equal(title, "Travel & Tourism");
    delivered = true;
  });
  assert.equal(delivered, true);
  assert.deepEqual(result, { status: 200, saved: true, downloadUrl: links["travel-tourism"] });
});

test("delivery failure never releases the download URL", async () => {
  const result = await completeReportRequest(lead, links, async () => { throw new Error("Provider unavailable"); });
  assert.equal(result.status, 502);
  assert.equal(result.downloadUrl, undefined);
});

test("valid requests are saved while missing or unsafe destinations never redirect", async () => {
  for (const url of [undefined, "", "/file.pdf", "http://example.com/file", "javascript:alert(1)", "https://user:secret@example.com/file"]) {
    let sent = false;
    const result = await completeReportRequest(lead, { all: url }, async () => { sent = true; });
    assert.equal(result.status, 202);
    assert.equal(result.downloadUrl, undefined);
    assert.equal(sent, true);
    assert.equal(result.saved, true);
  }
});

test("each of the 12 reports can use a shared destination or its own URL", async () => {
  assert.equal(reports.length, 12);
  for (const report of reports) {
    const individual = `https://downloads.example.com/${report.id}.pdf`;
    const result = await completeReportRequest({ ...lead, reportId: report.id }, { all: "https://downloads.example.com/all", [report.id]: individual }, async () => {});
    assert.equal(result.downloadUrl, individual);
    const shared = await completeReportRequest({ ...lead, reportId: report.id }, { all: "https://downloads.example.com/all" }, async () => {});
    assert.equal(shared.downloadUrl, "https://downloads.example.com/all");
  }
});

test("clearing a report link pauses its download even with a shared fallback", async () => {
  const result = await completeReportRequest(lead, { all: "https://downloads.example.com/all", [lead.reportId]: "" }, async (_lead, _title, ready) => assert.equal(ready, false));
  assert.equal(result.status, 202);
  assert.equal(result.downloadUrl, undefined);
});
