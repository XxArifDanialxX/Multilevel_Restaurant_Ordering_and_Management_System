import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const runtime = "nodejs";

const mime = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp)$/.exec(file);
  if (!match) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(resolve(process.env.MENU_UPLOAD_DIR ?? "public/menu/uploads", file));
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": mime[match[2] as keyof typeof mime], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
