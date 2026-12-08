import { execFileSync } from "node:child_process";
import path from "node:path";

const stateCode = process.argv[3] || "MI";
const targetScript = path.resolve(import.meta.dirname, "import-osm-national.ts");
execFileSync("tsx", [targetScript, `--state=${stateCode}`, "--force"], {
  stdio: "inherit",
});
