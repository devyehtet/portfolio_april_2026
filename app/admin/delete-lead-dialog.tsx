"use client";

import { useEffect, useRef } from "react";
import { LuTrash2 } from "react-icons/lu";
import type { StoredLead } from "@/lib/lead-data";

type Props = {
  lead: StoredLead | null;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteLeadDialog({ lead, pending, error, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!lead || !element) return;
    const previousFocus = document.activeElement;
    element.showModal();
    cancelButton.current?.focus();
    return () => {
      element.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [lead]);

  return <dialog ref={dialog} role="alertdialog" aria-labelledby="delete-lead-title" aria-describedby="delete-lead-description" onCancel={(event) => { event.preventDefault(); if (!pending) onCancel(); }} className="fixed inset-0 m-auto w-[calc(100%-2.5rem)] max-w-md rounded-3xl border border-rose-300/25 bg-[#0b1720] p-7 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm">
    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-300/10 text-rose-200"><LuTrash2 aria-hidden="true" size={23} /></div>
    <h2 id="delete-lead-title" className="text-2xl font-bold tracking-tight">Delete this lead?</h2>
    <p id="delete-lead-description" className="mt-3 text-sm leading-6 text-slate-300">This permanently removes this request from your dashboard and future CSV exports. This cannot be undone.</p>
    {lead && <dl className="my-6 space-y-3 rounded-2xl border border-white/10 bg-[#050d14] p-4 text-sm [overflow-wrap:anywhere]">
      <div><dt className="text-xs text-slate-400">Name</dt><dd className="mt-1 font-semibold">{lead.name}</dd></div>
      <div><dt className="text-xs text-slate-400">Email</dt><dd className="mt-1">{lead.email}</dd></div>
      <div><dt className="text-xs text-slate-400">Report</dt><dd className="mt-1 text-emerald-200">{lead.reportTitle}</dd></div>
    </dl>}
    {error && <p role="alert" className="mb-5 rounded-xl bg-rose-300/10 p-3 text-sm text-rose-200">{error}</p>}
    <div className="flex justify-end gap-3">
      <button ref={cancelButton} type="button" disabled={pending} onClick={onCancel} className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 disabled:opacity-40">Cancel</button>
      <button type="button" disabled={pending} onClick={onConfirm} className="inline-flex items-center gap-2 rounded-xl bg-rose-400 px-5 py-3 text-sm font-bold text-[#200711] hover:bg-rose-300 disabled:cursor-wait disabled:opacity-50"><LuTrash2 aria-hidden="true" />{pending ? "Deleting…" : "Delete lead"}</button>
    </div>
  </dialog>;
}
