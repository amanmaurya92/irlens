import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { computeCacheKey } from "../backend/dist/src/cache.js";
import { compileWithClang, detectCapabilities } from "../backend/dist/src/compiler.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const presetsPath = resolve(__dirname, "presets.json");
const outPath = resolve(__dirname, "../frontend/src/data/compiledPresets.json");

const OPT_LEVELS = ["-O0", "-O1", "-O2", "-O3"];
const TARGETS = ["x86_64", "aarch64"];

async function main() {
  const caps = await detectCapabilities();
  if (!caps.available) {
    throw new Error("clang++ not available on PATH. Install clang++ to generate presets.");
  }
  console.log(`Generating real compiled presets with: ${caps.version}`);

  const presets = JSON.parse(await readFile(presetsPath, "utf8"));
  const compiled = {};

  for (const preset of presets) {
    console.log(`  Compiling preset: ${preset.id}`);
    compiled[preset.id] = {};
    for (const target of TARGETS) {
      compiled[preset.id][target] = {};
      for (const optLevel of OPT_LEVELS) {
        for (const runSimpleOpt of [false, true]) {
          const req = {
            source: preset.source,
            language: preset.language,
            optLevel,
            target,
            customPasses: runSimpleOpt ? ["inst-stats", "simple-opt"] : ["inst-stats"],
            includeDebugMap: true,
          };
          const key = computeCacheKey(req);
          const res = await compileWithClang(req, key, caps);
          // Attach illustrative ClangIR preview when native CIR is unavailable
          if (res.outputs.clangIrMode === "unavailable" && preset.clangIr) {
            res.outputs.clangIr = preset.clangIr;
            res.outputs.clangIrMode = "illustrative";
          }
          const variantKey = `${optLevel}|${runSimpleOpt ? "simple-opt" : "none"}`;
          compiled[preset.id][target][variantKey] = res;
        }
      }
    }
  }

  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(
    outPath,
    JSON.stringify({ generatedAt: new Date().toISOString(), compilerVersion: caps.version, presets, compiled }),
    "utf8"
  );
  console.log(`Wrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
