"use client";

import { useState } from "react";
import { PinPad } from "./PinPad";
import { BrandLogo } from "./BrandLogo";
import type { StaffRole } from "@/lib/constants";

/**
 * Shared PIN login form for /cashier/login and /kitchen/login.
 * Role is fixed per page — a kitchen PIN can't mint a cashier session.
 */
export function StaffLoginForm({ role }: { role: StaffRole }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [staffCode, setStaffCode] = useState("");

  async function handleSubmit(pin: string) {
    if (!/^STF\d{3,}$/.test(staffCode.trim().toUpperCase())) {
      setError("Enter your Staff ID first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, role, staffCode: staffCode.trim().toUpperCase() }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.error === "invalid_pin"
            ? "Invalid Staff ID or PIN. Try again."
            : body.error === "temporarily_locked" ? "Too many attempts. Try again in 15 minutes." : "Login failed.",
        );
      }
      // A document navigation clears cached staff data from the previous session.
      window.location.replace(`/${role}`);
    } catch (err) {
      setError(controller.signal.aborted ? "Login timed out. Check the server and database." : err instanceof Error ? err.message : "Login failed.");
      setSubmitting(false);
    } finally {
      clearTimeout(timeout);
    }
  }

  return (
    <div className="staff-ui relative flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10 text-text">
      <div className="absolute inset-x-0 top-0 h-52 bg-[radial-gradient(ellipse_at_top,rgba(61,156,137,0.18),transparent_70%)]" aria-hidden="true" />
      <div className="relative w-full max-w-sm overflow-hidden rounded-[25px] border border-white/72 bg-surface shadow-raised animate-fade-up backdrop-blur-[28px] saturate-[165%]">
        <div className="border-b border-border bg-surface-raised px-6 pb-6 pt-7 md:px-8">
          <BrandLogo decorative priority className="h-16 w-16" />
          <p className="mt-6 text-[11px] font-extrabold uppercase tracking-[0.19em] text-brass-600">
            Dayana Tomyam · Staff access
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.06em] text-text">
            {role === "cashier" ? "Cashier login" : "Kitchen login"}
            <span className="text-brass-500">.</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-text-muted md:text-base">
            Enter your Staff ID and {role} PIN to continue.
          </p>
        </div>

        <div className="p-6 md:p-8">
          <label htmlFor="staff-code" className="mb-2 block text-sm font-bold text-text">Staff ID</label>
          <input id="staff-code" value={staffCode} onChange={(event) => setStaffCode(event.target.value.toUpperCase())} autoComplete="username" placeholder="STF001" className="mb-5 min-h-[48px] w-full rounded-xl border border-border bg-muted px-4 text-base text-text focus-visible-ring" />

          <PinPad
            key={error ?? "ready"}
            onSubmit={handleSubmit}
            submitting={submitting}
            error={error}
          />

        </div>
      </div>
    </div>
  );
}
