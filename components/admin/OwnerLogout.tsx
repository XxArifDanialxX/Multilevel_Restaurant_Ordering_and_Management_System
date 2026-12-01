"use client";
import { useState } from "react";
export function OwnerLogout() {
  const [busy, setBusy] = useState(false);
  return <button type="button" disabled={busy} onClick={async () => {
    setBusy(true);
    const response = await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => null);
    if (response?.ok) window.location.replace("/admin/login");
    else setBusy(false);
  }} className="inline-flex min-h-[44px] shrink-0 items-center gap-2 owner-field rounded-xl px-3 text-xs font-bold text-text shadow-sm transition-colors hover:bg-surface-raised disabled:opacity-50">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg>
    <span className="hidden sm:inline">{busy ? "Memproses…" : "Log keluar"}</span>
    <span className="sm:hidden">{busy ? "…" : "Keluar"}</span>
  </button>;
}
