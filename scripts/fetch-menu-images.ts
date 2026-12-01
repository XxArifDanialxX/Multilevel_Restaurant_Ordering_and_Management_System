/**
 * Downloads real food photos from Wikimedia Commons (free licenses) for every
 * menu item and writes attribution to public/menu/CREDITS.md.
 *
 * Usage: npm run images:fetch
 * Idempotent: existing files are skipped. No DB access — paths are synced by db:seed.
 */
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { SEED_MENU, slugify } from "../db/seed-data";

const OUT_DIR = path.join(process.cwd(), "public", "menu");
const WIDTH = 960;
const UA =
  "DayanaTomyamLocalDev/1.0 (educational restaurant demo; runs locally, no scraping)";
const DELAY_MS = 600;

/** Wikimedia rate-limits hard (429) — back off aggressively. */
async function fetchWithRetry(
  url: string,
  tries = 5,
): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        const retryAfter = Number(res.headers.get("retry-after") ?? "0");
        const waitMs = Math.max(
          retryAfter * 1000,
          1_500 * 2 ** attempt + Math.random() * 500,
        );
        console.log(
          `  … HTTP ${res.status}, backing off ${Math.round(waitMs / 1000)}s (attempt ${attempt + 1}/${tries})`,
        );
        await sleep(waitMs);
        lastErr = new Error(`HTTP ${res.status}`);
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      await sleep(1_000 * 2 ** attempt);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("fetch failed");
}

const BAD_TITLE = /(logo|icon|map|diagram|chart|drawing|sketch|poster|stamp|coin|sign|flag|cover|screenshot)/i;
const OK_EXT = /\.(jpe?g|png)$/i;

type Credit = {
  dish: string;
  file: string;
  title: string;
  author: string;
  license: string;
  url: string;
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

type CommonsPage = {
  title: string;
  index?: number;
  imageinfo?: Array<{
    thumburl?: string;
    descriptionurl?: string;
    width?: number;
    height?: number;
    extmetadata?: Record<
      string,
      { value?: string; source?: string }
    >;
  }>;
};

async function searchCommons(
  query: string,
): Promise<CommonsPage[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: String(WIDTH),
    format: "json",
    origin: "*",
  });
  const res = await fetchWithRetry(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
  );
  if (!res.ok) throw new Error(`search ${res.status} for "${query}"`);
  const data = (await res.json()) as {
    query?: { pages?: Record<string, CommonsPage> };
  };
  const pages = data.query?.pages ?? {};
  return Object.values(pages).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
}

async function pickAndDownload(
  queries: string[],
  outFile: string,
): Promise<{ ok: true; credit: Omit<Credit, "file" | "dish"> } | { ok: false; reason: string }> {
  let lastReason = "no results";

  for (const query of queries) {
    let pages: CommonsPage[];
    try {
      pages = await searchCommons(query);
    } catch (err) {
      lastReason = err instanceof Error ? err.message : "search failed";
      continue;
    }

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info?.thumburl) continue;
      if (!OK_EXT.test(page.title)) continue;
      if (BAD_TITLE.test(page.title)) continue;
      // Prefer real photos with enough resolution
      if (typeof info.width === "number" && info.width > 0 && info.width < 640) {
        lastReason = "too small";
        continue;
      }

      try {
        const dl = await fetchWithRetry(info.thumburl.split("?")[0]);
        if (!dl.ok) {
          lastReason = `download ${dl.status}`;
          continue;
        }
        const type = dl.headers.get("content-type") ?? "";
        if (!type.startsWith("image/")) {
          lastReason = `not an image (${type})`;
          continue;
        }
        const buf = Buffer.from(await dl.arrayBuffer());
        if (buf.byteLength < 5_000) {
          lastReason = "too few bytes";
          continue;
        }
        await writeFile(outFile, buf);

        const meta = info.extmetadata ?? {};
        return {
          ok: true,
          credit: {
            title: page.title.replace(/^File:/, ""),
            author: meta.Artist?.value
              ? stripHtml(meta.Artist.value)
              : "Unknown",
            license: meta.LicenseShortName?.value
              ? stripHtml(meta.LicenseShortName.value)
              : "See source",
            url: info.descriptionurl ?? "",
          },
        };
      } catch (err) {
        lastReason = err instanceof Error ? err.message : "download failed";
      }
    }
  }
  return { ok: false, reason: lastReason };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const credits: Credit[] = [];
  const failed: Array<{ dish: string; reason: string }> = [];
  let downloaded = 0;
  let skipped = 0;

  for (const item of SEED_MENU) {
    // Design assets: exact shared file from the approved menu design.
    if (item.imageFile) {
      const outFile = path.join(OUT_DIR, item.imageFile);
      if (await exists(outFile)) {
        skipped++;
        credits.push({
          dish: item.name,
          file: item.imageFile,
          title: "(design asset on disk)",
          author: "—",
          license: "—",
          url: "",
        });
      } else {
        failed.push({ dish: item.name, reason: `missing design asset ${item.imageFile}` });
        console.log(`✗ ${item.name} — missing ${item.imageFile}`);
      }
      continue;
    }

    const queries = item.imageQueries ?? [];
    if (queries.length === 0) {
      failed.push({ dish: item.name, reason: "no imageFile or imageQueries" });
      continue;
    }

    const slug = slugify(item.name);
    const file = `${slug}.jpg`;
    const outFile = path.join(OUT_DIR, file);

    if (await exists(outFile)) {
      skipped++;
      credits.push({
        dish: item.name,
        file,
        title: "(already on disk)",
        author: "—",
        license: "—",
        url: "",
      });
      continue;
    }

    const result = await pickAndDownload(queries, outFile);
    if (result.ok) {
      downloaded++;
      credits.push({ dish: item.name, file, ...result.credit });
      console.log(`✓ ${item.name} → ${file}  (${result.credit.license})`);
    } else {
      failed.push({ dish: item.name, reason: result.reason });
      console.log(`✗ ${item.name} — ${result.reason}`);
    }
    await sleep(DELAY_MS);
  }

  // Attribution file (Commons licenses require credit).
  // Only rewrite when something new was fetched — otherwise an all-design-asset
  // run would clobber the real license table with placeholder rows.
  if (downloaded > 0) {
    const lines = [
      "# Menu image credits",
      "",
      "Photos downloaded from [Wikimedia Commons](https://commons.wikimedia.org) by",
      "`npm run images:fetch`. Each dish links to its source file page and license.",
      "Images are stored locally in `public/menu/` — the app never hotlinks.",
      "",
      "| Dish | File | Source | Author | License |",
      "|---|---|---|---|---|",
      ...credits.map((c) => {
        const source = c.url ? `[${c.title}](${c.url})` : c.title;
        return `| ${c.dish} | \`${c.file}\` | ${source} | ${c.author.replace(/\|/g, "/")} | ${c.license.replace(/\|/g, "/")} |`;
      }),
      "",
    ];
    if (failed.length > 0) {
      lines.push(
        "## Not fetched",
        "",
        ...failed.map((f) => `- **${f.dish}** — ${f.reason}`),
        "",
        "Cards for these items fall back to the branded gradient placeholder.",
        "",
      );
    }
    await writeFile(path.join(OUT_DIR, "CREDITS.md"), lines.join("\n"));
  } else if (!(await exists(path.join(OUT_DIR, "CREDITS.md")))) {
    await writeFile(
      path.join(OUT_DIR, "CREDITS.md"),
      "# Menu image credits\n\nNo per-item fetches yet. Design assets live in `public/menu/`.\n",
    );
  }

  console.log(
    `\nDone: ${downloaded} downloaded, ${skipped} already present, ${failed.length} failed.`,
  );
  console.log(`Credits → public/menu/CREDITS.md`);
  if (failed.length > 0) process.exitCode = 0; // placeholder fallback is OK
}

main().catch((err) => {
  console.error("Image fetch failed:", err);
  process.exit(1);
});
