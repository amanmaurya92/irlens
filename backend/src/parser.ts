import type {
  CFGBlock,
  CFGFunction,
  DiagnosticItem,
  InstCategoryCounts,
  LineMapEntry,
} from "./types.js";

const MEMORY_OPS = new Set([
  "load",
  "store",
  "alloca",
  "getelementptr",
  "atomicrmw",
  "cmpxchg",
  "fence",
]);

const BRANCH_OPS = new Set([
  "br",
  "ret",
  "switch",
  "indirectbr",
  "invoke",
  "resume",
  "unreachable",
  "callbr",
]);

const ARITH_OPS = new Set([
  "add",
  "fadd",
  "sub",
  "fsub",
  "mul",
  "fmul",
  "udiv",
  "sdiv",
  "fdiv",
  "urem",
  "srem",
  "frem",
  "shl",
  "lshr",
  "ashr",
  "and",
  "or",
  "xor",
  "fneg",
  "icmp",
  "fcmp",
  "select",
  "trunc",
  "zext",
  "sext",
  "fptrunc",
  "fpext",
  "fptoui",
  "fptosi",
  "uitofp",
  "sitofp",
  "ptrtoint",
  "inttoptr",
  "bitcast",
]);

function extractOpcode(trimmedLine: string): string | null {
  if (
    !trimmedLine ||
    trimmedLine.startsWith(";") ||
    trimmedLine.startsWith("!") ||
    trimmedLine.startsWith("#") ||
    trimmedLine.startsWith("target ") ||
    trimmedLine.startsWith("source_filename") ||
    trimmedLine.startsWith("attributes ") ||
    trimmedLine.startsWith("declare ") ||
    trimmedLine.startsWith("define ") ||
    trimmedLine.startsWith("}") ||
    trimmedLine.startsWith("{") ||
    trimmedLine.endsWith(":")
  ) {
    return null;
  }

  // Strip optional SSA assignment: "%res = ..."
  const withoutAssign = trimmedLine.includes(" = ")
    ? trimmedLine.slice(trimmedLine.indexOf(" = ") + 3).trim()
    : trimmedLine;

  const firstToken = withoutAssign.split(/\s+/)[0];
  if (!firstToken) return null;
  if (firstToken === "tail" || firstToken === "musttail" || firstToken === "notail") {
    const rest = withoutAssign.slice(firstToken.length).trim();
    return rest.split(/\s+/)[0] ?? null;
  }
  return firstToken;
}

export function analyzeLLVMIR(llvmIr: string): InstCategoryCounts {
  const counts: InstCategoryCounts = {
    total: 0,
    memory: 0,
    branch: 0,
    arithmetic: 0,
    call: 0,
    phi: 0,
    other: 0,
  };

  let inFunction = false;
  for (const rawLine of llvmIr.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith("define ")) {
      inFunction = true;
      continue;
    }
    if (inFunction && trimmed === "}") {
      inFunction = false;
      continue;
    }
    if (!inFunction) continue;

    const op = extractOpcode(trimmed);
    if (!op) continue;

    counts.total += 1;
    if (MEMORY_OPS.has(op)) {
      counts.memory += 1;
    } else if (BRANCH_OPS.has(op)) {
      counts.branch += 1;
    } else if (ARITH_OPS.has(op)) {
      counts.arithmetic += 1;
    } else if (op === "call") {
      counts.call += 1;
    } else if (op === "phi") {
      counts.phi += 1;
    } else {
      counts.other += 1;
    }
  }
  return counts;
}

/**
 * Pure-TS mirror of engine/passes/SimpleOptPass.cpp used when the compiled
 * C++ `irlens-driver` binary is not installed on the host. Performs:
 *  1. Simple integer constant folding on add/sub/mul/xor/and/or/shl/lshr
 *  2. Trivial constant branch folding (`br i1 true/false`)
 *  3. Dead assignment elimination for unused SSA values
 */
export function runSimpleOptFallback(llvmIr: string): {
  llvmIr: string;
  foldedConstants: number;
  simplifiedBranches: number;
  removedDeadInsts: number;
} {
  let foldedConstants = 0;
  let simplifiedBranches = 0;
  let removedDeadInsts = 0;

  const lines = llvmIr.split(/\r?\n/);
  const constMap = new Map<string, bigint>();
  const outLines: string[] = [];

  const binOpRe =
    /^(\s*)(%[\w.]+)\s*=\s*(add|sub|mul|and|or|xor|shl|lshr)(?:\s+(?:nsw|nuw|exact))*\s+i(\d+)\s+(-?\d+|%[\w.]+),\s*(-?\d+|%[\w.]+)(.*)$/;
  const branchConstRe =
    /^(\s*)br\s+i1\s+(true|false),\s*label\s+(%[\w.]+),\s*label\s+(%[\w.]+)(.*)$/;

  const resolve = (tok: string): bigint | null => {
    if (/^-?\d+$/.test(tok)) return BigInt(tok);
    return constMap.get(tok) ?? null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("define ")) {
      constMap.clear();
      outLines.push(line);
      continue;
    }

    const binMatch = line.match(binOpRe);
    if (binMatch) {
      const [, indent, dest, op, bitsStr, lhsTok, rhsTok, suffix] = binMatch;
      const lhs = resolve(lhsTok);
      const rhs = resolve(rhsTok);
      const bits = Number(bitsStr);
      if (lhs !== null && rhs !== null && bits > 0 && bits <= 64) {
        const mask = (1n << BigInt(bits)) - 1n;
        let val = 0n;
        switch (op) {
          case "add":
            val = (lhs + rhs) & mask;
            break;
          case "sub":
            val = (lhs - rhs) & mask;
            break;
          case "mul":
            val = (lhs * rhs) & mask;
            break;
          case "and":
            val = lhs & rhs;
            break;
          case "or":
            val = lhs | rhs;
            break;
          case "xor":
            val = lhs ^ rhs;
            break;
          case "shl":
            val = (lhs << (rhs & BigInt(bits - 1))) & mask;
            break;
          case "lshr":
            val = (lhs & mask) >> (rhs & BigInt(bits - 1));
            break;
        }
        constMap.set(dest, val);
        foldedConstants += 1;
        outLines.push(`${indent}; [SimpleOpt] folded ${dest} = ${val.toString()}${suffix}`);
        continue;
      }
    }

    const brMatch = line.match(branchConstRe);
    if (brMatch) {
      const [, indent, cond, taken, notTaken, suffix] = brMatch;
      const target = cond === "true" ? taken : notTaken;
      simplifiedBranches += 1;
      outLines.push(`${indent}br label ${target}${suffix} ; [SimpleOpt] simplified`);
      continue;
    }

    outLines.push(line);
  }

  // Substitute folded integer constants into remaining instructions in the same pass.
  let substituted = outLines;
  if (constMap.size > 0) {
    substituted = outLines.map((line) => {
      if (line.trim().startsWith(";")) return line;
      let next = line;
      for (const [ssa, val] of constMap.entries()) {
        const escaped = ssa.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`(?<!\\w)${escaped}(?![\\w.])`, "g");
        next = next.replace(re, val.toString());
      }
      return next;
    });
  }

  // Light DCE: remove pure SSA arithmetic assignments whose result never appears elsewhere.
  const fullText = substituted.join("\n");
  const finalLines: string[] = [];
  const defRe = /^\s*(%[\w.]+)\s*=\s*(add|sub|mul|and|or|xor|shl|lshr|icmp)\b/;

  for (const line of substituted) {
    const m = line.match(defRe);
    if (m) {
      const ssa = m[1];
      const escaped = ssa.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const occ = fullText.match(new RegExp(`${escaped}(?![\\w.])`, "g")) ?? [];
      if (occ.length <= 1) {
        removedDeadInsts += 1;
        continue;
      }
    }
    finalLines.push(line);
  }

  return {
    llvmIr: finalLines.join("\n"),
    foldedConstants,
    simplifiedBranches,
    removedDeadInsts,
  };
}

/**
 * Parses `!dbg !N` references in LLVM IR alongside `!N = !DILocation(line: L, ...)`
 * and `.loc <file> <line>` directives in assembly to produce bidirectional line mappings.
 */
export function buildLineMap(
  llvmIr: string,
  assembly: string
): Record<string, LineMapEntry> {
  const map: Record<string, LineMapEntry> = {};

  const ensure = (srcLine: number): LineMapEntry => {
    const key = String(srcLine);
    if (!map[key]) {
      map[key] = { irLines: [], asmLines: [] };
    }
    return map[key];
  };

  // Step 1: Collect !DILocation metadata ID -> source line number.
  const dbgToLine = new Map<string, number>();
  const diLocRe = /^!(\d+)\s*=\s*!DILocation\([^)]*line:\s*(\d+)/;
  for (const line of llvmIr.split(/\r?\n/)) {
    const m = line.trim().match(diLocRe);
    if (m) {
      const srcLine = Number(m[2]);
      if (srcLine > 0) {
        dbgToLine.set(m[1], srcLine);
      }
    }
  }

  // Step 2: Map LLVM IR 1-indexed lines with `!dbg !ID`.
  const irLines = llvmIr.split(/\r?\n/);
  const dbgRefRe = /!dbg\s+!(\d+)/;
  for (let i = 0; i < irLines.length; i += 1) {
    const line = irLines[i];
    if (line.trim().startsWith("!")) continue;
    const m = line.match(dbgRefRe);
    if (!m) continue;
    const srcLine = dbgToLine.get(m[1]);
    if (srcLine) {
      ensure(srcLine).irLines.push(i + 1);
    }
  }

  // Step 3: Map Assembly lines following `.loc <fileId> <line> [col]`.
  const asmLines = assembly.split(/\r?\n/);
  const locRe = /^\s*\.loc\s+\d+\s+(\d+)/;
  let currentSrcLine: number | null = null;
  for (let i = 0; i < asmLines.length; i += 1) {
    const trimmed = asmLines[i].trim();
    const locMatch = trimmed.match(locRe);
    if (locMatch) {
      const parsed = Number(locMatch[1]);
      currentSrcLine = parsed > 0 ? parsed : null;
      continue;
    }
    if (
      !trimmed ||
      trimmed.startsWith(".") ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("//") ||
      trimmed.startsWith(";") ||
      trimmed.endsWith(":")
    ) {
      continue;
    }
    if (currentSrcLine !== null) {
      ensure(currentSrcLine).asmLines.push(i + 1);
    }
  }

  return map;
}

export function extractCFG(llvmIr: string): CFGFunction[] {
  const functions: CFGFunction[] = [];
  const lines = llvmIr.split(/\r?\n/);

  let currentFn: CFGFunction | null = null;
  let currentBlock: CFGBlock | null = null;

  const fnRe = /^define\s+.*@("?[^"(\s]+"?)\s*\(/;
  const labelRe = /^([A-Za-z0-9_.-]+):(?:\s*;.*)?$/;
  const labelRefRe = /label\s+%([A-Za-z0-9_.-]+)/g;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!currentFn) {
      const fm = trimmed.match(fnRe);
      if (fm) {
        currentFn = { name: fm[1].replace(/^"|"$/g, ""), blocks: [] };
        currentBlock = null;
      }
      continue;
    }

    if (trimmed === "}") {
      if (currentBlock) {
        currentFn.blocks.push(currentBlock);
      }
      functions.push(currentFn);
      currentFn = null;
      currentBlock = null;
      continue;
    }

    const lm = trimmed.match(labelRe);
    if (lm) {
      if (currentBlock) {
        currentFn.blocks.push(currentBlock);
      }
      currentBlock = {
        id: lm[1],
        label: lm[1],
        instructions: [],
        successors: [],
      };
      continue;
    }

    if (!trimmed || trimmed.startsWith(";") || trimmed.startsWith("#dbg_")) {
      continue;
    }

    if (!currentBlock) {
      currentBlock = {
        id: "entry",
        label: "entry",
        instructions: [],
        successors: [],
      };
    }

    // Strip metadata tail for concise CFG cards
    const cleanInst = trimmed.replace(/,\s*!dbg\s+!\d+/g, "").replace(/,\s*!tbaa\s+!\d+/g, "");
    currentBlock.instructions.push(cleanInst);

    if (/^(br|switch|invoke)\b/.test(cleanInst)) {
      let match: RegExpExecArray | null;
      labelRefRe.lastIndex = 0;
      while ((match = labelRefRe.exec(cleanInst)) !== null) {
        const succ = match[1];
        if (!currentBlock.successors.includes(succ)) {
          currentBlock.successors.push(succ);
        }
      }
    }
  }

  return functions;
}

export function parseDiagnostics(stderr: string): DiagnosticItem[] {
  const items: DiagnosticItem[] = [];
  const re = /^(?:.+?):(\d+):(\d+):\s+(error|warning|note):\s+(.*)$/;
  for (const line of stderr.split(/\r?\n/)) {
    const m = line.match(re);
    if (m) {
      items.push({
        line: Number(m[1]),
        column: Number(m[2]),
        severity: m[3] as DiagnosticItem["severity"],
        message: m[4].trim(),
      });
    }
  }
  return items;
}
