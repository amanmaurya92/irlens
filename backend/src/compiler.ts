import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import {
  analyzeLLVMIR,
  buildLineMap,
  extractCFG,
  parseDiagnostics,
  runSimpleOptFallback,
} from "./parser.js";
import type { CompileRequest, CompileResponse, DiagnosticItem, TargetArch } from "./types.js";

const execFileAsync = promisify(execFile);

const COMPILE_TIMEOUT_MS = 5000;
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024; // 2 MB

const TARGET_TRIPLES: Record<TargetArch, string> = {
  x86_64: "x86_64-linux-gnu",
  aarch64: "aarch64-linux-gnu",
};

export interface CompilerCapabilities {
  available: boolean;
  binary: string;
  version: string;
  clangIrSupported: boolean;
  driverAvailable: boolean;
  driverPath: string | null;
}

function getCompilerBinary(language: "c" | "cpp"): string {
  if (language === "c") {
    return process.env.IRLENS_CLANG_C || "clang";
  }
  return process.env.IRLENS_CLANG_CXX || "clang++";
}

export async function detectCapabilities(): Promise<CompilerCapabilities> {
  const binary = getCompilerBinary("cpp");
  let available = false;
  let version = "unavailable";
  let clangIrSupported = false;

  try {
    const { stdout } = await execFileAsync(binary, ["--version"], {
      timeout: 3000,
    });
    available = true;
    version = stdout.split(/\r?\n/)[0]?.trim() || "clang";
    try {
      const help = await execFileAsync(binary, ["--help"], {
        timeout: 3000,
        maxBuffer: 4 * 1024 * 1024,
      });
      clangIrSupported = help.stdout.includes("-fclangir");
    } catch {
      clangIrSupported = false;
    }
  } catch {
    available = false;
  }

  const driverPath = process.env.IRLENS_DRIVER_PATH || null;
  let driverAvailable = false;
  if (driverPath) {
    try {
      await execFileAsync(driverPath, ["--help"], { timeout: 2000 });
      driverAvailable = true;
    } catch {
      driverAvailable = false;
    }
  }

  return {
    available,
    binary,
    version,
    clangIrSupported,
    driverAvailable,
    driverPath: driverAvailable ? driverPath : null,
  };
}

function buildBaseFlags(req: CompileRequest): string[] {
  const flags: string[] = [];
  if (req.language === "cpp") {
    flags.push("-std=c++20");
  } else {
    flags.push("-std=c17");
  }
  flags.push("-target", TARGET_TRIPLES[req.target]);
  flags.push("-fno-exceptions", "-fno-rtti");
  if (req.includeDebugMap) {
    flags.push("-g");
  }
  flags.push("-Wall", "-Wextra");
  return flags;
}

export async function compileWithClang(
  req: CompileRequest,
  cacheKey: string,
  caps: CompilerCapabilities
): Promise<CompileResponse> {
  const started = performance.now();
  const binary = getCompilerBinary(req.language);
  const ext = req.language === "cpp" ? "cpp" : "c";
  const workDir = await mkdtemp(join(tmpdir(), "irlens-"));
  const srcFile = join(workDir, `input.${ext}`);

  try {
    await writeFile(srcFile, req.source, "utf8");
    const baseFlags = buildBaseFlags(req);

    // Emit unoptimized (-O0) IR as baseline for accurate before/after diffs.
    const o0Args = [...baseFlags, "-O0", "-S", "-emit-llvm", srcFile, "-o", "-"];
    const irArgs = [...baseFlags, req.optLevel, "-S", "-emit-llvm", srcFile, "-o", "-"];
    const asmArgs = [
      ...baseFlags,
      req.optLevel,
      "-S",
      ...(req.target === "x86_64" ? ["-masm=intel"] : []),
      srcFile,
      "-o",
      "-",
    ];

    const execOpts = {
      timeout: COMPILE_TIMEOUT_MS,
      maxBuffer: MAX_OUTPUT_BYTES,
      windowsHide: true,
    };

    const [irRes, asmRes, o0Res] = await Promise.all([
      execFileAsync(binary, irArgs, execOpts),
      execFileAsync(binary, asmArgs, execOpts),
      req.optLevel === "-O0"
        ? Promise.resolve(null)
        : execFileAsync(binary, o0Args, execOpts),
    ]);

    const llvmIrRaw = irRes.stdout;
    const llvmIrBefore = o0Res ? o0Res.stdout : llvmIrRaw;
    const assembly = asmRes.stdout;
    const diagnostics = parseDiagnostics(irRes.stderr);

    const beforeCounts = analyzeLLVMIR(llvmIrBefore);
    let finalIr = llvmIrRaw;
    let passTimeMs = 0;
    let transformations = {
      foldedConstants: 0,
      simplifiedBranches: 0,
      removedDeadInsts: 0,
    };

    if (req.customPasses.includes("simple-opt")) {
      const p0 = performance.now();
      if (caps.driverAvailable && caps.driverPath) {
        const irTmp = join(workDir, "pass-in.ll");
        await writeFile(irTmp, llvmIrRaw, "utf8");
        const { stdout } = await execFileAsync(
          caps.driverPath,
          ["--simple-opt", "--json", irTmp],
          execOpts
        );
        const parsed = JSON.parse(stdout) as {
          llvmIr: string;
          passTimeMs: number;
          transformations: typeof transformations;
        };
        finalIr = parsed.llvmIr;
        passTimeMs = parsed.passTimeMs;
        transformations = parsed.transformations;
      } else {
        const opt = runSimpleOptFallback(llvmIrRaw);
        finalIr = opt.llvmIr;
        transformations = {
          foldedConstants: opt.foldedConstants,
          simplifiedBranches: opt.simplifiedBranches,
          removedDeadInsts: opt.removedDeadInsts,
        };
        passTimeMs = Number((performance.now() - p0).toFixed(3));
      }
    }

    const afterCounts = analyzeLLVMIR(finalIr);
    const lineMap = req.includeDebugMap ? buildLineMap(finalIr, assembly) : {};
    const cfg = extractCFG(finalIr);

    let clangIr = "";
    let clangIrMode: CompileResponse["outputs"]["clangIrMode"] = "unavailable";
    if (caps.clangIrSupported) {
      try {
        const cirRes = await execFileAsync(
          binary,
          [...baseFlags, req.optLevel, "-fclangir", "-emit-cir", "-S", srcFile, "-o", "-"],
          execOpts
        );
        clangIr = cirRes.stdout;
        clangIrMode = "native";
      } catch {
        clangIrMode = "unavailable";
      }
    }

    return {
      cacheHit: false,
      cacheKey,
      durationMs: Number((performance.now() - started).toFixed(2)),
      compilerVersion: caps.version,
      targetTriple: TARGET_TRIPLES[req.target],
      diagnostics,
      outputs: {
        llvmIr: finalIr,
        llvmIrBefore,
        assembly,
        clangIr,
        clangIrMode,
      },
      lineMap,
      passStats: {
        instructionsBefore: beforeCounts.total,
        instructionsAfter: afterCounts.total,
        byCategory: afterCounts,
        byCategoryBefore: beforeCounts,
        passTimeMs,
        transformations,
      },
      cfg,
    };
  } catch (err: unknown) {
    const execErr = err as { stderr?: string; killed?: boolean; message?: string };
    if (execErr.killed) {
      throw new Error(`Compilation timed out after ${COMPILE_TIMEOUT_MS}ms.`);
    }
    const diagnostics = parseDiagnostics(execErr.stderr ?? "");
    const compileFailure = new Error(
      diagnostics[0]?.message ?? execErr.message ?? "Compilation failed."
    ) as Error & { diagnostics?: DiagnosticItem[]; isCompileError?: boolean };
    compileFailure.diagnostics = diagnostics;
    compileFailure.isCompileError = true;
    throw compileFailure;
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}
