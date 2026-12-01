"use client";

import { useId, useMemo, useState } from "react";
import { formatRM } from "@/lib/utils";

type SalesDay = { day: string; sales_cents: number; paid_count: number };
type SalesRow = Record<string, unknown>;

function normalizedDays(rows: SalesRow[], from: string, to: string): SalesDay[] {
  const byDay = new Map(rows.map(row => [String(row.day), row]));
  const end = Date.parse(`${to}T00:00:00Z`);
  const start = Math.max(Date.parse(`${from}T00:00:00Z`), end - 59 * 86_400_000);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return [];
  const days: SalesDay[] = [];
  for (let cursor = start; cursor <= end; cursor += 86_400_000) {
    const day = new Date(cursor).toISOString().slice(0, 10);
    const row = byDay.get(day);
    days.push({ day, sales_cents: Number(row?.sales_cents ?? 0), paid_count: Number(row?.paid_count ?? 0) });
  }
  return days;
}

function displayDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("ms-MY", { day: "numeric", month: "short", timeZone: "UTC" });
}

function chartCeiling(maxCents: number) {
  if (maxCents <= 0) return 1000;
  const roughStep = maxCents / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 5, 10].find(value => value * magnitude >= roughStep)! * magnitude;
  return step * 4;
}

function axisAmount(cents: number) {
  const ringgit = cents / 100;
  if (ringgit >= 1000) return `RM${Number((ringgit / 1000).toFixed(1))}k`;
  return `RM${Number(ringgit.toFixed(2))}`;
}

function smoothLine(points: { x: number; y: number }[]) {
  if (!points.length) return "";
  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const middle = (previous.x + point.x) / 2;
    return `${path} C${middle.toFixed(2)} ${previous.y.toFixed(2)}, ${middle.toFixed(2)} ${point.y.toFixed(2)}, ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }, `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`);
}

export function SalesTrendChart({ rows, from, to, previousFrom, previousTo }: { rows: SalesRow[]; from: string; to: string; previousFrom?: string; previousTo?: string }) {
  const gradientId = useId().replaceAll(":", "");
  const days = useMemo(() => normalizedDays(rows, from, to), [rows, from, to]);
  const previousDays = useMemo(() => previousFrom && previousTo ? normalizedDays(rows, previousFrom, previousTo) : [], [rows, previousFrom, previousTo]);
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const activeIndex = selected === null ? Math.max(0, days.length - 1) : Math.min(selected, days.length - 1);
  const active = days[activeIndex];
  const max = chartCeiling(Math.max(0, ...days.map(day => day.sales_cents), ...previousDays.map(day => day.sales_cents)));
  const left = 8, right = 592, top = 16, bottom = 190;
  const points = days.map((day, index) => ({
    x: days.length === 1 ? (left + right) / 2 : left + index * (right - left) / (days.length - 1),
    y: bottom - day.sales_cents / max * (bottom - top),
  }));
  const line = smoothLine(points);
  const area = points.length ? `${line} L${points[points.length - 1].x} ${bottom} L${points[0].x} ${bottom} Z` : "";
  const comparison = previousDays.length === days.length ? smoothLine(previousDays.map((day, index) => ({ x: points[index].x, y: bottom - day.sales_cents / max * (bottom - top) }))) : "";
  const activePoint = points[activeIndex];
  const selectAt = (clientX: number, edge: number, width: number) => {
    const fraction = Math.max(0, Math.min(1, (clientX - edge) / width));
    setSelected(Math.round(fraction * (days.length - 1)));
    setHovered(true);
  };

  if (!days.length) return <p className="text-sm text-text-muted">Tiada data untuk tempoh ini.</p>;
  if (days.every(day => day.sales_cents === 0) && previousDays.every(day => day.sales_cents === 0)) return <p className="py-10 text-center text-sm text-text-muted">Belum ada bayaran disahkan untuk tempoh ini.</p>;

  return <div>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold text-text-muted"><span className="h-2.5 w-2.5 rounded-full bg-[var(--owner-teal)]" />Jualan disahkan · {displayDate(active.day)}</p>
        <p className="owner-amount mt-1.5 text-2xl font-extrabold tracking-tight text-text tabular-nums sm:text-3xl">{formatRM(active.sales_cents)}</p>
        <p className="mt-1 text-xs text-text-muted">{active.paid_count} pesanan dibayar</p>
      </div>
      <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-text-muted"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[var(--owner-teal)]" />Tempoh ini</span>{comparison && <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-white/40" />Tempoh lepas</span>}</div>
    </div>
    <div className="rounded-2xl border border-[var(--owner-chart-grid)] bg-white/[0.025] px-3 pb-3 pt-4 sm:px-5">
      <div className="grid grid-cols-[48px_minmax(0,1fr)] gap-x-2">
        <div className="flex h-[210px] flex-col justify-between py-3 text-right text-[10px] font-medium tabular-nums text-text-muted sm:text-xs" aria-hidden="true">
          {[4, 3, 2, 1, 0].map(level => <span key={level}>{axisAmount(max * level / 4)}</span>)}
        </div>
        <div className="relative h-[210px] min-w-0">
          <svg viewBox="0 0 600 210" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="Graf jualan harian yang telah disahkan">
            <defs><linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--owner-teal)" stopOpacity=".32" /><stop offset="100%" stopColor="var(--owner-teal)" stopOpacity=".015" /></linearGradient></defs>
            {[0, 0.25, 0.5, 0.75, 1].map(level => <line key={level} x1={left} x2={right} y1={bottom - level * (bottom - top)} y2={bottom - level * (bottom - top)} stroke="var(--owner-chart-grid)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />)}
            <path d={area} fill={`url(#${gradientId})`} />
            {comparison && <path d={comparison} fill="none" stroke="rgba(247,242,234,.42)" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
            <path d={line} fill="none" stroke="var(--owner-teal)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <line x1={activePoint.x} x2={activePoint.x} y1={top} y2={bottom} stroke="var(--owner-teal)" strokeDasharray="4 5" opacity=".55" vectorEffect="non-scaling-stroke" />
            <circle cx={activePoint.x} cy={activePoint.y} r="5" fill="var(--owner-teal)" stroke="white" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
          {hovered && <div className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 -translate-y-full rounded-xl border border-white/15 bg-[#1d1713]/95 px-3 py-2.5 shadow-xl backdrop-blur-xl" style={{ left: `clamp(76px, ${activePoint.x / 600 * 100}%, calc(100% - 76px))`, top: `${Math.max(32, activePoint.y / 210 * 100)}%` }}>
            <p className="text-xs font-semibold text-text-muted">{displayDate(active.day)}</p>
            <p className="owner-amount mt-1 text-sm font-extrabold tabular-nums text-text">{formatRM(active.sales_cents)}</p>
            {comparison && <p className="tabular-nums text-xs text-text-muted">Tempoh lepas {formatRM(previousDays[activeIndex].sales_cents)}</p>}
            <p className="text-xs text-text-muted">{active.paid_count} pesanan dibayar</p>
          </div>}
          <div className="absolute inset-0 touch-pan-y" onPointerDown={event => { const rect = event.currentTarget.getBoundingClientRect(); selectAt(event.clientX, rect.left, rect.width); }} onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); selectAt(event.clientX, rect.left, rect.width); }} onPointerLeave={() => setHovered(false)} />
        </div>
        <div aria-hidden="true" />
        <div className="mt-2 flex justify-between text-[11px] font-medium text-text-muted"><span>{displayDate(days[0].day)}</span>{days.length > 2 && <span>{displayDate(days[Math.floor((days.length - 1) / 2)].day)}</span>}{days.length > 1 && <span>{displayDate(days[days.length - 1].day)}</span>}</div>
      </div>
    </div>
    {days.length > 1 && <label className="mt-4 block text-xs font-semibold text-text-muted">Pilih hari dalam graf<input aria-label="Pilih hari jualan" type="range" min={0} max={days.length - 1} value={activeIndex} onChange={event => setSelected(Number(event.target.value))} className="mt-2 h-11 w-full accent-[var(--owner-teal)]" /></label>}
    {Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`) > 59 * 86_400_000 && <p className="mt-2 text-xs text-text-muted">Graf memaparkan 60 hari terakhir. Jumlah di atas menggunakan keseluruhan tempoh.</p>}
    <details className="mt-1 text-xs text-text-muted"><summary className="min-h-[44px] cursor-pointer py-3 font-semibold">Lihat data harian</summary><div className="max-h-60 overflow-y-auto owner-row rounded-xl p-3">{days.map(day => <p key={day.day} className="flex justify-between gap-3 border-b border-border py-1.5"><span>{displayDate(day.day)} · {day.paid_count} pesanan</span><strong className="owner-amount text-text">{formatRM(day.sales_cents)}</strong></p>)}</div></details>
  </div>;
}

export function PaymentMixChart({ cashCents, cashlessCents }: { cashCents: number; cashlessCents: number }) {
  const total = cashCents + cashlessCents;
  const cashPercent = total ? cashCents / total * 100 : 0;
  const qrPercent = total ? cashlessCents / total * 100 : 0;
  return <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
    <div className="relative mx-auto h-44 w-44"><div className="absolute inset-0 rounded-full" style={{ background: total ? `conic-gradient(#a3b18a 0% ${cashPercent}%, #f97316 ${cashPercent}% ${cashPercent + qrPercent}%)` : "var(--owner-chart-grid)" }} /><div className="absolute inset-5 grid place-content-center rounded-full bg-[#17120f] text-center"><span className="text-xs font-semibold text-text-muted">Jumlah</span><strong className="owner-amount mt-1 text-base font-extrabold tabular-nums">{formatRM(total)}</strong></div></div>
    <div className="space-y-3"><div className="flex items-center justify-between gap-3 owner-row rounded-xl p-3"><span className="flex items-center gap-2 text-sm font-semibold"><i className="h-2.5 w-2.5 rounded-full bg-[#a3b18a]" />Tunai</span><strong className="text-sm tabular-nums">{formatRM(cashCents)}</strong></div><div className="flex items-center justify-between gap-3 owner-row rounded-xl p-3"><span className="flex items-center gap-2 text-sm font-semibold"><i className="h-2.5 w-2.5 rounded-full bg-[#f97316]" />QR / cashless</span><strong className="text-sm tabular-nums">{formatRM(cashlessCents)}</strong></div><p className="text-xs text-text-muted">Hanya bayaran yang telah disahkan.</p></div>
  </div>;
}

export function CategorySalesChart({ rows }: { rows: SalesRow[] }) {
  const colors = ["#f97316", "#fbbf24", "#a3b18a", "#e2634f", "#fdba74"];
  const values = rows.map(row => Math.max(0, Number(row.revenue_cents ?? 0)));
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return <p className="py-12 text-center text-sm text-text-muted">Belum ada jualan kategori untuk tempoh ini.</p>;
  const stops = values.map((value, index) => { const start = values.slice(0, index).reduce((sum, amount) => sum + amount, 0) / total * 100; const end = start + value / total * 100; return `${colors[index % colors.length]} ${start}% ${end}%`; });
  return <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]"><div className="relative mx-auto h-44 w-44 rounded-full" role="img" aria-label="Agihan jualan mengikut kategori" style={{ background: `conic-gradient(${stops.join(",")})` }}><div className="absolute inset-5 grid place-content-center rounded-full bg-[#17120f] text-center"><span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Jumlah</span><strong className="owner-amount text-lg font-black">{formatRM(total)}</strong></div></div><div className="space-y-2">{rows.map((row,index) => <div key={String(row.category)} className="flex items-center gap-2.5 text-sm"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colors[index % colors.length] }} /><span className="min-w-0 flex-1 truncate text-text-muted">{String(row.category)}</span><strong className="tabular-nums">{(values[index] / total * 100).toFixed(1)}%</strong></div>)}</div></div>;
}
