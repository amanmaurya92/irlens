import type { CompileRequest, CustomPass, Language, OptLevel, TargetArch } from "./types.js";

export const MAX_SOURCE_BYTES = 64 * 1024; // 64 KB cap per blueprint security checklist

const ALLOWED_LANGUAGES = new Set<Language>(["c", "cpp"]);
const ALLOWED_OPT_LEVELS = new Set<OptLevel>(["-O0", "-O1", "-O2", "-O3"]);
const ALLOWED_TARGETS = new Set<TargetArch>(["x86_64", "aarch64"]);
const ALLOWED_PASSES = new Set<CustomPass>(["inst-stats", "simple-opt"]);

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function validateCompileRequest(raw: unknown): CompileRequest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ValidationError("Request body must be a JSON object.");
  }

  const body = raw as Record<string, unknown>;

  if (typeof body.source !== "string") {
    throw new ValidationError("'source' must be a string.");
  }
  if (body.source.trim().length === 0) {
    throw new ValidationError("'source' cannot be empty.");
  }
  if (Buffer.byteLength(body.source, "utf8") > MAX_SOURCE_BYTES) {
    throw new ValidationError(
      `'source' exceeds maximum allowed size of ${MAX_SOURCE_BYTES} bytes.`
    );
  }

  const language = (body.language ?? "cpp") as Language;
  if (!ALLOWED_LANGUAGES.has(language)) {
    throw new ValidationError(`Unsupported language '${String(language)}'. Allowed: c, cpp.`);
  }

  const optLevel = (body.optLevel ?? "-O2") as OptLevel;
  if (!ALLOWED_OPT_LEVELS.has(optLevel)) {
    throw new ValidationError(
      `Disallowed optLevel '${String(optLevel)}'. Allowed: -O0, -O1, -O2, -O3.`
    );
  }

  const target = (body.target ?? "x86_64") as TargetArch;
  if (!ALLOWED_TARGETS.has(target)) {
    throw new ValidationError(
      `Unsupported target '${String(target)}'. Allowed: x86_64, aarch64.`
    );
  }

  const rawPasses = body.customPasses ?? ["inst-stats"];
  if (!Array.isArray(rawPasses)) {
    throw new ValidationError("'customPasses' must be an array.");
  }
  const customPasses: CustomPass[] = [];
  for (const p of rawPasses) {
    if (typeof p !== "string" || !ALLOWED_PASSES.has(p as CustomPass)) {
      throw new ValidationError(
        `Disallowed pass '${String(p)}'. Allowed: inst-stats, simple-opt.`
      );
    }
    if (!customPasses.includes(p as CustomPass)) {
      customPasses.push(p as CustomPass);
    }
  }

  const includeDebugMap =
    body.includeDebugMap === undefined ? true : Boolean(body.includeDebugMap);

  return {
    source: body.source,
    language,
    optLevel,
    target,
    customPasses,
    includeDebugMap,
  };
}
