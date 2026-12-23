"use client";

import { useRef, useState, type FormEvent } from "react";
import { LuArrowDownToLine, LuArrowRight, LuCheck, LuFileChartColumn, LuLoaderCircle, LuLockKeyhole } from "react-icons/lu";
import { reports, validateReportLead } from "@/lib/report-access";

type Report = (typeof reports)[number];
const filters = ["All reports", "Travel & living", "Money & commerce", "Everyday essentials", "Work & opportunity"];

export default function ReportLibrary() {
  const [filter, setFilter] = useState("All reports");
  const [selected, setSelected] = useState<Report>(reports[0]);
  const [status, setStatus] = useState<"idle" | "sending" | "ready" | "saved">("idle");
  const [error, setError] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  function chooseReport(report: Report) {
    requestId.current += 1;
    setSelected(report);
    setStatus("idle");
    setError("");
    setDownloadUrl("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    nameRef.current?.focus({ preventScroll: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const currentRequest = ++requestId.current;
    const data = new FormData(event.currentTarget);
    const payload = { name: data.get("name"), email: data.get("email"), phone: data.get("phone"), company: data.get("company"), reportId: selected.id };
    const validation = validateReportLead(payload);
    if (validation.error) { setError(validation.error); return; }
    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/report-download", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(25000), body: JSON.stringify(payload) });
      const result = await response.json();
      if (currentRequest !== requestId.current) return;
      if (response.status === 202 && result.saved) { setStatus("saved"); setSavedMessage(result.message); return; }
      if (!response.ok || typeof result.downloadUrl !== "string") throw new Error(result.error || "Unable to start your download. Please try again.");
      setDownloadUrl(result.downloadUrl);
      setStatus("ready");
      window.location.assign(result.downloadUrl);
    } catch (failure) {
      if (currentRequest !== requestId.current) return;
      setError(failure instanceof Error ? failure.message : "Please try again.");
      setStatus("idle");
    }
  }

  return <main>
    <section className="relative overflow-hidden border-b border-emerald-300/10 px-5 pb-14 pt-14 md:pb-20 md:pt-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(52,211,153,0.18),transparent_55%)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.3fr_0.7fr]">
        <div><p className="mb-6 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-300" /> The research collection</p>
          <h1 className="max-w-3xl text-5xl font-black leading-[1.03] tracking-[-0.055em] md:text-7xl">Your next insight.<br /><span className="bg-gradient-to-r from-emerald-200 to-teal-400 bg-clip-text text-transparent">One report away.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 md:text-lg">Explore the industry report library. Pick the sector that matters to your business, share your details, and go straight to the download.</p>
          <p lang="my" className="mt-4 max-w-xl text-sm leading-8 text-slate-400">မိမိလိုချင်တဲ့ Report ကို ရွေးပါ။ အမည်၊ Email၊ ဖုန်းနံပါတ်နဲ့ ကုမ္ပဏီအမည် ဖြည့်ပြီး Download ရယူနိုင်ပါတယ်။</p>
          <a href="#library" className="mt-7 inline-flex items-center gap-3 rounded-full bg-emerald-300 px-6 py-3.5 text-sm font-bold text-[#050914] transition hover:bg-emerald-200">Explore the reports <LuArrowDownToLine aria-hidden="true" /></a>
        </div>
        <div aria-hidden="true" className="relative mx-auto hidden w-full max-w-sm px-5 py-6 sm:block">
          <div className="absolute inset-5 rotate-6 rounded-3xl border border-emerald-300/20 bg-emerald-300/[0.04]" />
          <div className="relative -rotate-3 rounded-3xl border border-emerald-300/30 bg-[#0c1c21] p-8 shadow-[0_24px_90px_#10b98115]">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-200"><span>Ye Htet Aung</span><LuFileChartColumn size={22} /></div>
            <div className="mb-10 mt-12 text-4xl font-black leading-tight tracking-tight">A broader view.<br /><span className="text-emerald-300">A clearer move.</span></div>
            <div className="flex h-20 items-end gap-3 border-b border-white/15 pb-0">{[30, 50, 42, 70, 58, 90, 100].map((height, index) => <div key={index} className="flex-1 rounded-t bg-gradient-to-t from-emerald-500/25 to-emerald-300/80" style={{ height: `${height}%` }} />)}</div>
            <div className="mt-5 flex justify-between text-xs text-slate-400"><span>Industry report library</span><span>12 sectors</span></div>
          </div>
        </div>
      </div>
    </section>
    <section id="library" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 md:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">Find your focus</p><h2 className="mt-3 text-3xl font-bold tracking-tight">The report library</h2></div><span className="text-sm text-slate-400">12 industries. Choose your report.</span></div>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div><div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter reports by sector">{filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${filter === item ? "border-emerald-300 bg-emerald-300 text-[#050914]" : "border-white/10 bg-white/[0.025] text-slate-300 hover:border-emerald-300/40"}`}>{item}</button>)}</div>
          <div className="grid gap-4 sm:grid-cols-2">{reports.filter((report) => filter === "All reports" || report.group === filter).map((report) => {
            const active = selected.id === report.id;
            return <button type="button" key={report.id} aria-pressed={active} onClick={() => chooseReport(report)} className={`group flex min-h-56 flex-col rounded-2xl border p-6 text-left transition hover:-translate-y-0.5 hover:border-emerald-300/50 ${active ? "border-emerald-300/60 bg-emerald-300/[0.08]" : "border-white/10 bg-white/[0.025]"}`}>
              <div className="mb-7 flex w-full items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300/15 bg-emerald-300/10 text-emerald-300"><LuFileChartColumn size={20} /></span><span className="font-mono text-xs text-slate-500">{String(reports.indexOf(report) + 1).padStart(2, "0")}</span></div>
              <span className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{report.group}</span><h3 className="text-lg font-bold leading-snug">{report.title}</h3><span className="mt-auto flex items-center gap-2 pt-5 text-xs font-semibold text-emerald-300">{active ? <><LuCheck aria-hidden="true" /> Selected report</> : <>Get this report <LuArrowRight aria-hidden="true" /></>}</span>
            </button>;
          })}</div>
        </div>
        <form ref={formRef} method="post" action="/api/report-download" onSubmit={submit} className="order-first scroll-mt-24 rounded-3xl border border-emerald-300/25 bg-[#0b1720] p-6 lg:sticky lg:top-28 lg:order-none md:p-7">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-200"><LuLockKeyhole aria-hidden="true" /> Download access</span>
          <h2 className="text-2xl font-bold tracking-tight">Get the full report.</h2><p className="mt-2 text-sm leading-6 text-slate-400">Complete all four fields to continue to your download.</p>
          <div className="my-6 rounded-xl border border-white/10 bg-white/[0.035] p-4"><label htmlFor="selected-report" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Your selected report</label><select id="selected-report" value={selected.id} disabled={status === "sending"} onChange={(event) => chooseReport(reports.find((report) => report.id === event.target.value)!)} className="w-full rounded-lg border border-white/15 bg-[#0b1720] px-2 py-2 text-sm font-semibold text-emerald-200 focus:outline-emerald-300">{reports.map((report) => <option key={report.id} value={report.id}>{report.title}</option>)}</select></div>
          <fieldset disabled={status === "sending"} className="space-y-4 disabled:opacity-60">
            {([{ name: "name", label: "Full name", placeholder: "Your full name", type: "text", autocomplete: "name", max: 120 }, { name: "email", label: "Email address", placeholder: "you@company.com", type: "email", autocomplete: "email", max: 254 }, { name: "phone", label: "Phone number", placeholder: "+66 81 234 5678", type: "tel", autocomplete: "tel", max: 40 }, { name: "company", label: "Company name", placeholder: "Your company or business", type: "text", autocomplete: "organization", max: 160 }] as const).map((field) => <label className="block" key={field.name}><span className="mb-2 block text-xs font-semibold text-slate-200">{field.label} <span className="text-emerald-300" aria-hidden="true">*</span></span><input ref={field.name === "name" ? nameRef : undefined} required name={field.name} type={field.type} autoComplete={field.autocomplete} maxLength={field.max} pattern={field.type === "text" ? ".*\\S.*" : undefined} placeholder={field.placeholder} className="w-full rounded-xl border border-white/15 bg-[#050d14] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/15" /></label>)}
            <p className="text-xs leading-6 text-slate-400">We use these details to process your report request and contact you about it. Sending this form does not subscribe you to a newsletter.</p>
            <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 py-4 text-sm font-bold text-[#050914] transition hover:bg-emerald-200 disabled:cursor-wait" disabled={status === "sending" || status === "saved"}>{status === "saved" ? <><LuCheck aria-hidden="true" /> Request saved</> : status === "sending" ? <><LuLoaderCircle className="animate-spin" aria-hidden="true" /> Preparing your download…</> : <>Get the report <LuArrowDownToLine aria-hidden="true" /></>}</button>
          </fieldset>
          <div aria-live="polite" aria-atomic="true">{error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm leading-6 text-rose-200">{error}</p>}{status === "saved" && <p role="status" className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3 text-sm leading-6 text-emerald-200">{savedMessage}</p>}{status === "ready" && <p className="mt-4 text-sm leading-6 text-emerald-200">Your request is saved. Opening your download… <a href={downloadUrl} className="font-bold underline">Continue to download</a></p>}</div>
          <p className="mt-5 text-center text-[11px] leading-5 text-slate-500">All fields are required · Opens after submission</p>
        </form>
      </div>
    </section>
  </main>;
}
