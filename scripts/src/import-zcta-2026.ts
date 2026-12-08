import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pool } from "@workspace/db";

const execFileAsync = promisify(execFile);

const SOURCE_URL =
  "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2026_Gazetteer/2026_Gaz_zcta_national.zip";
const VINTAGE = "2026";
const WORK_DIR = "/tmp/census-zcta-2026";

async function main() {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const zipPath = path.join(WORK_DIR, "2026_Gaz_zcta_national.zip");

  console.log(`Downloading Census ZCTA Gazetteer (${VINTAGE}) from ${SOURCE_URL}...`);
  await execFileAsync("curl", ["-fsSL", "-o", zipPath, SOURCE_URL]);
  await execFileAsync("unzip", ["-o", "-q", zipPath, "-d", WORK_DIR]);

  const txtFile = fs.readdirSync(WORK_DIR).find((f) => f.endsWith(".txt"));
  if (!txtFile) {
    throw new Error("No .txt file found inside 2026_Gaz_zcta_national.zip");
  }
  const txtPath = path.join(WORK_DIR, txtFile);

  const rl = readline.createInterface({
    input: fs.createReadStream(txtPath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  let headerCols: string[] | null = null;
  let geoidIdx = -1;
  let latIdx = -1;
  let lonIdx = -1;
  let delimiter = "|";

  const rows: Array<{ zcta: string; lat: number; lon: number }> = [];

  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;

    if (!headerCols) {
      delimiter = line.includes("|") ? "|" : "\t";
      headerCols = line.split(delimiter).map((c) => c.trim().toUpperCase());
      geoidIdx = headerCols.findIndex((c) => c === "GEOID" || c === "ZCTA5" || c.includes("GEOID"));
      latIdx = headerCols.findIndex((c) => c === "INTPTLAT" || c.includes("LAT"));
      lonIdx = headerCols.findIndex((c) => c === "INTPTLONG" || c.includes("LON"));
      if (geoidIdx < 0 || latIdx < 0 || lonIdx < 0) {
        throw new Error(`Could not locate GEOID/LAT/LON columns in header: ${headerCols.join(", ")}`);
      }
      console.log(`Detected columns (delimiter="${delimiter}"): GEOID=${headerCols[geoidIdx]}, LAT=${headerCols[latIdx]}, LON=${headerCols[lonIdx]}`);
      continue;
    }

    const parts = line.split(delimiter).map((s) => s.trim());
    const zcta = parts[geoidIdx];
    const lat = Number(parts[latIdx]);
    const lon = Number(parts[lonIdx]);
    if (!zcta || !/^\d{5}$/.test(zcta) || Number.isNaN(lat) || Number.isNaN(lon)) continue;
    rows.push({ zcta, lat, lon });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const BATCH_SIZE = 1000;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      const values: unknown[] = [];
      const placeholders: string[] = [];
      batch.forEach((r, idx) => {
        const b = idx * 4;
        placeholders.push(`($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4})`);
        values.push(r.zcta, r.lat, r.lon, VINTAGE);
      });
      await client.query(
        `INSERT INTO zcta_centroids (zcta, lat, lon, vintage)
         VALUES ${placeholders.join(", ")}
         ON CONFLICT (zcta) DO UPDATE SET
           lat = EXCLUDED.lat,
           lon = EXCLUDED.lon,
           vintage = EXCLUDED.vintage`,
        values,
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    fs.rmSync(WORK_DIR, { recursive: true, force: true });
  }

  console.log(`Imported zcta_centroids | source: ${SOURCE_URL} | vintage: ${VINTAGE} | rows: ${rows.length}`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("Census ZCTA import failed:", err);
  await pool.end();
  process.exit(1);
});
