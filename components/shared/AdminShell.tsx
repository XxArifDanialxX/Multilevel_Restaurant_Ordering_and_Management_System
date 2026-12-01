/**
 * Admin shell — 2026 liquid-glass environment for cashier/kitchen routes.
 * Paints the mesh-gradient backdrop + blurred blobs and scopes the
 * `.admin-glass` CSS variable overrides (see globals.css) so every
 * token-driven component restyles to frosted glass automatically.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-glass relative isolate min-h-dvh">
      {/* Fixed mesh backdrop (design body gradients) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 75% 8%, rgba(126,219,195,.78), transparent 75%)," +
            "radial-gradient(ellipse 55% 55% at 21% 46%, rgba(158,206,219,.8), transparent 70%)," +
            "radial-gradient(ellipse 49% 44% at 87% 87%, rgba(224,191,138,.73), transparent 74%)," +
            "linear-gradient(135deg, #d6eeea 3%, #d6e5e9 48%, #f3e9d8 100%)",
          backgroundColor: "#d7e8e5",
        }}
      />
      {/* Blurred decorative blobs (design body::before / ::after) */}
      <div
        aria-hidden="true"
        className="fixed -z-10 right-[-12%] top-[8%] h-[min(52vw,680px)] w-[min(52vw,680px)] rounded-full"
        style={{
          background:
            "radial-gradient(circle at 38% 38%, rgba(61,156,137,.45), rgba(39,112,113,.1) 55%, transparent 68%)",
          filter: "blur(8px)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        className="fixed -z-10 bottom-[-38%] left-[19%] h-[min(51vw,680px)] w-[min(51vw,680px)] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(239,179,116,.51), rgba(239,201,167,.14) 60%, transparent 71%)",
          filter: "blur(8px)",
          pointerEvents: "none",
        }}
      />
      {children}
    </div>
  );
}
