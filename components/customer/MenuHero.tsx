"use client";

import Image from "next/image";

/**
 * Green hero panel from the design: kicker, "Lapar? Jom makan!",
 * yellow CTA pill, circular dish photo (Ayam Paprik) + rotated sticker.
 */
export function MenuHero({ selection = false }: { selection?: boolean }) {
  return (
    <section className="px-[17px] pt-[18px]">
      <div className="relative isolate min-h-[245px] overflow-hidden rounded-[24px] bg-green p-[19px] pt-[22px] text-white md:min-h-[290px]">
        {/* decorative circles */}
        <div
          aria-hidden="true"
          className="absolute -right-[90px] -top-[80px] h-[280px] w-[280px] rounded-full border border-white/[0.15] bg-white/[0.07]"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-[-96px] right-[20px] h-[235px] w-[235px] rounded-full border border-white/[0.1] bg-[#e6c77e]/10"
        />

        <div className="relative z-10">
          <p className="flex items-center gap-[7px] text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#e5f5ca]">
            <span aria-hidden="true" className="h-[2px] w-4 bg-[#e5f5ca]" />
            Selamat datang ke Dayana
          </p>

          <h1 className="mt-3.5 mb-2 max-w-[275px] text-[clamp(31px,9vw,43px)] font-extrabold leading-[1.1] tracking-[-0.07em] text-white max-[375px]:text-[30px]">
            {selection ? "Makan sini?" : "Lapar?"}
            <br />
            <em className="not-italic text-yellow-strong">{selection ? "Pilih meja!" : "Jom makan!"}</em>
          </h1>

          <p className="max-w-[230px] text-xs leading-[1.65] text-[#e5f0df] max-[375px]:max-w-[195px]">
            {selection ? "Pilih tempat anda dahulu, kemudian terokai menu kegemaran kami." : "Tomyam panas, lauk kegemaran dan hidangan yang menyelerakan."}
          </p>

          {!selection && <a
            href="#senarai-menu"
            className="mt-[18px] inline-flex min-h-[44px] items-center gap-2 rounded-full bg-yellow px-[14px] py-[11px] text-xs font-extrabold text-[#35290f] transition hover:brightness-105 focus-visible-ring"
          >
            Lihat Menu <span aria-hidden="true">↓</span>
          </a>}
        </div>

        {/* circular dish photo */}
        <div className="absolute -bottom-[18px] -right-[41px] h-[176px] w-[176px] -rotate-[9deg] overflow-hidden rounded-full border-[6px] border-white/70 shadow-[0_18px_38px_rgba(23,42,32,0.53)] max-[375px]:-right-[43px] max-[375px]:h-[147px] max-[375px]:w-[147px] md:bottom-[-18px] md:right-[-26px] md:h-[210px] md:w-[210px]">
          <Image
            src="/menu/paprik.webp"
            alt="Hidangan ayam paprik"
            fill
            priority
            sizes="210px"
            className="object-cover"
          />
        </div>

        {/* sticker */}
        <div className="absolute right-4 top-[17px] grid h-[55px] w-[55px] rotate-12 place-items-center rounded-full bg-[#fff8db] text-center text-[9px] font-extrabold leading-[1.2] text-[#705417]">
          {selection ? <>JOM<br />MAKAN!</> : <>PILIH<br />LAUK<br />ANDA!</>}
        </div>
      </div>
    </section>
  );
}
