"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LuArrowDownToLine, LuArrowLeft, LuArrowRight, LuFileChartColumn, LuLogOut, LuRefreshCw, LuSearch, LuTrash2, LuUsers } from "react-icons/lu";
import { reports } from "@/lib/report-access";
import type { StoredLead } from "@/lib/lead-data";
import DeleteLeadDialog from "./delete-lead-dialog";

type Results = { leads: StoredLead[]; total: number; page: number; pageSize: number; stats: { total: number; contacts: number; reports: number; today: number } };
const initialFilters = { search: "", report: "", from: "", to: "" };
export default function LeadDashboard() {
  const [filters, setFilters] = useState(initialFilters);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [results, setResults] = useState<Results | null>(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const deleteBusy = useRef(false);
  const [deleteTarget, setDeleteTarget] = useState<StoredLead | null>(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(query); params.set("page", String(page));
    fetch(`/api/admin/leads?${params}`, { cache: "no-store", signal: controller.signal }).then(async (response) => {
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to load leads.");
      if (!controller.signal.aborted) { setResults(body); setPending(false); }
    }).catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setResults(null); setPending(false); } });
    return () => controller.abort();
  }, [query, page, refresh]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (filters.from && filters.to && filters.from > filters.to) { setError("Choose an end date on or after the start date."); return; }
    setPending(true); setError(""); setPage(1); setQuery(new URLSearchParams(filters).toString()); setRefresh((value) => value + 1);
  }
  async function downloadCsv() {
    if (exporting) return;
    setExporting(true); setError("");
    try {
      const response = await fetch(`/api/admin/leads/export?${query}`, { cache: "no-store" });
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || "Unable to download CSV."); }
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = `report-leads-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to download CSV."); }
    finally { setExporting(false); }
  }
  async function deleteLead(lead: StoredLead) {
    if (deleteBusy.current || deleteTarget?.id !== lead.id) return;
    setDeleteError("");
    deleteBusy.current = true;
    setDeletingId(lead.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/leads", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id, confirmed: true }),
      });
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to delete the lead.");
      setDeleteTarget(null);
      setNotice(`Deleted ${lead.name}.`);
      setPending(true);
      setPage(Math.min(results?.page ?? page, Math.max(1, Math.ceil(((results?.total ?? 1) - 1) / 25))));
      setRefresh((value) => value + 1);
    } catch (failure) {
      setDeleteError(failure instanceof Error ? failure.message : "Unable to delete the lead. Please try again.");
    } finally {
      deleteBusy.current = false;
      setDeletingId(null);
    }
  }
  async function logout() {
    setLogoutPending(true); setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      window.location.replace("/admin/login");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to sign out."); setLogoutPending(false); }
  }
  const stats = results?.stats;
  const totalPages = Math.max(1, Math.ceil((results?.total ?? 0) / 25));
  const visiblePage = results?.page ?? page;
  const filterActive = !!query && [...new URLSearchParams(query).values()].some(Boolean);
  const inputStyle = "w-full rounded-xl border border-white/15 bg-[#050d14] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-300";
  return <main className="min-h-screen bg-[#050914] text-white">
    <header className="border-b border-white/10 bg-[#09121b]"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5"><Link href="/admin" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-300 text-[#050914]"><LuFileChartColumn size={22} /></span><span><span className="block text-sm font-bold">Ye Htet Aung</span><span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">Lead workspace</span></span></Link><div className="flex items-center gap-5"><Link className="text-xs font-semibold text-emerald-300 hover:text-emerald-200" href="/admin/reports">Report links</Link><Link className="text-xs text-slate-400 hover:text-white" href="/reports">View landing page ↗</Link><button onClick={logout} disabled={logoutPending} className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50"><LuLogOut /> {logoutPending ? "Signing out…" : "Sign out"}</button></div></div></header>
    <div className="mx-auto max-w-7xl px-5 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5"><div><p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">Report downloads</p><h1 className="text-4xl font-bold tracking-tight">Every request. In one place.</h1><p className="mt-3 text-sm leading-6 text-slate-400">View your contacts, find the right report leads, and export your list.</p></div><button onClick={downloadCsv} disabled={exporting || pending || !results?.total} className="inline-flex items-center gap-2 rounded-xl bg-emerald-300 px-5 py-3 text-sm font-bold text-[#050914] hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"><LuArrowDownToLine />{exporting ? "Preparing CSV…" : "Download CSV"}</button></div>
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Total requests", stats?.total], ["Unique contacts", stats?.contacts], ["Today · UTC", stats?.today], ["Reports requested", stats?.reports]].map(([title, value]) => <div key={title} className="rounded-2xl border border-white/10 bg-[#0b1720] p-5"><p className="text-xs text-slate-400">{title}</p><p className="mt-3 text-3xl font-bold tracking-tight text-emerald-200">{value === undefined ? "—" : Number(value).toLocaleString()}</p></div>)}</div>
      <section aria-label="Lead requests" className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1720]">
        <form onSubmit={apply} className="border-b border-white/10 p-5"><div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <label className="block text-xs font-semibold text-slate-300">Search contacts<div className="relative mt-2"><LuSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-500" /><input className={`${inputStyle} pl-9`} placeholder="Name, email, phone, company" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} maxLength={200} /></div></label>
          <label className="block text-xs font-semibold text-slate-300">Report<select className={`${inputStyle} mt-2`} value={filters.report} onChange={(event) => setFilters({ ...filters, report: event.target.value })}><option value="">All reports</option>{reports.map((report) => <option key={report.id} value={report.id}>{report.title}</option>)}</select></label>
          <label className="block text-xs font-semibold text-slate-300">From · UTC<input type="date" className={`${inputStyle} mt-2`} value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></label>
          <label className="block text-xs font-semibold text-slate-300">To · UTC<input type="date" className={`${inputStyle} mt-2`} value={filters.to} min={filters.from || undefined} onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></label>
          <button className="rounded-xl border border-emerald-300/25 bg-emerald-300/10 px-5 py-2.5 text-sm font-bold text-emerald-200 hover:bg-emerald-300/20">Apply filters</button>
        </div><div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-400"><span>{results ? `${results.total.toLocaleString()} matching requests` : "Loading your requests…"}{filterActive ? " · Filtered view" : " · All reports"}</span><div className="flex gap-4"><button type="button" onClick={() => { setFilters(initialFilters); setQuery(""); setPage(1); setPending(true); setError(""); setRefresh((value) => value + 1); }} className="hover:text-white">Clear filters</button><button type="button" disabled={pending} onClick={() => { setPending(true); setError(""); setRefresh((value) => value + 1); }} className="flex items-center gap-1.5 hover:text-white disabled:opacity-50"><LuRefreshCw className={pending ? "animate-spin" : ""} /> Refresh</button></div></div></form>
        <div aria-live="polite">{notice && <p role="status" className="m-5 rounded-xl bg-emerald-300/10 p-4 text-sm text-emerald-200">{notice}</p>}{error && <p role="alert" className="m-5 rounded-xl bg-rose-300/10 p-4 text-sm text-rose-200">{error}</p>}</div>
        {pending ? <p role="status" className="px-5 py-20 text-center text-sm text-slate-400">Loading leads…</p> : results?.leads.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Report lead requests. All dates are UTC.</caption><thead className="border-b border-white/10 bg-white/[0.025] text-[10px] uppercase tracking-wider text-slate-400"><tr>{["Submitted · UTC", "Name", "Email", "Phone", "Company", "Report", "Status", "Actions"].map((title) => <th scope="col" className="whitespace-nowrap px-5 py-4 font-semibold" key={title}>{title}</th>)}</tr></thead><tbody>{results.leads.map((lead) => <tr key={lead.id} className="border-b border-white/[0.06] align-top hover:bg-white/[0.025]"><td className="whitespace-nowrap px-5 py-4 text-xs text-slate-400">{new Date(lead.createdAt).toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })}</td><td className="min-w-36 px-5 py-4 font-semibold [overflow-wrap:anywhere]">{lead.name}</td><td className="max-w-60 px-5 py-4 text-slate-300 [overflow-wrap:anywhere]">{lead.email}</td><td className="whitespace-nowrap px-5 py-4 text-slate-300">{lead.phone}</td><td className="min-w-36 px-5 py-4 text-slate-300 [overflow-wrap:anywhere]">{lead.company}</td><td className="min-w-48 px-5 py-4 text-slate-300">{lead.reportTitle}</td><td className="px-5 py-4"><span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${lead.downloadReady ? "bg-emerald-300/10 text-emerald-200" : "bg-amber-300/10 text-amber-200"}`}>{lead.downloadReady ? "Download ready" : "Awaiting link"}</span></td><td className="px-5 py-4"><button type="button" aria-label={`Delete lead ${lead.name}`} disabled={deletingId !== null} onClick={() => { setDeleteError(""); setDeleteTarget(lead); }} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/20 bg-rose-300/5 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:border-rose-300/50 hover:bg-rose-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300 disabled:cursor-wait disabled:opacity-40"><LuTrash2 aria-hidden="true" />{deletingId === lead.id ? "Deleting…" : "Delete"}</button></td></tr>)}</tbody></table></div> : !error && <div className="px-5 py-20 text-center"><LuUsers className="mx-auto mb-4 text-emerald-300/60" size={32} /><h2 className="text-lg font-bold">{filterActive ? "No matching requests" : "Your next lead starts here."}</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">{filterActive ? "Try another report, search term, or date range." : "New report requests will appear here with the visitor’s contact details and selected report."}</p><Link href="/reports" className="mt-5 inline-block text-sm font-semibold text-emerald-300">Open report landing page →</Link></div>}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4 text-xs text-slate-400"><p>Page {visiblePage} of {totalPages} · 25 per page</p><div className="flex gap-2"><button aria-label="Previous page" disabled={pending || visiblePage <= 1} onClick={() => { setPending(true); setError(""); setPage(visiblePage - 1); }} className="rounded-lg border border-white/15 p-2 hover:text-white disabled:opacity-30"><LuArrowLeft /></button><button aria-label="Next page" disabled={pending || visiblePage >= totalPages} onClick={() => { setPending(true); setError(""); setPage(visiblePage + 1); }} className="rounded-lg border border-white/15 p-2 hover:text-white disabled:opacity-30"><LuArrowRight /></button></div></div>
      </section><p className="mt-5 text-xs leading-6 text-slate-500">CSV exports include all matching requests across pages. Contact data is visible only after admin sign-in.</p>
    </div>
    <DeleteLeadDialog lead={deleteTarget} pending={deletingId !== null} error={deleteError} onCancel={() => { if (!deleteBusy.current) setDeleteTarget(null); }} onConfirm={() => { if (deleteTarget) void deleteLead(deleteTarget); }} />
  </main>;
}
