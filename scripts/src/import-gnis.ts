import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pool } from "@workspace/db";

const execFileAsync = promisify(execFile);

const DATASETS = [
  {
    label: "USGS GNIS Historical Features",
    url: "https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/Topical/HistoricalFeatures_National_Text.zip",
    kindDefault: "historical_feature",
  },
  {
    label: "USGS GNIS Populated Places",
    url: "https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/Topical/PopulatedPlaces_National_Text.zip",
    kindDefault: "populated_place",
  },
];

const LICENSE = "Public Domain (U.S. Geological Survey)";
const ATTRIBUTION = "U.S. Geological Survey (GNIS)";
const WORK_DIR = "/tmp/usgs-gnis";

const SUPPRESSED_RE =
  /\b(archaeological|archeological|burial\s+ground|burial\s+mound|indian\s+mound|effigy\s+mound|sacred\s+site|ceremonial\s+site|petroglyph|cemetery|graveyard|mausoleum|necropolis)\b/i;

async function importGnisDataset(dataset: (typeof DATASETS)[number], vintage: string): Promise<{ imported: number; suppressed: number }> {
  const dir = path.join(WORK_DIR, dataset.kindDefault);
  fs.mkdirSync(dir, { recursive: true });
  const zipPath = path.join(dir, "gnis.zip");

  await execFileAsync("curl", ["-fsSL", "-o", zipPath, dataset.url], { maxBuffer: 10 * 1024 * 1024 });
  await execFileAsync("unzip", ["-o", "-q", zipPath, "-d", dir]);

  // Find largest .txt file recursively (USGS zips place files under Text/)
  const txtFiles: Array<{ fullPath: string; size: number }> = [];
  function walkDir(d: string) {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walkDir(p);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith(".txt")) {
        txtFiles.push({ fullPath: p, size: fs.statSync(p).size });
      }
    }
  }
  walkDir(dir);
  txtFiles.sort((a, b) => b.size - a.size);

  if (txtFiles.length === 0) {
    throw new Error(`No .txt file found in ${dataset.url}`);
  }
  const txtPath = txtFiles[0].fullPath;

  const rl = readline.createInterface({
    input: fs.createReadStream(txtPath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  let cols: string[] | null = null;
  let idIdx = -1;
  let nameIdx = -1;
  let classIdx = -1;
  let latIdx = -1;
  let lonIdx = -1;

  let batch: Array<{
    sourceId: string;
    name: string;
    kind: string;
    lat: number;
    lon: number;
    suppressed: boolean;
    suppressReason: string | null;
  }> = [];

  let imported = 0;
  let suppressedCount = 0;
  const now = new Date();

  async function flush() {
    if (batch.length === 0) return;
    // Deduplicate within batch by sourceId
    const map = new Map<string, (typeof batch)[number]>();
    for (const r of batch) map.set(r.sourceId, r);
    const unique = Array.from(map.values());

    const values: unknown[] = [];
    const placeholders: string[] = [];
    unique.forEach((r, idx) => {
      const b = idx * 14;
      placeholders.push(
        `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9}, $${b + 10}, $${b + 11}, $${b + 12}, $${b + 13}, $${b + 14})`,
      );
      values.push(
        "gnis",
        r.sourceId,
        r.name,
        r.kind,
        r.lat,
        r.lon,
        null,
        null,
        `https://edits.nationalmap.gov/apps/gaz-domestic/public/summary/${encodeURIComponent(r.sourceId)}`,
        LICENSE,
        ATTRIBUTION,
        now,
        r.suppressed,
        r.suppressReason,
      );
    });

    await pool.query(
      `INSERT INTO place_items (
        source, source_id, name, kind, lat, lon, inception, designation, source_url, license, attribution, retrieved_at, suppressed, suppress_reason
      ) VALUES ${placeholders.join(", ")}
      ON CONFLICT (source, source_id) DO UPDATE SET
        name = EXCLUDED.name,
        kind = EXCLUDED.kind,
        lat = EXCLUDED.lat,
        lon = EXCLUDED.lon,
        retrieved_at = EXCLUDED.retrieved_at,
        suppressed = EXCLUDED.suppressed,
        suppress_reason = EXCLUDED.suppress_reason`,
      values,
    );
    imported += unique.length;
    batch = [];
  }

  for await (const rawLine of rl) {
    const line = rawLine.replace(/^\uFEFF/, "").trim();
    if (!line) continue;

    if (!cols) {
      cols = line.split("|").map((c) => c.trim().toLowerCase());
      idIdx = cols.findIndex((c) => c === "feature_id");
      nameIdx = cols.findIndex((c) => c === "feature_name");
      classIdx = cols.findIndex((c) => c === "feature_class");
      latIdx = cols.findIndex((c) => c === "prim_lat_dec");
      lonIdx = cols.findIndex((c) => c === "prim_long_dec");
      if (idIdx < 0 || nameIdx < 0 || latIdx < 0 || lonIdx < 0) {
        throw new Error(`Unexpected GNIS header columns: ${cols.join(", ")}`);
      }
      continue;
    }

    const parts = line.split("|");
    const sourceId = (parts[idIdx] || "").trim();
    const name = (parts[nameIdx] || "").trim();
    const fClass = classIdx >= 0 ? (parts[classIdx] || "").trim() : "";
    const lat = Number((parts[latIdx] || "").trim());
    const lon = Number((parts[lonIdx] || "").trim());

    if (!sourceId || !name || Number.isNaN(lat) || Number.isNaN(lon)) continue;
    if (lat === 0 && lon === 0) continue;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;

    const suppressed = SUPPRESSED_RE.test(name) || fClass.toLowerCase() === "cemetery";
    if (suppressed) suppressedCount += 1;

    batch.push({
      sourceId,
      name: name.slice(0, 240),
      kind: fClass ? fClass.toLowerCase().replace(/\s+/g, "_") : dataset.kindDefault,
      lat,
      lon,
      suppressed,
      suppressReason: suppressed ? "sensitive_or_burial_gnis" : null,
    });

    if (batch.length >= 1000) {
      await flush();
    }
  }

  await flush();
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(
    `Imported ${dataset.label} | source: ${dataset.url} | vintage: ${vintage} | rows: ${imported} | suppressed: ${suppressedCount}`,
  );
  return { imported, suppressed: suppressedCount };
}

async function main() {
  const vintage = new Date().toISOString().slice(0, 10);
  let total = 0;
  for (const ds of DATASETS) {
    const res = await importGnisDataset(ds, vintage);
    total += res.imported;
  }
  console.log(`USGS GNIS import complete. Total rows: ${total}`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("USGS GNIS import failed:", err);
  await pool.end();
  process.exit(1);
});
