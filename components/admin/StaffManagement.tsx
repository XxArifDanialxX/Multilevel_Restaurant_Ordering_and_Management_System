"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@/components/ui/icons";

type Row = Record<string, unknown>;
type System = "cashier" | "kitchen";
type StaffAction = "grant" | "regenerate" | "revoke" | "reactivate" | "deactivate" | "remove";
type PendingAction = { staff: Row; kind: StaffAction; system?: System };
type GeneratedPin = { code: string; name: string; system: System };

const text = (value: unknown) => String(value ?? "");
const count = (value: unknown) => Number(value ?? 0);
const primaryButton = "owner-action inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:opacity-50";
const quietButton = "owner-field inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 text-sm font-bold text-text transition-colors hover:bg-white/10 disabled:opacity-50";
const dangerButton = "owner-danger inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 text-sm font-bold text-danger-fg transition-colors hover:bg-[#e2634f]/20 disabled:opacity-50";
const fieldClass = "owner-field mt-1.5 min-h-[44px] w-full rounded-xl px-3 text-sm text-text md:text-base";

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
}

function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKey); };
  }, [close]);

  return createPortal(<div role="dialog" aria-modal="true" aria-label={title} className="owner-overlay fixed inset-0 z-50 flex items-center justify-center p-4">
    <div ref={panel} onKeyDown={event => { if (event.key !== "Tab") return; const controls = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled)'); if (!controls?.length) return; const first = controls[0], last = controls[controls.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }} className="owner-modal max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[24px] p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#fdba74]">Pengurusan pekerja</p><h2 className="mt-1 text-xl font-extrabold tracking-tight text-text">{title}</h2></div>
        <button type="button" autoFocus aria-label="Tutup" onClick={close} className="owner-field flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted hover:bg-white/10"><IconX size={18} strokeWidth={2.25} /></button>
      </div>
      {children}
    </div>
  </div>, document.getElementById("owner-modal-root")!);
}

function PermissionStatus({ label, approved }: { label: string; approved: boolean }) {
  return <div className="flex items-center justify-between gap-3 border-t border-border/70 py-3 text-sm md:text-base">
    <span className="font-semibold text-text">{label}</span>
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${approved ? "bg-chip-success-bg text-chip-success-fg" : "bg-muted text-text-muted"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${approved ? "bg-success" : "bg-text-subtle"}`} />{approved ? "Dibenarkan" : "Tiada akses"}
    </span>
  </div>;
}

function StaffCard({ staff, open }: { staff: Row; open: () => void }) {
  const name = text(staff.name);
  const active = Boolean(staff.is_active);
  return <article className="owner-glass owner-staff-card flex min-w-0 flex-col rounded-[20px] p-5">
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#a3b18a] text-sm font-extrabold text-[#0c0a08]">{initials(name)}</span>
      <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-text md:text-base">{name}</h3><p className="mt-0.5 text-xs font-semibold tracking-wide text-text-muted">{text(staff.staff_code)}</p></div>
      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${active ? "bg-chip-success-bg text-chip-success-fg" : "bg-chip-danger-bg text-chip-danger-fg"}`}>{active ? "Aktif" : "Tidak aktif"}</span>
    </div>
    <p className="mb-2 mt-5 text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#fdba74]">{text(staff.job_title)}</p>
    <div className="mb-5"><PermissionStatus label="Cashier" approved={active && Boolean(staff.cashier_access)} /><PermissionStatus label="Kitchen" approved={active && Boolean(staff.kitchen_access)} /></div>
    <button type="button" onClick={open} className={`${primaryButton} mt-auto w-full`}>Urus pekerja <span aria-hidden="true">↗</span></button>
  </article>;
}

function actionCopy(pending: PendingAction) {
  const name = text(pending.staff.name);
  const system = pending.system === "cashier" ? "Cashier" : "Kitchen";
  switch (pending.kind) {
    case "grant": return { title: `Benarkan akses ${system}?`, detail: `${name} akan menerima PIN ${system} baharu. PIN ini hanya dipaparkan sekali.`, button: "Benarkan & jana PIN", danger: false };
    case "regenerate": return { title: `Jana semula PIN ${system}?`, detail: `PIN ${system} lama untuk ${name} akan berhenti berfungsi serta-merta.`, button: "Jana semula PIN", danger: false };
    case "revoke": return { title: `Batalkan akses ${system}?`, detail: `${name} tidak lagi boleh menggunakan sistem ${system}. Sesi aktif untuk sistem ini juga akan dibatalkan.`, button: "Batalkan akses", danger: true };
    case "reactivate": return { title: "Aktifkan semula pekerja?", detail: `Akaun ${name} akan aktif semula tanpa sebarang akses Cashier atau Kitchen.`, button: "Aktifkan semula", danger: false };
    case "deactivate": return { title: "Nyahaktifkan pekerja?", detail: `${name} akan dilog keluar. Semua akses sistem dan PIN akan dibatalkan.`, button: "Nyahaktifkan", danger: true };
    case "remove": return { title: "Padam pekerja?", detail: `Akaun ${name} akan dinyahaktifkan dan semua akses dibatalkan. Rekod aktiviti lampau kekal disimpan.`, button: "Padam pekerja", danger: true };
  }
}

export function StaffManagement({ items, onAction }: { items: Row[]; onAction: (target: string, method: string, body: Row) => Promise<Row | null> }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<Row | null>(null);
  const [profile, setProfile] = useState<Row | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [pin, setPin] = useState<GeneratedPin | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const filtered = items.filter(staff => {
    const matches = `${text(staff.name)} ${text(staff.staff_code)} ${text(staff.job_title)}`.toLowerCase().includes(query.toLowerCase());
    return matches && (filter === "" || filter === "active" && Boolean(staff.is_active) || filter === "inactive" && !staff.is_active || filter === "cashier" && Boolean(staff.cashier_access) || filter === "kitchen" && Boolean(staff.kitchen_access) || filter === "both" && Boolean(staff.cashier_access) && Boolean(staff.kitchen_access));
  });

  function request(staff: Row, kind: StaffAction, system?: System) { setError(""); setPending({ staff, kind, system }); }

  async function confirmAction() {
    if (!pending || busy) return;
    setBusy(true);
    setError("");
    try {
      const { staff, kind, system } = pending;
      let result: Row | null;
      if (system) result = await onAction("staff-permissions", "POST", { staffId: count(staff.id), system, action: kind });
      else if (kind === "remove") result = await onAction("staff", "DELETE", { id: count(staff.id) });
      else result = await onAction("staff", "PATCH", { id: count(staff.id), name: text(staff.name), jobTitle: text(staff.job_title), phone: staff.phone ?? null, isActive: kind === "reactivate" });
      if (!result) { setError("Tindakan tidak berjaya. Sila cuba semula."); return; }
      if (system && (kind === "grant" || kind === "regenerate")) {
        if (typeof result.pin !== "string") { setError("PIN baharu tidak diterima. Sila jana semula PIN."); return; }
        setCopied(false);
        setCopyFailed(false);
        setPin({ code: result.pin, name: text(staff.name), system });
      }
      setPending(null);
      setSelected(null);
    } catch { setError("Sambungan gagal. Sila cuba semula."); }
    finally { setBusy(false); }
  }

  return <>
    <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
      <input aria-label="Cari pekerja" value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari nama, ID atau jawatan" className={fieldClass} />
      <select aria-label="Tapis pekerja" value={filter} onChange={event => setFilter(event.target.value)} className={fieldClass}>
        <option value="">Semua pekerja</option><option value="active">Aktif</option><option value="inactive">Tidak aktif</option><option value="cashier">Akses Cashier</option><option value="kitchen">Akses Kitchen</option><option value="both">Kedua-dua akses</option>
      </select>
    </div>
    {filtered.length ? <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map(staff => <StaffCard key={count(staff.id)} staff={staff} open={() => setSelected(staff)} />)}</div> : <p className="owner-row rounded-xl px-4 py-10 text-center text-sm text-text-muted">Tiada pekerja dijumpai.</p>}

    {selected && !pending && !profile && <Modal title="Urus pekerja" close={() => setSelected(null)}>
      <div className="owner-row flex items-center gap-3 rounded-2xl p-4"><span className="owner-field grid h-12 w-12 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-green">{initials(text(selected.name))}</span><div className="min-w-0"><p className="truncate text-sm font-extrabold text-text md:text-base">{text(selected.name)}</p><p className="text-xs text-text-muted">{text(selected.staff_code)} · {text(selected.job_title)}</p></div></div>
      <div className="mt-5 space-y-3">{(["cashier", "kitchen"] as const).map(system => {
        const approved = Boolean(selected.is_active) && Boolean(selected[`${system}_access`]);
        const label = system === "cashier" ? "Cashier" : "Kitchen";
        return <div key={system} className="owner-row rounded-2xl p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-extrabold text-text md:text-base">Akses {label}</p><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${approved ? "bg-chip-success-bg text-chip-success-fg" : "bg-muted text-text-muted"}`}>{approved ? "Dibenarkan" : "Tiada akses"}</span></div><p className="mt-1 text-xs text-text-muted">{approved ? "PIN aktif untuk sistem ini." : "Belum ada PIN aktif."}</p><div className="mt-4 flex flex-wrap gap-2">{approved ? <><button type="button" onClick={() => request(selected, "regenerate", system)} className={quietButton}>Jana semula PIN</button><button type="button" onClick={() => request(selected, "revoke", system)} className={dangerButton}>Batalkan akses</button></> : <button type="button" disabled={!selected.is_active} onClick={() => request(selected, "grant", system)} className={primaryButton}>Benarkan akses</button>}</div></div>;
      })}</div>
      <div className="mt-5 border-t border-border pt-4"><p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-muted">Akaun pekerja</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => { setProfile(selected); setSelected(null); }} className={quietButton}>Edit profil</button>{selected.is_active ? <button type="button" onClick={() => request(selected, "deactivate")} className={dangerButton}>Nyahaktifkan</button> : <button type="button" onClick={() => request(selected, "reactivate")} className={quietButton}>Aktifkan semula</button>}<button type="button" onClick={() => request(selected, "remove")} className={dangerButton}>Padam pekerja</button></div></div>
    </Modal>}

    {pending && <Modal title={actionCopy(pending).title} close={() => { if (!busy) { setPending(null); setError(""); } }}>
      <p className="text-sm leading-relaxed text-text-muted md:text-base">{actionCopy(pending).detail}</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-chip-danger-bg p-3 text-sm text-danger-fg">{error}</p>}
      <div className="mt-6 grid grid-cols-2 gap-2"><button type="button" disabled={busy} onClick={() => { setPending(null); setError(""); }} className={quietButton}>Kembali</button><button type="button" disabled={busy} onClick={() => void confirmAction()} className={actionCopy(pending).danger ? dangerButton : primaryButton}>{busy ? "Memproses…" : actionCopy(pending).button}</button></div>
    </Modal>}

    {profile && <Modal title="Edit profil pekerja" close={() => setProfile(null)}>
      <p className="mb-5 text-sm text-text-muted">{text(profile.staff_code)} · Kemas kini maklumat asas pekerja.</p>
      <form className="grid gap-4" onSubmit={async event => { event.preventDefault(); if (busy) return; const form = new FormData(event.currentTarget); setBusy(true); setError(""); try { const saved = await onAction("staff", "PATCH", { id: count(profile.id), name: text(form.get("name")), jobTitle: text(form.get("jobTitle")), phone: text(form.get("phone")), isActive: Boolean(profile.is_active) }); if (saved) setProfile(null); else setError("Profil tidak dapat disimpan. Sila cuba semula."); } catch { setError("Sambungan gagal. Sila cuba semula."); } finally { setBusy(false); } }}>
        <label className="text-sm font-bold text-text">Nama Pekerja<input name="name" defaultValue={text(profile.name)} required minLength={2} className={fieldClass} /></label>
        <label className="text-sm font-bold text-text">Jawatan<input name="jobTitle" defaultValue={text(profile.job_title)} required minLength={2} className={fieldClass} /></label>
        <label className="text-sm font-bold text-text">Telefon (pilihan)<input name="phone" type="tel" defaultValue={text(profile.phone)} className={fieldClass} /></label>
        {error && <p role="alert" className="rounded-xl bg-chip-danger-bg p-3 text-sm text-danger-fg">{error}</p>}
        <div className="grid grid-cols-2 gap-2 pt-2"><button type="button" disabled={busy} onClick={() => setProfile(null)} className={quietButton}>Batal</button><button type="submit" disabled={busy} className={primaryButton}>{busy ? "Menyimpan…" : "Simpan perubahan"}</button></div>
      </form>
    </Modal>}

    {pin && <Modal title="PIN baharu dijana" close={() => setPin(null)}>
      <p className="text-sm leading-relaxed text-text-muted">{pin.name} · Akses {pin.system === "cashier" ? "Cashier" : "Kitchen"}</p>
      <div className="owner-row my-5 rounded-2xl px-4 py-6 text-center"><p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-green">PIN 4 digit</p><p className="mt-2 font-mono text-4xl font-extrabold tracking-[0.25em] text-text sm:text-5xl">{pin.code}</p></div>
      <p className="text-xs leading-relaxed text-text-muted">PIN ini hanya dipaparkan sekali. Jika terlupa, jana semula PIN melalui pengurusan pekerja.</p>
      {copyFailed && <p role="alert" className="mt-3 text-xs font-semibold text-danger-fg">Salin gagal. Sila salin PIN secara manual.</p>}
      <div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => setPin(null)} className={quietButton}>Selesai</button><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(pin.code); setCopied(true); setCopyFailed(false); } catch { setCopied(false); setCopyFailed(true); } }} className={primaryButton}>{copied ? "Disalin ✓" : "Salin PIN"}</button></div>
    </Modal>}
  </>;
}
