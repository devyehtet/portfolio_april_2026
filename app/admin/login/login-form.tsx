"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LuArrowRight, LuLockKeyhole, LuLoaderCircle } from "react-icons/lu";

export default function LoginForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: form.get("username"), password: form.get("password") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      window.location.replace("/admin");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to sign in."); setPending(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-[#050914] px-5 py-12 text-white">
    <div className="w-full max-w-md rounded-3xl border border-emerald-300/20 bg-[#0b1720] p-8 shadow-[0_30px_120px_#10b98110]">
      <Link href="/" className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">Ye Htet Aung / Admin</Link>
      <div className="mb-6 mt-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-300/10 text-emerald-300"><LuLockKeyhole size={23} aria-hidden="true" /></div>
      <h1 className="text-3xl font-bold tracking-tight">Your lead workspace.</h1><p className="mb-8 mt-3 text-sm leading-6 text-slate-400">Sign in to view report requests and download your leads.</p>
      <form onSubmit={login} method="post" action="/api/admin/login" className="space-y-5">
        <label className="block text-sm font-semibold">Username<input name="username" required autoComplete="username" maxLength={120} className="mt-2 w-full rounded-xl border border-white/15 bg-[#050d14] px-4 py-3 font-normal outline-none focus:border-emerald-300" /></label>
        <label className="block text-sm font-semibold">Password<input name="password" type="password" required autoComplete="current-password" maxLength={128} className="mt-2 w-full rounded-xl border border-white/15 bg-[#050d14] px-4 py-3 font-normal outline-none focus:border-emerald-300" /></label>
        {error && <p role="alert" className="rounded-xl bg-rose-300/10 p-3 text-sm text-rose-200">{error}</p>}
        <button disabled={pending} className="flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-300 px-4 py-3.5 text-sm font-bold text-[#050914] hover:bg-emerald-200 disabled:opacity-60">{pending ? <><LuLoaderCircle className="animate-spin" /> Signing in…</> : <>Sign in <LuArrowRight aria-hidden="true" /></>}</button>
      </form><Link href="/reports" className="mt-7 block text-center text-xs text-slate-400 hover:text-emerald-300">Back to the report library</Link>
    </div>
  </main>;
}
