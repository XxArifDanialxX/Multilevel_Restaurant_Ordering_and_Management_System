"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { formatRM } from "@/lib/utils";
import { businessDateOffset } from "@/lib/business-day";
import { OwnerIcon } from "./OwnerMobileNav";
import { OwnerCalendar } from "./OwnerCalendar";
import { CategorySalesChart, PaymentMixChart, SalesTrendChart } from "./OwnerCharts";

type Row = Record<string, unknown>;
export type OwnerData = {
  summary?: Row;
  previous?: Row;
  daily?: Row[];
  previousDaily?: Row[];
  hourly?: Row[];
  orderHours?: Row[];
  categorySales?: Row[];
  topItems?: Row[];
  recentOrders?: Row[];
  operations?: Row;
  attention?: Row;
  businessToday?: string;
  from?: string;
  to?: string;
};
const n = (value: unknown) => Number(value ?? 0);
const label = (value: unknown) => String(value ?? "—");
const money = (value: unknown) => value === null || value === undefined ? "—" : formatRM(n(value));
const statusNames: Record<string, string> = { pending_payment: "Menunggu Bayaran", paid: "Menunggu Dapur", kitchen_processing: "Sedang Disediakan", completed: "Selesai" };
const dateTime = (value: unknown) => value ? new Date(String(value)).toLocaleString("ms-MY", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kuala_Lumpur" }) : "—";
const sectionClass = "owner-glass mt-5 min-w-0 rounded-[20px] p-4 sm:p-5 md:p-6";
function Heading({ title, href, link }: { title: string; href?: string; link?: string }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-[18px] font-black tracking-tight md:text-xl">{title}</h2>{href && <Link href={href} className="inline-flex min-h-[44px] items-center text-xs font-bold text-[#fdba74] hover:underline">{link} ↗</Link>}</div>;
}
function Metric({ title, value, icon = "chart", comparison }: { title: string; value: string; icon?: "chart" | "receipt" | "wallet" | "cashier"; comparison?: string }) {
  return <div className="owner-glass owner-metric min-w-0 rounded-2xl p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-text-muted">{title}</p><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f97316]/15 text-[#fdba74]"><OwnerIcon name={icon} size={19} /></span></div><p className="owner-amount mt-3 break-words text-[clamp(19px,5vw,29px)] font-black leading-none text-text">{value}</p><p className="tabular-nums mt-3 min-h-4 text-[11px] text-text-muted">{comparison}</p></div>;
}

function dateOffsetFrom(day: string, offset: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) - offset * 86_400_000).toISOString().slice(0, 10);
}

function OrderHourChart({ rows }: { rows: Row[] }) {
  const hours = Array.from({ length: 24 }, (_, index) => (index + 6) % 24);
  const counts = hours.map(hour => n(rows.find(row => Number(row.hour) === hour)?.order_count));
  const max = Math.max(0, ...counts);
  if (!max) return <p className="py-10 text-center text-sm text-text-muted">Belum ada pesanan pada hari ini.</p>;
  const busiest = hours[counts.indexOf(max)];
  return <><div className="overflow-x-auto"><div className="flex h-[190px] min-w-[540px] items-end gap-1.5 border-b border-border pb-1">{hours.map((hour,index) => <div key={hour} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"><div title={`${String(hour).padStart(2,"0")}:00 · ${counts[index]} pesanan`} className={`w-full max-w-7 rounded-t-md ${counts[index] === max ? "bg-[#f97316]" : "bg-[#f97316]/45"}`} style={{ height: `${Math.max(2, counts[index] / max * 155)}px` }} /><span className="text-[10px] tabular-nums text-text-muted">{index % 2 === 0 ? String(hour).padStart(2,"0") : ""}</span></div>)}</div></div><p className="mt-3 text-xs text-text-muted">Waktu paling sibuk: <strong className="text-[#fdba74]">{String(busiest).padStart(2,"0")}:00</strong> · {max} pesanan</p></>;
}

export function OverviewPanel({ data }: { data: OwnerData }) {
  const [trendRange, setTrendRange] = useState<7 | 30>(7);
  const summary = data.summary;
  const businessToday = data.businessToday ?? businessDateOffset();
  const trendFrom = dateOffsetFrom(businessToday, trendRange - 1);
  const previousFrom = dateOffsetFrom(businessToday, trendRange * 2 - 1);
  const previousTo = dateOffsetFrom(businessToday, trendRange);
  const trendRows = data.daily ?? [];
  const currentTrend = trendRows.filter(row => label(row.day) >= trendFrom && label(row.day) <= businessToday).reduce((sum,row) => sum + n(row.sales_cents), 0);
  const previousTrend = trendRows.filter(row => label(row.day) >= previousFrom && label(row.day) <= previousTo).reduce((sum,row) => sum + n(row.sales_cents), 0);
  const ops = data.operations;
  const attention = data.attention;
  const activeFrom = typeof ops?.oldest_active_day === "string" ? `&from=${ops.oldest_active_day}` : "";
  const alerts = [
    { value: n(attention?.overdue_payment), label: "pesanan menunggu bayaran melebihi 30 minit", href: `/admin/orders?status=pending_payment${activeFrom}` },
    { value: n(attention?.overdue_kitchen), label: "pesanan di dapur melebihi 45 minit", href: `/admin/orders?status=kitchen_processing${activeFrom}` },
    { value: n(ops?.sold_out), label: "hidangan habis stok", href: "/admin/menu" },
    { value: n(attention?.open_shifts), label: "syif cashier masih terbuka", href: "/admin/cashier" },
  ].filter(item => item.value > 0);
  const operationCards = [
    ["Menunggu Bayaran", ops?.pending, `/admin/orders?status=pending_payment${activeFrom}`],
    ["Menunggu Dapur", ops?.paid, `/admin/orders?status=paid${activeFrom}`],
    ["Sedang Disediakan", ops?.cooking, `/admin/orders?status=kitchen_processing${activeFrom}`],
    ["Selesai Hari Ini", ops?.completed, "/admin/orders?status=completed"],
    ["Pesanan Bungkus Hari Ini", ops?.takeaway, "/admin/orders?source=takeaway"],
    ["Menu Habis Stok", ops?.sold_out, "/admin/menu"],
  ] as const;
  return <>
    <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-3">
      <Metric title="Jualan Hari Ini" value={money(summary?.salesCents)} icon="chart" comparison={`Semalam ${money(data.previous?.salesCents)}`} />
      <Metric title="Pesanan Dibayar Hari Ini" value={label(summary?.paidCount)} icon="receipt" comparison={`Semalam ${label(data.previous?.paidCount)} pesanan`} />
      <Metric title="Purata Pesanan" value={money(summary?.averageCents)} icon="chart" />
      <Metric title="Pembayaran Tunai" value={money(summary?.cashCents)} icon="cashier" />
      <Metric title="Pembayaran Cashless" value={money(summary?.cashlessCents)} icon="wallet" />
      <Metric title="Perbelanjaan Hari Ini" value={money(summary?.expenseCents)} icon="wallet" comparison="Rekod perbelanjaan berasingan" />
    </div>
    <div className="grid gap-4 xl:grid-cols-3"><section className={`${sectionClass} xl:col-span-2`}><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><Heading title="Trend Jualan" href="/admin/sales" link="Laporan penuh" /><div className="flex rounded-xl border border-border bg-white/[0.04] p-1">{([7,30] as const).map(value => <button key={value} type="button" aria-pressed={trendRange===value} onClick={() => setTrendRange(value)} className={`min-h-[44px] rounded-lg px-3 text-xs font-bold ${trendRange===value ? "owner-nav-active" : "text-text-muted"}`}>{value} hari</button>)}</div></div><p className="mb-4 text-xs text-text-muted">Tempoh ini <strong className="text-[#fdba74]">{formatRM(currentTrend)}</strong> · Tempoh lepas <strong>{formatRM(previousTrend)}</strong> · {change(currentTrend,previousTrend)}</p><SalesTrendChart rows={trendRows} from={trendFrom} to={businessToday} previousFrom={previousFrom} previousTo={previousTo} /></section><section className={sectionClass}><Heading title="Jualan Ikut Kategori" /><p className="mb-4 text-xs text-text-muted">Bayaran disahkan hari ini</p><CategorySalesChart rows={data.categorySales ?? []} /></section></div>
    <div className="grid gap-4 xl:grid-cols-3"><section className={`${sectionClass} xl:col-span-2`}><Heading title="Pesanan Ikut Waktu" /><p className="mb-3 text-xs text-text-muted">Mengikut masa pesanan dibuat · hari perniagaan ini</p><OrderHourChart rows={data.orderHours ?? []} /></section><section className={sectionClass}><Heading title="Paling Laris" href="/admin/menu-performance" link="Prestasi Menu" /><p className="mb-4 text-xs text-text-muted">7 hari terakhir · pesanan dibayar</p>{data.topItems?.length ? <div className="space-y-4">{data.topItems.map((row,index) => { const max = Math.max(1,...(data.topItems ?? []).map(item => n(item.revenue_cents))); return <div key={`${label(row.name)}-${index}`}><div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><Link href="/admin/menu-performance" className="min-w-0 truncate font-semibold hover:text-[#fdba74]">{label(row.name)}</Link><strong className="owner-amount shrink-0 text-[#fdba74]">{money(row.revenue_cents)}</strong></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full bg-gradient-to-r from-[#fb923c] to-[#ea580c]" style={{ width: `${n(row.revenue_cents)/max*100}%` }} /></div><p className="mt-1 text-[11px] text-text-muted">{label(row.quantity)} dijual</p></div>; })}</div> : <p className="py-8 text-sm text-text-muted">Belum ada hidangan terjual.</p>}</section></div>
    <section className={sectionClass}><Heading title="Pesanan Terkini" href="/admin/orders" link="Lihat semua" />{data.recentOrders?.length ? <><div className="space-y-2 md:hidden">{data.recentOrders.map(row => <Link key={label(row.id)} href={`/admin/orders?order=${row.id}`} className="owner-row block min-h-[70px] rounded-xl p-3 text-sm"><div className="flex justify-between gap-3"><strong className="text-[#fdba74]">#{label(row.id)} · {row.is_takeaway ? "Bungkus" : `Meja ${label(row.table_number)}`}</strong><strong className="owner-amount tabular-nums">{money(row.total_cents)}</strong></div><p className="mt-1 truncate text-xs text-text-muted">{label(row.item_summary)}</p><p className="mt-2 text-xs text-text-muted">{dateTime(row.created_at)} · {statusNames[label(row.status)] ?? label(row.status)} · {row.paid_at ? "Dibayar" : "Belum Dibayar"}</p></Link>)}</div><div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[720px] text-left text-sm"><thead className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-text-muted"><tr>{["Kod","Meja","Hidangan","Jumlah","Masa","Status"].map(head => <th key={head} className="px-3 py-3">{head}</th>)}</tr></thead><tbody>{data.recentOrders.map(row => <tr key={label(row.id)} className="border-t border-border hover:bg-white/[0.04]"><td className="px-3 py-3 font-bold"><Link href={`/admin/orders?order=${row.id}`} className="text-[#fdba74] hover:underline">#{label(row.id)}</Link></td><td className="px-3 py-3 text-text-muted">{row.is_takeaway ? "Bungkus" : `Meja ${label(row.table_number)}`}</td><td className="max-w-56 truncate px-3 py-3 text-text-muted">{label(row.item_summary)}</td><td className="owner-amount px-3 py-3 font-bold tabular-nums">{money(row.total_cents)}</td><td className="px-3 py-3 text-text-muted">{dateTime(row.created_at)}</td><td className="px-3 py-3">{statusNames[label(row.status)] ?? label(row.status)}<span className="block text-xs text-text-muted">{row.paid_at ? "Dibayar" : "Belum Dibayar"}</span></td></tr>)}</tbody></table></div></> : <p className="py-4 text-sm text-text-muted">Belum ada pesanan.</p>}</section>
    <div className="grid gap-4 lg:grid-cols-2"><section className={sectionClass}><Heading title="Operasi Restoran" /><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{operationCards.map(([title,value,href]) => <Link key={title} href={href} className="owner-row flex min-h-[90px] flex-col justify-between rounded-xl p-3 transition-colors hover:bg-white/[0.06]"><span className="text-xs font-semibold text-text-muted">{title}</span><strong className="owner-amount text-2xl tabular-nums">{label(value)}</strong></Link>)}</div></section><section className={sectionClass}><Heading title="Perhatian Diperlukan" />{alerts.length ? <div className="space-y-2">{alerts.map(item => <Link key={item.label} href={item.href} className="owner-row flex min-h-[44px] items-center justify-between gap-3 rounded-xl p-3 text-sm"><span><strong className="text-[#fbbf24]">{item.value}</strong> {item.label}</span><span aria-hidden="true">↗</span></Link>)}</div> : <p className="text-sm text-text-muted">Tiada perkara yang memerlukan perhatian buat masa ini.</p>}</section></div>
    <section className={sectionClass}><Heading title="Tindakan Pantas" /><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{[["/admin/sales","Laporan Jualan"],["/admin/expenses","Tambah Perbelanjaan"],["/admin/orders","Sejarah Pesanan"],["/admin/menu","Pengurusan Menu"],["/admin/staff","Pengurusan Pekerja"]].map(([href,title]) => <Link key={href} href={href} className="owner-row flex min-h-[52px] items-center rounded-xl p-3 text-sm font-bold">{title}</Link>)}</div></section>
  </>;
}

function grouped(rows: Row[], mode: "week" | "month") {
  const byGroup = new Map<string, { sales: number; orders: number }>();
  for (const row of rows) {
    const day = String(row.day);
    const date = new Date(`${day}T00:00:00Z`);
    if (!Number.isFinite(date.getTime())) continue;
    if (mode === "week") date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    else date.setUTCDate(1);
    const key = date.toISOString().slice(0, 10);
    const old = byGroup.get(key) ?? { sales: 0, orders: 0 };
    byGroup.set(key, { sales: old.sales + n(row.sales_cents), orders: old.orders + n(row.paid_count) });
  }
  return [...byGroup].map(([day, value]) => ({ day, ...value }));
}
function GroupedBars({ rows, mode }: { rows: Row[]; mode: "week" | "month" }) {
  const groups = grouped(rows, mode);
  const max = Math.max(1, ...groups.map(group => group.sales));
  if (!groups.length) return <p className="text-sm text-text-muted">Tiada jualan dalam tempoh ini.</p>;
  return <div className="space-y-4">{groups.map(group => <div key={group.day} className="grid grid-cols-[78px_minmax(0,1fr)] gap-2 text-xs sm:grid-cols-[100px_minmax(0,1fr)_auto]"><span className="font-bold">{mode === "week" ? "Minggu" : "Bulan"} {group.day.slice(5)}</span><div className="min-w-0"><div className="h-3 rounded-full bg-white/[0.08]"><div className="h-3 rounded-full bg-gradient-to-r from-[#fb923c] to-[#ea580c]" style={{ width: `${group.sales / max * 100}%` }} /></div><p className="mt-1 text-text-muted">{group.orders} pesanan · {formatRM(group.sales)}</p></div><strong className="owner-amount hidden tabular-nums sm:block">{formatRM(group.sales)}</strong></div>)}</div>;
}
function daysInMonth(month: string) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index, 0)).toISOString().slice(0, 10);
}
function change(value: number, previous: number) {
  const difference = value - previous;
  const sign = difference > 0 ? "+" : difference < 0 ? "−" : "";
  const percent = previous === 0 ? (value === 0 ? "0%" : "Tiada asas perbandingan") : `${sign}${(Math.abs(difference) / previous * 100).toFixed(1)}%`;
  return `${sign}${formatRM(Math.abs(difference))} (${percent})`;
}
const fetcher = async (url: string): Promise<OwnerData> => { const response = await fetch(url, { cache: "no-store" }); if (!response.ok) throw new Error("sales_failed"); return response.json(); };
export function SalesPanel({ data, from, to, selectDates }: { data: OwnerData; from: string; to: string; selectDates: (from: string, to: string) => void }) {
  const [grouping, setGrouping] = useState<"day" | "week" | "month">("day");
  const [calendarMonth, setCalendarMonth] = useState(from.slice(0, 7));
  const monthFrom = `${calendarMonth}-01`;
  const monthTo = daysInMonth(calendarMonth);
  const { data: calendar, error: calendarError } = useSWR<OwnerData>(`/api/admin/sales?from=${monthFrom}&to=${monthTo}`, fetcher);
  const summary = data.summary;
  const previous = data.previous;
  const daily = data.daily ?? [];
  const previousTo = dateOffsetFrom(from, 1);
  const previousFrom = dateOffsetFrom(from, Math.max(1, Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1));
  const highest = daily.reduce<Row | null>((best, row) => !best || n(row.sales_cents) > n(best.sales_cents) ? row : best, null);
  const dayCount = Math.max(1, Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1);
  const hourly = data.hourly ?? [];
  const highestHour = hourly.reduce<Row | null>((best, row) => !best || n(row.sales_cents) > n(best.sales_cents) ? row : best, null);
  const busiestHour = hourly.reduce<Row | null>((best, row) => !best || n(row.paid_count) > n(best.paid_count) ? row : best, null);
  const maxHourly = Math.max(1, ...hourly.map(row => n(row.sales_cents)));
  return <>
    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Metric title="Jumlah Jualan" value={money(summary?.salesCents)} />
      <Metric title="Pesanan Dibayar" value={label(summary?.paidCount)} />
      <Metric title="Purata Pesanan" value={money(summary?.averageCents)} />
      <Metric title="Pembayaran Tunai" value={money(summary?.cashCents)} />
      <Metric title="Pembayaran Cashless" value={money(summary?.cashlessCents)} />
      <Metric title="Bayaran Balik" value="Belum direkodkan" />
    </div>
    <section className={sectionClass}><Heading title="Perbandingan Tempoh" /><div className="grid gap-3 text-sm sm:grid-cols-2"><div className="owner-row rounded-xl p-4"><p className="text-xs text-text-muted">Tempoh ini</p><strong className="owner-amount mt-2 block text-2xl text-[#fdba74]">{money(summary?.salesCents)}</strong><p className="mt-1 text-xs text-text-muted">{label(summary?.paidCount)} pesanan dibayar</p></div><div className="owner-row rounded-xl p-4"><p className="text-xs text-text-muted">Tempoh sebelumnya</p><strong className="owner-amount mt-2 block text-2xl">{money(previous?.salesCents)}</strong><p className="mt-1 text-xs text-text-muted">{label(previous?.paidCount)} pesanan dibayar</p></div></div><p className="mt-3 text-sm font-bold text-green">Perubahan: {change(n(summary?.salesCents), n(previous?.salesCents))}</p></section>
    <section className={sectionClass}><Heading title="Trend Jualan" /><div className="mb-4 flex flex-wrap gap-2">{([["day","Harian"],["week","Mingguan"],["month","Bulanan"]] as const).map(([value,title]) => <button key={value} type="button" onClick={() => setGrouping(value)} aria-pressed={grouping === value} className={`min-h-[44px] rounded-xl px-4 text-sm font-bold ${grouping === value ? "owner-nav-active" : "owner-field"}`}>{title}</button>)}</div>{grouping === "day" ? <SalesTrendChart rows={[...daily, ...(data.previousDaily ?? [])]} from={from} to={to} previousFrom={previousFrom} previousTo={previousTo} /> : <GroupedBars rows={daily} mode={grouping} />}</section>
    <section className={sectionClass}><Heading title="Kalendar Jualan" /><label className="mb-4 block max-w-[210px] text-xs font-bold text-text-muted">Bulan dan tahun<input type="month" value={calendarMonth} onChange={event => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) setCalendarMonth(event.target.value); }} className="owner-field mt-1 min-h-[44px] w-full rounded-xl px-3 text-sm" /></label>{calendarError ? <p role="alert" className="text-sm text-danger-fg">Kalendar gagal dimuatkan.</p> : <OwnerCalendar from={monthFrom} to={monthTo} daily={calendar?.daily ?? []} selectedDay={from === to ? from : undefined} select={(a,b) => a === b ? selectDates(a,b) : setCalendarMonth(a.slice(0,7))} />}{from === to && <p className="mt-4 rounded-xl bg-muted p-3 text-sm">Jualan {from}: <strong>{money(summary?.salesCents)}</strong> · {label(summary?.paidCount)} pesanan · Purata {money(summary?.averageCents)} · Tunai {money(summary?.cashCents)} · Cashless {money(summary?.cashlessCents)}. <button type="button" onClick={() => { setCalendarMonth(from.slice(0,7)); const start = `${from.slice(0,7)}-01`; selectDates(start,daysInMonth(from.slice(0,7))); }} className="min-h-[44px] font-bold text-green underline">Kembali ke bulan ini</button></p>}</section>
    {from === to && <section className={sectionClass}><Heading title="Jualan Mengikut Jam" /><p className="mb-4 text-xs text-text-muted">Mengikut masa bayaran disahkan (waktu Malaysia), bukan masa pesanan dibuat.</p>{hourly.length ? <><div className="space-y-3">{hourly.map(row => <div key={label(row.hour)} className="grid grid-cols-[54px_minmax(0,1fr)_auto] items-center gap-2 text-xs"><span className="font-bold">{label(row.hour)}:00</span><div className="h-3 rounded-full bg-white/[0.08]"><div className="h-3 rounded-full bg-gradient-to-r from-[#fb923c] to-[#ea580c]" style={{ width: `${n(row.sales_cents) / maxHourly * 100}%` }} /></div><span className="text-right tabular-nums">{money(row.sales_cents)} · {label(row.paid_count)} p.</span></div>)}</div><p className="mt-4 text-xs text-text-muted">Jam jualan tertinggi: {label(highestHour?.hour)}:00 · Jam paling sibuk mengikut bayaran: {label(busiestHour?.hour)}:00</p><p className="mt-1 text-xs text-text-muted">Pesanan dibuat paling banyak pada: {data.orderHours?.length ? `${label(data.orderHours.reduce<Row>((best,row) => n(row.order_count)>n(best.order_count)?row:best,data.orderHours[0]).hour)}:00` : "—"}</p></> : <p className="text-sm text-text-muted">Tiada bayaran disahkan pada hari ini.</p>}</section>}
    <div className="grid gap-4 lg:grid-cols-2"><section className={sectionClass}><Heading title="Kaedah Bayaran" /><PaymentMixChart cashCents={n(summary?.cashCents)} cashlessCents={n(summary?.cashlessCents)} /></section><section className={sectionClass}><Heading title="Statistik Tempoh" /><div className="space-y-3 text-sm"><p>Hari jualan tertinggi: <strong>{highest ? `${label(highest.day)} · ${money(highest.sales_cents)}` : "—"}</strong></p><p>Purata jualan harian: <strong>{summary ? formatRM(Math.round(n(summary.salesCents) / dayCount)) : "—"}</strong></p><p>Pesanan dibayar: <strong>{label(summary?.paidCount)}</strong></p><p>Purata setiap pesanan: <strong>{money(summary?.averageCents)}</strong></p></div></section></div>
  </>;
}
