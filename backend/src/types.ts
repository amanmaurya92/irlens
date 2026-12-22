export type Language = "c" | "cpp";
export type OptLevel = "-O0" | "-O1" | "-O2" | "-O3";
export type TargetArch = "x86_64" | "aarch64";
export type CustomPass = "inst-stats" | "simple-opt";

export interface CompileRequest {
  source: string;
  language: Language;
  optLevel: OptLevel;
  target: TargetArch;
  customPasses: CustomPass[];
  includeDebugMap: boolean;
}

export interface DiagnosticItem {
  severity: "error" | "warning" | "note";
  line: number;
  column: number;
  message: string;
}

export interface LineMapEntry {
  irLines: number[];
  asmLines: number[];
}

export interface InstCategoryCounts {
  total: number;
  memory: number;
  branch: number;
  arithmetic: number;
  call: number;
  phi: number;
  other: number;
}

export interface PassStats {
  instructionsBefore: number;
  instructionsAfter: number;
  byCategory: InstCategoryCounts;
  byCategoryBefore: InstCategoryCounts;
  passTimeMs: number;
  transformations: {
    foldedConstants: number;
    simplifiedBranches: number;
    removedDeadInsts: number;
  };
}

export interface CFGBlock {
  id: string;
  label: string;
  instructions: string[];
  successors: string[];
}

export interface CFGFunction {
  name: string;
  blocks: CFGBlock[];
}

export interface CompileResponse {
  cacheHit: boolean;
  cacheKey: string;
  durationMs: number;
  compilerVersion: string;
  targetTriple: string;
  diagnostics: DiagnosticItem[];
  outputs: {
    llvmIr: string;
    llvmIrBefore: string;
    assembly: string;
    clangIr: string;
    clangIrMode: "native" | "illustrative" | "unavailable";
  };
  lineMap: Record<string, LineMapEntry>;
  passStats: PassStats;
  cfg: CFGFunction[];
}

export interface HealthResponse {
  status: "ok";
  uptimeSec: number;
  compiler: {
    available: boolean;
    binary: string;
    version: string;
    clangIrSupported: boolean;
    driverAvailable: boolean;
  };
  workerPool: {
    concurrency: number;
    active: number;
    queued: number;
    maxQueue: number;
    completedJobs: number;
    rejectedJobs: number;
  };
  cache: {
    size: number;
    maxSize: number;
    hits: number;
    misses: number;
    hitRate: number;
  };
}
