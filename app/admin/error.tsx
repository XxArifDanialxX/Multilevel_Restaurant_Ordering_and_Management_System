"use client";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="owner-ui grid min-h-dvh place-items-center px-4 py-10">
      <div className="owner-glass w-full max-w-lg rounded-[24px] p-6 sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-green">Panel Pemilik</p>
        <h1 className="mt-3 text-2xl font-extrabold text-text">Panel tidak dapat dimuatkan</h1>
        <p className="mt-3 text-sm leading-relaxed text-text-muted">
          Semak sambungan PostgreSQL. Jika aplikasi baru dikemas kini, jalankan migrasi pangkalan data sebelum mencuba lagi.
        </p>
        <button type="button" onClick={reset} className="owner-action mt-6 min-h-[44px] rounded-xl px-5 text-sm font-bold">
          Cuba semula
        </button>
      </div>
    </main>
  );
}
