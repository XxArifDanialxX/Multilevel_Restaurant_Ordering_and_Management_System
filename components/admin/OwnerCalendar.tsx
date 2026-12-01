"use client";

import { formatRM } from "@/lib/utils";

type Row = Record<string, unknown>;

export function OwnerCalendar({ from, to, daily, select, selectedDay }: { from: string; to: string; daily: Row[]; select: (from: string, to: string) => void; selectedDay?: string }) {
  const [year, month] = from.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const byDay = new Map(daily.map(row => [String(row.day), row]));
  const maximum = Math.max(1, ...daily.map(row => Number(row.sales_cents ?? 0)));

  function move(delta: number) {
    const next = new Date(Date.UTC(year, month - 1 + delta, 1));
    const start = next.toISOString().slice(0, 10);
    const end = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
    select(start, end);
  }

  return <div>
    <div className="mb-5 flex items-center justify-between gap-2">
      <button type="button" onClick={() => move(-1)} aria-label="Bulan sebelumnya" className="owner-field grid h-11 w-11 place-items-center rounded-xl text-xl text-text transition-colors hover:bg-surface-raised">‹</button>
      <div className="text-center"><p className="text-sm font-extrabold text-text">{first.toLocaleDateString("ms-MY", { month: "long", year: "numeric", timeZone: "UTC" })}</p><p className="text-[11px] text-text-muted">Pilih tarikh untuk butiran jualan</p></div>
      <button type="button" onClick={() => move(1)} aria-label="Bulan seterusnya" className="owner-field grid h-11 w-11 place-items-center rounded-xl text-xl text-text transition-colors hover:bg-surface-raised">›</button>
    </div>
    <div className="grid grid-cols-7 gap-0 text-center text-[10px] font-bold text-text-muted sm:gap-2">{["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Aha"].map(day => <span key={day} className="pb-1">{day}</span>)}{Array.from({ length: offset }, (_, index) => <span key={`blank-${index}`} />)}{Array.from({ length }, (_, index) => {
      const day = `${year}-${String(month).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`;
      const row = byDay.get(day);
      const sales = Number(row?.sales_cents ?? 0);
      const orders = Number(row?.paid_count ?? 0);
      const selected = selectedDay === day || (from === day && to === day);
      return <button key={day} type="button" onClick={() => select(day, day)} title={`${day}: ${formatRM(sales)}, ${orders} pesanan`} aria-label={`${day}: ${formatRM(sales)}, ${orders} pesanan`} aria-pressed={selected} className={`flex min-h-[76px] min-w-0 flex-col rounded-xl border p-1 text-left transition-colors sm:p-2 ${selected ? "border-primary bg-[#f97316]/15" : "owner-row hover:bg-white/[0.06]"}`}><span className="tabular-nums text-xs font-extrabold text-text">{index + 1}</span><span className="owner-amount mt-1 block w-full truncate text-[9px] font-bold text-[#fdba74] sm:text-[11px]">{formatRM(sales)}</span><span className="tabular-nums text-[9px] text-text-muted">{orders} p.</span><span className="mt-auto h-1 w-full rounded-full bg-muted"><span className="block h-full rounded-full bg-[#f97316]" style={{ width: `${sales / maximum * 100}%` }} /></span></button>;
    })}</div>
  </div>;
}
