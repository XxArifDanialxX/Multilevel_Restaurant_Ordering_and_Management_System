import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/owner-auth";

export const runtime = "nodejs";

function extension(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function POST(req: Request) {
  const auth = await requireOwner(req);
  if (!auth.owner) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  let form: FormData;
  try { form = await req.formData(); }
  catch { return NextResponse.json({ error: "invalid_upload" }, { status: 400 }); }
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0 || file.size > 5_000_000) {
    return NextResponse.json({ error: "validation_error", issues: [{ path: ["image"], message: "Gambar mestilah tidak melebihi 5 MB." }] }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = extension(bytes);
  const mime = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
  if (!ext || file.type !== mime[ext]) {
    return NextResponse.json({ error: "validation_error", issues: [{ path: ["image"], message: "Gunakan gambar JPG, PNG atau WebP yang sah." }] }, { status: 400 });
  }
  const dir = resolve(process.env.MENU_UPLOAD_DIR ?? "public/menu/uploads");
  const name = `${randomUUID()}.${ext}`;
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, name), bytes, { flag: "wx" });
    return NextResponse.json({ imageUrl: `/api/menu/uploads/${name}` }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
