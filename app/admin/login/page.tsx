"use client";
import { useState } from "react";
import { BrandLogo } from "@/components/shared/BrandLogo";

async function loginError(response: Response) {
  if (response.status === 401) return "E-mel atau kata laluan tidak sah.";
  if (response.status === 429) return "Terlalu banyak percubaan. Cuba lagi dalam 15 minit.";
  if (response.status === 403) return "Permintaan log masuk ditolak. Muat semula halaman dan cuba lagi pada alamat yang sama.";
  const body: { error?: string } = await response.json().catch(() => ({}));
  if (body.error === "database_unavailable") return "Pangkalan data tidak dapat dihubungi. Pastikan PostgreSQL berjalan.";
  if (body.error === "migration_required") return "Struktur pangkalan data belum dikemas kini. Jalankan npm run db:migrate.";
  if (response.status === 400) return "Semak format e-mel dan cuba lagi.";
  return `Pelayan menghadapi masalah (HTTP ${response.status}). Semak terminal aplikasi dan cuba lagi.`;
}

export default function OwnerLogin() {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try { const response = await fetch("/api/admin/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      if (!response.ok) { setError(await loginError(response)); return; }
      window.location.replace("/admin");
    } catch { setError("Sambungan gagal. Cuba semula."); } finally { setBusy(false); }
  }
  return <main className="owner-ui grid min-h-dvh place-items-center px-4 py-10"><form onSubmit={submit} className="owner-glass w-full max-w-md rounded-[24px] p-6 sm:p-8"><div className="mb-8 flex items-center gap-3"><BrandLogo decorative priority className="h-16 w-16" /><div><p className="text-sm font-extrabold">Dayana Tomyam &amp; Western</p><p className="text-xs text-text-muted">Panel Pemilik</p></div></div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#fdba74]">Panel Pemilik</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text">Selamat kembali, pemilik.</h1><p className="mt-2 text-sm text-text-muted">Log masuk untuk melihat jualan dan mengurus operasi.</p><label className="mt-7 block text-sm font-bold" htmlFor="email">E-mel</label><input id="email" name="email" type="email" autoComplete="username" required className="owner-field mt-2 min-h-[48px] w-full rounded-xl px-3 text-base"/><label className="mt-4 block text-sm font-bold" htmlFor="password">Kata laluan</label><input id="password" name="password" type="password" autoComplete="current-password" required className="owner-field mt-2 min-h-[48px] w-full rounded-xl px-3 text-base"/>{error && <p role="alert" className="mt-4 rounded-xl bg-chip-danger-bg p-3 text-sm text-danger-fg">{error}</p>}<button disabled={busy} className="owner-action mt-7 min-h-[48px] w-full rounded-xl font-bold transition-colors disabled:opacity-50">{busy ? "Memproses…" : "Log masuk"}</button></form></main>;
}
