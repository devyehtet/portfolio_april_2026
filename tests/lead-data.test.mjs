import assert from "node:assert/strict";
import { test } from "node:test";
import { csvCell, leadCsv, readLeadFilters } from "../lib/lead-data.ts";

test("CSV quotes commas, newlines, quotes, and preserves Burmese text", () => {
  assert.equal(csvCell('A, "B"\nမြန်မာ'), '"A, ""B""\nမြန်မာ"');
  const csv = leadCsv([{ id: "test", createdAt: "2026-12-23T00:00:00.000Z", name: "မြန်မာ", email: "test@example.com", phone: "+66 812345678", company: "Example, Ltd", reportId: "travel-tourism", reportTitle: "Travel & Tourism", downloadReady: false }]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"မြန်မာ"'));
  assert.ok(csv.includes('"\'+66 812345678"'));
  assert.ok(csv.includes('"Awaiting download link"'));
  assert.equal(csv.endsWith("\r\n"), true);
});

test("CSV text cannot start a spreadsheet formula", () => {
  for (const value of ["=1+1", "+123", "-123", "@SUM(1)", "  =1", "\t=1", "\rtext", "\u0000=1"]) assert.ok(csvCell(value).startsWith('"\''), value);
  assert.equal(csvCell("Ordinary company"), '"Ordinary company"');
});

test("filter parsing bounds search and pagination and ignores malformed dates", () => {
  assert.deepEqual(readLeadFilters(new URLSearchParams("page=-10&from=invalid&to=2026-12-23&search=%20Example%20")), { search: "Example", report: "", from: "", to: "2026-12-23", page: 1 });
  assert.equal(readLeadFilters(new URLSearchParams("page=Infinity")).page, 100000);
  assert.equal(readLeadFilters(new URLSearchParams({ search: "x".repeat(500) })).search.length, 200);
});
