import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

type CloudflareStorageEnv = {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_MENU_BUCKET?: string;
  MENU_UPLOAD_DIR?: string;
};

const cfContextSymbol = Symbol.for("__cloudflare-context__");

function readEnv(key: keyof CloudflareStorageEnv): string | undefined {
  const ctx = (globalThis as Record<PropertyKey, unknown>)[cfContextSymbol] as
    | { env?: CloudflareStorageEnv }
    | undefined;
  return ctx?.env?.[key] ?? process.env[key];
}

function getSupabaseStorageConfig() {
  const rawUrl = readEnv("SUPABASE_URL")?.trim();
  const serviceKey = readEnv("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const bucket = readEnv("SUPABASE_MENU_BUCKET")?.trim() || "menu-uploads";
  if (!rawUrl || !serviceKey) return null;
  return {
    baseUrl: rawUrl.replace(/\/+$/, ""),
    serviceKey,
    bucket,
  };
}

function supabaseAuthHeaders(serviceKey: string): Record<string, string> {
  // New Supabase sb_secret_* keys are not JWTs and fail if sent as Bearer tokens.
  if (serviceKey.startsWith("sb_secret_")) {
    return { apikey: serviceKey };
  }
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
}

function localUploadPath(file: string): string {
  const dir = readEnv("MENU_UPLOAD_DIR") ?? "public/menu/uploads";
  return resolve(/*turbopackIgnore: true*/ dir, file);
}

export async function saveMenuUpload(
  file: string,
  bytes: Buffer,
  contentType: string,
): Promise<void> {
  const supabase = getSupabaseStorageConfig();
  if (supabase) {
    const res = await fetch(
      `${supabase.baseUrl}/storage/v1/object/${encodeURIComponent(supabase.bucket)}/${encodeURIComponent(file)}`,
      {
        method: "POST",
        headers: {
          ...supabaseAuthHeaders(supabase.serviceKey),
          "Content-Type": contentType,
          "x-upsert": "false",
        },
        body: new Uint8Array(bytes),
      },
    );
    if (!res.ok) {
      throw new Error(`Supabase Storage upload failed (${res.status})`);
    }
    return;
  }

  const dir = resolve(/*turbopackIgnore: true*/ readEnv("MENU_UPLOAD_DIR") ?? "public/menu/uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(/*turbopackIgnore: true*/ dir, file), bytes, { flag: "wx" });
}

export async function readMenuUpload(file: string): Promise<Uint8Array | null> {
  const supabase = getSupabaseStorageConfig();
  if (supabase) {
    const res = await fetch(
      `${supabase.baseUrl}/storage/v1/object/authenticated/${encodeURIComponent(supabase.bucket)}/${encodeURIComponent(file)}`,
      {
        headers: supabaseAuthHeaders(supabase.serviceKey),
      },
    );
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  }

  try {
    const bytes = await readFile(/*turbopackIgnore: true*/ localUploadPath(file));
    return new Uint8Array(bytes);
  } catch {
    return null;
  }
}
