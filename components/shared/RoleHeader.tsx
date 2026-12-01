"use client";

import { useRouter } from "next/navigation";
import { BrandLogo } from "./BrandLogo";

/**
 * Admin header — dark pine frosted bar from the glassmorphism design
 * (echoes the design's sidebar treatment).
 */
export function RoleHeader({
  role,
  name,
}: {
  role: "cashier" | "kitchen";
  name: string;
}) {
  const router = useRouter();

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace(`/${role}/login`);
      router.refresh();
    }
  }

  return (
    <header
      className="sticky top-0 z-30 border-r border-white/25 shadow-[10px_0_45px_rgba(19,49,50,0.13)]"
      style={{
        background:
          "linear-gradient(145deg, rgba(10,47,52,.81), rgba(20,63,60,.68))",
        backdropFilter: "blur(36px) saturate(160%)",
        WebkitBackdropFilter: "blur(36px) saturate(160%)",
        boxShadow:
          "10px 0 45px rgba(19,49,50,.13), inset -1px 0 rgba(255,255,255,.12)",
      }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogo decorative priority className="h-11 w-11" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-extrabold tracking-[0.3px] text-[#eaf2ef] md:text-base">
              Dayana Tomyam
              <span className="ml-1.5 font-normal text-[#a1b7b4]">·</span>
              <span className="ml-1.5 capitalize text-brass-400">{role}</span>
            </p>
            <p className="truncate text-xs text-[#a1b7b4] md:text-sm">{name}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="min-h-[44px] shrink-0 rounded-xl border border-white/25 bg-white/15 px-4 py-2 text-sm font-bold text-[#eaf2ef] backdrop-blur-xl transition-colors hover:bg-white/25 focus-visible-ring md:text-base"
        >
          Log out
        </button>
      </div>
    </header>
  );
}
