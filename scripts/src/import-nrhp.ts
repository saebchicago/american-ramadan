import { pool } from "@workspace/db";

const SOURCE_URL =
  "https://mapservices.nps.gov/arcgis/rest/services/cultural_resources/nrhp_locations/MapServer/0/query";
const LICENSE = "Public Domain (U.S. Government)";
const ATTRIBUTION = "National Park Service (National Register of Historic Places)";

const SENSITIVE_NAME_RE =
  /\b(archaeological|archeological|burial\s+ground|burial\s+mound|indian\s+mound|effigy\s+mound|mound\s+group|sacred\s+site|ceremonial\s+site|petroglyph|rock\s+art|shell\s+midden|cemetery|graveyard|necropolis)\b/i;

interface NrhpFeature {
  attributes?: {
    NRIS_Refnum?: string;
    RESNAME?: string;
    ResType?: string;
    CertDate?: number | string | null;
    Is_NHL?: string | null;
    CONSTRANT?: string | null;
    NARA_URL?: string | null;
    State?: string | null;
  };
  geometry?: {
    x?: number;
    y?: number;
  };
}

function formatCertYear(val: number | string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") {
    const d = new Date(val);
    const yr = d.getUTCFullYear();
    return yr >= 1966 && yr <= 2030 ? String(yr) : null;
  }
  const m = String(val).match(/(\d{4})/);
  return m ? m[1] : null;
}

async function fetchBatch(offset: number, pageSize: number): Promise<NrhpFeature[]> {
  const params = new URLSearchParams({
    where: "1=1",
    outFields: "NRIS_Refnum,RESNAME,ResType,CertDate,Is_NHL,CONSTRANT,NARA_URL,State",
    outSR: "4326",
    orderByFields: "OBJECTID ASC",
    resultOffset: String(offset),
    resultRecordCount: String(pageSize),
    f: "json",
  });
  const res = await fetch(`${SOURCE_URL}?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) {
    throw new Error(`NPS NRHP MapServer HTTP ${res.status} at offset ${offset}`);
  }
  const data = (await res.json()) as { features?: NrhpFeature[]; error?: { message?: string } };
  if (data.error) {
    throw new Error(`NPS NRHP MapServer error: ${data.error.message || "unknown"}`);
  }
  return data.features || [];
}

async function main() {
  const vintage = new Date().toISOString().slice(0, 10);
  const pageSize = 2000;
  let offset = 0;
  let totalImported = 0;
  let totalSuppressed = 0;

  console.log(`Importing NPS NRHP spatial layer | source: ${SOURCE_URL} | vintage: ${vintage}`);

  while (true) {
    const features = await fetchBatch(offset, pageSize);
    if (features.length === 0) break;

    const batchRows: Array<{
      sourceId: string;
      name: string;
      kind: string;
      lat: number;
      lon: number;
      inception: string | null;
      designation: string;
      sourceUrl: string;
      suppressed: boolean;
      suppressReason: string | null;
    }> = [];

    const seenInBatch = new Set<string>();

    for (const f of features) {
      const attrs = f.attributes || {};
      const refnum = (attrs.NRIS_Refnum || "").trim();
      const name = (attrs.RESNAME || "").trim();
      const lon = f.geometry?.x;
      const lat = f.geometry?.y;

      if (!refnum || !name || typeof lat !== "number" || typeof lon !== "number") continue;
      if (Number.isNaN(lat) || Number.isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
      if (seenInBatch.has(refnum)) continue;
      seenInBatch.add(refnum);

      const resType = (attrs.ResType || "Historic Property").trim();
      const constraint = (attrs.CONSTRANT || "").toLowerCase();
      const isRestricted =
        constraint.includes("restrict") ||
        constraint.includes("address restricted") ||
        SENSITIVE_NAME_RE.test(name) ||
        resType.toLowerCase().includes("archaeolog");

      const designation =
        attrs.Is_NHL && String(attrs.Is_NHL).toUpperCase() === "X"
          ? "National Historic Landmark (NRHP)"
          : "National Register of Historic Places";

      const sourceUrl =
        attrs.NARA_URL && attrs.NARA_URL.startsWith("http")
          ? attrs.NARA_URL.trim()
          : `https://npgallery.nps.gov/AssetDetail/NRIS/${encodeURIComponent(refnum)}`;

      batchRows.push({
        sourceId: refnum,
        name: name.slice(0, 240),
        kind: resType.toLowerCase().replace(/\s+/g, "_").slice(0, 80) || "historic_property",
        lat,
        lon,
        inception: formatCertYear(attrs.CertDate),
        designation,
        sourceUrl,
        suppressed: isRestricted,
        suppressReason: isRestricted ? "sensitive_or_restricted_nrhp" : null,
      });

      if (isRestricted) totalSuppressed += 1;
    }

    if (batchRows.length > 0) {
      const now = new Date();
      const CHUNK = 500;
      for (let i = 0; i < batchRows.length; i += CHUNK) {
        const chunk = batchRows.slice(i, i + CHUNK);
        const values: unknown[] = [];
        const placeholders: string[] = [];
        chunk.forEach((r, idx) => {
          const b = idx * 14;
          placeholders.push(
            `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9}, $${b + 10}, $${b + 11}, $${b + 12}, $${b + 13}, $${b + 14})`,
          );
          values.push(
            "nrhp",
            r.sourceId,
            r.name,
            r.kind,
            r.lat,
            r.lon,
            r.inception,
            r.designation,
            r.sourceUrl,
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
            inception = EXCLUDED.inception,
            designation = EXCLUDED.designation,
            source_url = EXCLUDED.source_url,
            retrieved_at = EXCLUDED.retrieved_at,
            suppressed = EXCLUDED.suppressed,
            suppress_reason = EXCLUDED.suppress_reason`,
          values,
        );
      }
      totalImported += batchRows.length;
    }

    offset += features.length;
    if (offset % 10000 === 0 || features.length < pageSize) {
      console.log(`  NRHP progress: ${totalImported} rows imported (${totalSuppressed} suppressed)...`);
    }
    if (features.length < pageSize) break;
  }

  console.log(
    `Imported NRHP | source: ${SOURCE_URL} | vintage: ${vintage} | total: ${totalImported} | suppressed: ${totalSuppressed}`,
  );
  await pool.end();
}

main().catch(async (err) => {
  console.error("NRHP import failed:", err);
  await pool.end();
  process.exit(1);
});
