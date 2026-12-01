"use client";

import { use } from "react";
import Link from "next/link";
import { MenuHeader } from "@/components/customer/MenuHeader";
import { MenuFooter } from "@/components/customer/MenuFooter";
import { MenuImage } from "@/components/customer/MenuImage";
import { Spinner } from "@/components/shared/Spinner";
import { ErrorState } from "@/components/shared/ErrorState";
import { StatusPill, type StatusTone } from "@/components/ui/StatusPill";
import { IconArrowLeft, IconCheck, IconChefHat, IconCoin, IconTable, IconTakeaway } from "@/components/ui/icons";
import { useOrder } from "@/lib/hooks/use-order";
import { POLL_INTERVALS, type OrderStatus } from "@/lib/constants";
import { cn, formatRM } from "@/lib/utils";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "pending_payment", label: "Dihantar" },
  { status: "paid", label: "Dibayar" },
  { status: "kitchen_processing", label: "Dimasak" },
  { status: "completed", label: "Siap" },
];

const STATUS_UI: Record<OrderStatus, {
  label: string;
  heroLead: string;
  heroAccent: string;
  heroDetail: string;
  heading: string;
  guidance: string;
  tone: StatusTone;
  icon: React.ReactNode;
}> = {
  pending_payment: {
    label: "Menunggu bayaran",
    heroLead: "Pesanan anda",
    heroAccent: "diterima!",
    heroDetail: "Terima kasih! Satu langkah lagi sebelum kami mula memasak.",
    heading: "Sila bayar di kaunter",
    guidance: "Tunjukkan nombor pesanan ini kepada juruwang. Dapur akan mula menyediakan hidangan selepas bayaran disahkan.",
    tone: "warning",
    icon: <IconCoin size={22} />,
  },
  paid: {
    label: "Bayaran disahkan",
    heroLead: "Bayaran",
    heroAccent: "diterima!",
    heroDetail: "Pesanan anda sudah dihantar ke dapur.",
    heading: "Pesanan dalam giliran dapur",
    guidance: "Dapur akan mula menyediakan hidangan anda sebentar lagi. Status pesanan dikemas kini secara automatik.",
    tone: "success",
    icon: <IconCheck size={22} />,
  },
  kitchen_processing: {
    label: "Sedang dimasak",
    heroLead: "Sedang",
    heroAccent: "dimasak!",
    heroDetail: "Hidangan anda sedang disediakan dengan segar.",
    heading: "Dapur sedang memasak",
    guidance: "Tunggu sebentar ya. Kami akan maklumkan apabila pesanan anda siap.",
    tone: "info",
    icon: <IconChefHat size={22} />,
  },
  completed: {
    label: "Pesanan siap",
    heroLead: "Hidangan",
    heroAccent: "sudah siap!",
    heroDetail: "Selamat menikmati hidangan anda.",
    heading: "Pesanan anda telah siap",
    guidance: "Terima kasih kerana menjamu selera bersama Dayana Tomyam.",
    tone: "success",
    icon: <IconCheck size={22} />,
  },
};

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const orderId = Number(id);
  const valid = Number.isInteger(orderId) && orderId > 0;
  const { order, error, isLoading, mutate } = useOrder(
    valid ? orderId : null,
    POLL_INTERVALS.customerConfirmationMs,
  );

  if (!valid) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-sm text-danger-fg md:text-base">Nombor pesanan tidak sah.</p>
        <Link href="/menu" className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-green px-6 py-3 text-sm font-extrabold text-on-green focus-visible-ring md:text-base">
          Kembali ke menu
        </Link>
      </div>
    );
  }

  if (isLoading && !order) return <Spinner label="Memuatkan pesanan anda…" />;
  if (error && !order) {
    return <ErrorState message="Gagal memuatkan pesanan anda." onRetry={() => mutate()} />;
  }
  if (!order) return null;

  const ui = STATUS_UI[order.status];
  const currentStep = STEPS.findIndex((step) => step.status === order.status);
  const heroPhoto = order.items.find((item) => item.imageUrl)?.imageUrl ?? null;

  return (
    <div className="min-h-dvh pb-5">
      <MenuHeader orderDining={{ isTakeaway: order.isTakeaway, tableNumber: order.tableNumber }} />

      <section className="px-[17px] pt-[18px]" aria-labelledby="order-hero-title">
        <div className="relative isolate min-h-[255px] overflow-hidden rounded-[24px] bg-green p-[19px] pt-[22px] text-on-green">
          <span aria-hidden="true" className="absolute -right-[90px] -top-[80px] h-[280px] w-[280px] rounded-full border border-white/15 bg-white/[0.07]" />
          <span aria-hidden="true" className="absolute -bottom-[100px] right-5 h-[235px] w-[235px] rounded-full border border-white/10 bg-yellow/10" />
          <div className="relative z-10 max-w-[235px] max-[375px]:max-w-[190px]">
            <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-white/85">
              <span aria-hidden="true" className="h-0.5 w-4 bg-yellow" />
              PESANAN #{order.id}
            </p>
            <h1 id="order-hero-title" className="mt-3.5 text-[clamp(29px,8.5vw,39px)] font-extrabold leading-[1.1] tracking-[-0.07em] text-white">
              {ui.heroLead}<br /><span className="text-yellow-strong">{ui.heroAccent}</span>
            </h1>
            <p className="mt-2 max-w-[205px] text-xs leading-[1.65] text-white/90 max-[375px]:max-w-[180px] md:text-sm">{ui.heroDetail}</p>
            <span className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-yellow px-4 py-2 text-xs font-extrabold text-text">
              {ui.label}
            </span>
          </div>
          <div className="absolute -bottom-5 -right-9 h-[155px] w-[155px] -rotate-[9deg] overflow-hidden rounded-full border-[6px] border-white/70 shadow-raised md:-right-5 md:h-[185px] md:w-[185px]">
            <MenuImage src={heroPhoto} alt="" priority sizes="180px" className="h-full w-full rounded-full" />
          </div>
        </div>
      </section>

      <section className="mx-[17px] mt-5 rounded-[20px] border border-border bg-surface p-[18px] shadow-card" aria-labelledby="status-heading" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-primary">STATUS PESANAN</p>
          <StatusPill tone={ui.tone} className="rounded-full">{ui.label}</StatusPill>
        </div>
        <div className="mt-3 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-green-light text-green" aria-hidden="true">{ui.icon}</span>
          <div>
            <h2 id="status-heading" className="text-[18px] font-extrabold leading-tight tracking-[-0.04em] text-text md:text-xl">{ui.heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-text-muted md:text-base">{ui.guidance}</p>
          </div>
        </div>
        <ol className="mt-5 grid grid-cols-4 gap-1.5 border-t border-border pt-4" aria-label="Kemajuan pesanan">
          {STEPS.map((step, index) => {
            const reached = index <= currentStep;
            const active = index === currentStep;
            return (
              <li key={step.status} aria-current={active ? "step" : undefined} className="min-w-0 text-center">
                <span className={cn("mx-auto grid h-9 w-9 place-items-center rounded-full text-xs font-extrabold", active ? "bg-primary text-on-primary" : reached ? "bg-green text-on-green" : "bg-muted text-text-muted")}>
                  {index < currentStep ? <IconCheck size={17} aria-hidden="true" /> : index + 1}
                </span>
                <span className={cn("mt-1.5 block text-[10px] font-extrabold leading-tight sm:text-xs", reached ? "text-text" : "text-text-muted")}>{step.label}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mx-[17px] mt-4 overflow-hidden rounded-[20px] border border-border bg-surface shadow-card" aria-labelledby="summary-heading">
        <div className="flex items-center justify-between gap-3 border-b border-border px-[18px] py-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-green">RINGKASAN</p>
            <h2 id="summary-heading" className="mt-1 text-[18px] font-extrabold tracking-[-0.04em] text-text md:text-xl">Pesanan anda</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-green-light px-2.5 py-2 text-xs font-extrabold text-green">
            {order.isTakeaway ? <IconTakeaway size={16} aria-hidden="true" /> : <IconTable size={16} aria-hidden="true" />}
            {order.isTakeaway ? "Bungkus" : `Meja ${order.tableNumber ?? "—"}`}
          </span>
        </div>

        <ul className="px-[18px]">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 border-b border-border py-3 last:border-b-0">
              <MenuImage src={item.imageUrl} alt="" sizes="64px" className="h-[64px] w-[64px] shrink-0 rounded-[13px]" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold leading-snug text-text md:text-base">{item.name}</p>
                <p className="mt-1 text-xs text-text-muted">{item.quantity} × {formatRM(item.unitPriceCents)}</p>
                {item.itemStatus === "done" && <span className="mt-1 inline-flex rounded-full bg-chip-success-bg px-2 py-0.5 text-[10px] font-extrabold text-chip-success-fg">Siap</span>}
              </div>
              <b className="shrink-0 text-sm font-extrabold tabular-nums text-primary md:text-base">{formatRM(item.unitPriceCents * item.quantity)}</b>
            </li>
          ))}
        </ul>

        {order.customerNote && (
          <div className="mx-[18px] mb-4 rounded-xl bg-muted px-3 py-3">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-text-muted">Nota anda</p>
            <p className="mt-1 text-sm text-text md:text-base">{order.customerNote}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted px-[18px] py-4">
          <span className="text-sm font-extrabold text-text md:text-base">{order.status === "pending_payment" ? "Jumlah perlu dibayar" : "Jumlah pesanan"}</span>
          <strong className="text-xl font-extrabold tabular-nums text-primary md:text-2xl">{formatRM(order.totalCents)}</strong>
        </div>
      </section>

      <div className="px-[17px] pt-4">
        <p className="text-center text-xs text-text-muted md:text-sm" aria-live="polite">
          Status pesanan dikemas kini secara automatik.
        </p>
        {error && (
          <button type="button" onClick={() => mutate()} className="mt-2 min-h-[44px] w-full rounded-xl border border-danger bg-chip-danger-bg px-4 py-2 text-xs font-extrabold text-chip-danger-fg focus-visible-ring md:text-sm">
            Sambungan terganggu · Cuba semula
          </button>
        )}
        <Link href="/menu" className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-[15px] border border-border bg-surface px-5 py-3 text-sm font-extrabold text-text transition hover:bg-muted focus-visible-ring md:text-base">
          <IconArrowLeft size={17} aria-hidden="true" /> Kembali ke menu
        </Link>
      </div>

      <MenuFooter />
    </div>
  );
}
