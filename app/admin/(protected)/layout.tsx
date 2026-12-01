import { redirect } from "next/navigation";
import { getOwner } from "@/lib/owner-auth";
import { OwnerLogout } from "@/components/admin/OwnerLogout";
import { OwnerMobileNav, OwnerPageHeading, OwnerSidebarNav } from "@/components/admin/OwnerMobileNav";
import { BrandLogo } from "@/components/shared/BrandLogo";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const owner = await getOwner();
  if (!owner) redirect("/admin/login");
  const date = new Date().toLocaleDateString("ms-MY", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
  return <div className="owner-ui min-h-dvh text-text lg:flex">
    <aside className="owner-sidebar sticky top-0 hidden h-dvh w-[262px] shrink-0 flex-col overflow-y-auto px-3 pb-4 lg:flex">
      <div className="mb-3 flex min-h-16 items-center gap-2.5 border-b border-white/[0.07] px-2"><BrandLogo decorative priority className="h-10 w-10" /><div><p className="text-[15px] font-extrabold leading-tight text-text">Dayana Tomyam</p><p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fdba74]">&amp; Western</p></div></div>
      <OwnerSidebarNav />
      <div className="mt-auto border-t border-white/[0.07] pt-4"><div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#a3b18a] text-xs font-black text-[#0c0a08]">{owner.email.slice(0,2).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-xs font-bold text-text">{owner.email}</p><p className="text-[11px] text-text-muted">Pemilik restoran</p></div></div><div className="mt-2"><OwnerLogout /></div></div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0c0a08]/80 px-4 backdrop-blur-2xl sm:px-6"><div className="flex min-w-0 items-center gap-3"><OwnerMobileNav ownerEmail={owner.email}/><OwnerPageHeading date={date}/></div><div className="flex shrink-0 items-center gap-2"><span className="hidden h-10 w-10 place-items-center rounded-xl bg-[#a3b18a] text-xs font-black text-[#0c0a08] sm:grid">{owner.email.slice(0,2).toUpperCase()}</span><div className="lg:hidden"><OwnerLogout /></div></div></header>
      <main className="mx-auto max-w-[1600px] space-y-5 px-4 pb-12 pt-5 sm:px-6 lg:px-8">{children}</main>
    </div>
    <div id="owner-modal-root" />
  </div>;
}
