import rawBundle from "../data/compiledPresets.json";
import type {
  CompileRequest,
  CompileResponse,
  CompiledPresetBundle,
  PresetDefinition,
} from "../types";

export const presetBundle = rawBundle as unknown as CompiledPresetBundle;
export const PRESETS: PresetDefinition[] = presetBundle.presets;

const lruCache = new Map<string, CompileResponse>();
const MAX_CACHE = 64;

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeSource(src: string): string {
  return src.replace(/\r\n/g, "\n").trim();
}

export function findMatchingPreset(source: string): PresetDefinition | undefined {
  const norm = normalizeSource(source);
  return PRESETS.find((p) => normalizeSource(p.source) === norm);
}

export async function compileWithSnapshotEngine(
  req: CompileRequest
): Promise<CompileResponse> {
  const t0 = performance.now();
  const key = await sha256Hex(
    JSON.stringify({
      source: normalizeSource(req.source),
      language: req.language,
      optLevel: req.optLevel,
      target: req.target,
      customPasses: [...req.customPasses].sort(),
      includeDebugMap: req.includeDebugMap,
    })
  );

  const cached = lruCache.get(key);
  if (cached) {
    lruCache.delete(key);
    lruCache.set(key, cached);
    return {
      ...cached,
      cacheHit: true,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    };
  }

  const preset = findMatchingPreset(req.source);
  if (!preset) {
    throw new Error(
      "Custom source editing requires the live IRLens backend (run `docker compose up` locally or configure VITE_API_URL). In GitHub Pages snapshot mode, select any of the 6 pre-compiled C++ microbenchmarks."
    );
  }

  const runSimpleOpt = req.customPasses.includes("simple-opt");
  const variantKey = `${req.optLevel}|${runSimpleOpt ? "simple-opt" : "none"}`;
  const targetMap = presetBundle.compiled[preset.id]?.[req.target];
  const entry = targetMap?.[variantKey];
  if (!entry) {
    throw new Error(`No pre-compiled snapshot found for ${preset.id} (${variantKey}).`);
  }

  const result: CompileResponse = {
    ...entry,
    cacheHit: false,
    cacheKey: key,
    lineMap: req.includeDebugMap ? entry.lineMap : {},
    durationMs: Number((performance.now() - t0).toFixed(2)),
  };

  if (lruCache.size >= MAX_CACHE) {
    const oldest = lruCache.keys().next().value;
    if (oldest) lruCache.delete(oldest);
  }
  lruCache.set(key, result);
  return result;
}
