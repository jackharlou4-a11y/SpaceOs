import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist")
  .filter((f) => f !== "sw.js")
  .sort();
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("dist/" + f));
const version = hash.digest("hex").slice(0, 16);
const worker = readFileSync("worker.js", "utf8");
writeFileSync(
  "dist/sw.js",
  "const version=" +
    JSON.stringify(version) +
    ", files=" +
    JSON.stringify(files) +
    ";\n" +
    worker,
);
