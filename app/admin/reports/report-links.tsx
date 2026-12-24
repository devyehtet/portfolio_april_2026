"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

type ReportLink = { id: string; title: string; group: string; url: string; updatedAt: string | null };

function LinkEditor({ report }: { report: ReportLink }) {
  const [url, setUrl] = useState(report.url);
  const [saved, setSaved] = useState(report);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true; setPending(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/report-links", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reportId: report.id, url }) });
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to save this link.");
      setUrl(body.url); setSaved({ ...report, url: body.url, updatedAt: body.updatedAt });
      setNotice(body.url ? "Link saved. New requests will use this link immediately." : "Link cleared. Visitors can still submit their details; downloads will wait for a link.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to save this link."); }
    finally { busy.current = false; setPending(false); }
  }
  return <form onSubmit={save} aria-label={report.title} className="rounded-2xl border border-white/10 bg-[#0b1720] p-5 sm:p-6">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{report.group}</p><h2 className="text-lg font-bold">{report.title}</h2></div><span className={`rounded-full px-3 py-1 text-xs ${saved.url ? "bg-emerald-300/10 text-emerald-200" : "bg-amber-300/10 text-amber-200"}`}>{saved.url ? "Download ready" : "Awaiting link"}</span></div>
    <label className="block text-xs font-semibold text-slate-300" htmlFor={`link-${report.id}`}>Download URL</label>
    <div className="mt-2 flex flex-col gap-3 sm:flex-row"><input id={`link-${report.id}`} type="url" inputMode="url" autoComplete="off" maxLength={2048} placeholder="https://drive.google.com/…" value={url} disabled={pending} onChange={(event) => { setUrl(event.target.value); setNotice(""); setError(""); }} className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050d14] px-3 py-3 text-sm text-white outline-none focus:border-emerald-300 disabled:opacity-50" /><button disabled={pending || url === saved.url} className="rounded-xl bg-emerald-300 px-5 py-3 text-sm font-bold text-[#050914] hover:bg-emerald-200 disabled:opacity-40">{pending ? "Saving…" : "Save link"}</button></div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400"><span>{saved.updatedAt ? `Saved ${new Date(saved.updatedAt).toLocaleString()}` : "No dashboard changes yet"}</span>{saved.url && <a href={saved.url} target="_blank" rel="noopener noreferrer" className="text-emerald-300 hover:underline">Open saved link ↗</a>}</div>
    {error && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}{notice && <p role="status" className="mt-4 text-sm text-emerald-200">{notice}</p>}
  </form>;
}

export default function ReportLinks() {
  const [reports, setReports] = useState<ReportLink[] | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/report-links", { cache: "no-store", signal: controller.signal }).then(async (response) => {
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to load report links.");
      setReports(body.reports);
    }).catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [retry]);
  return <main className="min-h-screen bg-[#050914] text-white"><header className="border-b border-white/10 bg-[#09121b]"><nav aria-label="Admin navigation" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-6"><Link href="/admin" className="text-sm font-bold">← Lead dashboard</Link><Link href="/reports" className="text-xs text-slate-300 hover:text-white">View landing page ↗</Link></nav></header><div className="mx-auto max-w-5xl px-5 py-10"><p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">Report settings</p><h1 className="mt-3 text-4xl font-bold tracking-tight">Report download links</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">Add or update a link for each report, then choose Save link. Changes apply immediately after visitors submit the lead form. Use an HTTPS link that visitors can access, such as a publicly shared Google Drive file.</p><p className="mb-8 mt-3 text-xs leading-6 text-slate-400">To pause a report download, clear its URL and save. Contact details will still be collected.</p>{error ? <div role="alert" className="rounded-xl bg-rose-300/10 p-5 text-rose-200"><p>{error}</p><button onClick={() => { setError(""); setRetry((value) => value + 1); }} className="mt-3 underline">Try again</button></div> : reports ? <div className="grid gap-4">{reports.map((report) => <LinkEditor key={report.id} report={report} />)}</div> : <p role="status" className="py-16 text-center text-slate-400">Loading report links…</p>}</div></main>;
}
