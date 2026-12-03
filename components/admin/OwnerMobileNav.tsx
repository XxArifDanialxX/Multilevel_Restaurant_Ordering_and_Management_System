"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { IconX } from "@/components/ui/icons";
import { OwnerLogout } from "./OwnerLogout";

type IconName = "home" | "chart" | "receipt" | "menu" | "wallet" | "ranking" | "cashier" | "users" | "activity";

const groups: { title: string; links: { href: string; label: string; icon: IconName }[] }[] = [
  { title: "Operasi", links: [
    { href: "/admin", label: "Ringkasan", icon: "home" },
    { href: "/admin/orders", label: "Pesanan", icon: "receipt" },
    { href: "/admin/menu", label: "Pengurusan Menu", icon: "menu" },
    { href: "/admin/cashier", label: "Rekod Cashier", icon: "cashier" },
  ] },
  { title: "Perniagaan", links: [
    { href: "/admin/sales", label: "Laporan Jualan", icon: "chart" },
    { href: "/admin/menu-performance", label: "Prestasi Menu", icon: "ranking" },
    { href: "/admin/expenses", label: "Perbelanjaan", icon: "wallet" },
  ] },
  { title: "Pengurusan", links: [
    { href: "/admin/staff", label: "Pengurusan Pekerja", icon: "users" },
    { href: "/admin/activity", label: "Aktiviti Dalaman", icon: "activity" },
  ] },
];
const titleFor = (pathname: string) => groups.flatMap(group => group.links).find(link => link.href === pathname)?.label ?? "Ringkasan";

export function OwnerIcon({ name, size = 19 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
    chart: <><path d="M3 3v18h18" /><path d="m6 16 4-5 3 2 5-7" /><path d="M18 6h3v3" /></>,
    receipt: <><path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    menu: <path d="M4 5h16M4 10h16M4 15h16M4 20h11" />,
    wallet: <><rect x="3" y="6" width="18" height="14" rx="2" /><path d="M3 9V5a2 2 0 0 1 2-2h13" /><path d="M16 13h5" /></>,
    ranking: <path d="M4 20V12h4v8M10 20V5h4v15M16 20v-9h4v9M3 20h18" />,
    cashier: <><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M6 8V4h12v4M7 12h4M7 16h10" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" /></>,
    activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function OwnerSidebarNav() {
  const pathname = usePathname();
  return <nav aria-label="Navigasi pemilik" className="space-y-1">
    {groups.map(group => <div key={group.title}><p className="mb-2 mt-5 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8d8175]">{group.title}</p>{group.links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={`mb-1 flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${pathname === link.href ? "owner-nav-active" : "owner-nav-idle text-[#b6a99a]"}`}><OwnerIcon name={link.icon} />{link.label}</Link>)}</div>)}
  </nav>;
}

export function OwnerPageHeading({ date }: { date: string }) {
  const pathname = usePathname();
  return <div className="min-w-0"><h1 className="truncate text-lg font-black tracking-tight text-text sm:text-xl">{titleFor(pathname)}</h1><p className="truncate text-[11px] text-text-muted">{date}</p></div>;
}

export function OwnerMobileNav({ ownerEmail }: { ownerEmail: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); }; document.addEventListener("keydown", onKey); return () => document.removeEventListener("keydown", onKey); }, [open]);
  return <>
    <button type="button" aria-label="Buka navigasi" aria-controls="owner-mobile-drawer" aria-expanded={open} onClick={() => setOpen(true)} className="owner-field grid h-11 w-11 shrink-0 place-items-center rounded-xl lg:hidden"><OwnerIcon name="menu" size={20}/></button>
    {open && <div className="owner-overlay fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
      <aside id="owner-mobile-drawer" role="dialog" aria-modal="true" aria-label="Navigasi pemilik" className="owner-sidebar flex h-dvh w-[min(82vw,300px)] flex-col overflow-y-auto px-4 py-6" onClick={event => event.stopPropagation()}>
        <div className="mb-7 flex items-center justify-between gap-2"><div className="flex items-center gap-2"><BrandLogo decorative className="h-11 w-11" /><span className="text-sm font-extrabold tracking-tight">DAYANA TOMYAM</span></div><button type="button" autoFocus aria-label="Tutup navigasi" onClick={() => setOpen(false)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"><IconX size={18} strokeWidth={2.25} /></button></div>
        <nav className="space-y-1">{groups.map(group => <div key={group.title}><p className="mb-2 mt-5 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8d8175]">{group.title}</p>{group.links.map(link => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} aria-current={pathname===link.href?"page":undefined} className={`mb-1 flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold ${pathname===link.href?"owner-nav-active":"owner-nav-idle text-[#b6a99a]"}`}><OwnerIcon name={link.icon}/>{link.label}</Link>)}</div>)}</nav>
        <div className="mt-auto border-t border-white/[0.07] pt-4"><p className="truncate px-2 text-xs font-bold">{ownerEmail}</p><p className="px-2 text-[11px] text-text-muted">Pemilik restoran</p><div className="mt-2"><OwnerLogout /></div></div>
      </aside>
    </div>}
  </>;
}
