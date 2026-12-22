import { ArrowDownRight, Clock, Zap, Database, Layers } from "lucide-react";
import type { CompileResponse } from "../types";

interface PassStatsPanelProps {
  result: CompileResponse | null;
  error: string | null;
}

export function PassStatsPanel({ result, error }: PassStatsPanelProps) {
  if (error) {
    return (
      <div className="border-t border-rose-500/30 bg-rose-950/30 px-4 py-2 text-xs text-rose-200">
        {error}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="border-t border-surface-700 bg-surface-900 px-4 py-2 text-xs text-slate-400">
        Ready. Press Compile or choose a microbenchmark to inspect LLVM IR &amp; pass telemetry.
      </div>
    );
  }

  const { passStats, cacheHit, durationMs, cacheKey, targetTriple } = result;
  const before = passStats.instructionsBefore;
  const after = passStats.instructionsAfter;
  const deltaPct = before > 0 ? Math.round(((before - after) / before) * 100) : 0;

  const categories = [
    { label: "Memory", val: passStats.byCategory.memory, color: "text-amber-300" },
    { label: "Branch", val: passStats.byCategory.branch, color: "text-violet-300" },
    { label: "Arith", val: passStats.byCategory.arithmetic, color: "text-cyan-300" },
    { label: "Call", val: passStats.byCategory.call, color: "text-emerald-300" },
    { label: "Phi", val: passStats.byCategory.phi, color: "text-pink-300" },
  ];

  const tx = passStats.transformations;
  const totalTx = tx.foldedConstants + tx.simplifiedBranches + tx.removedDeadInsts;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-700 bg-surface-900 px-4 py-2 text-xs">
      {/* Latency & Cache */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
            cacheHit
              ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
              : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
          }`}
        >
          {cacheHit ? <Zap className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
          {cacheHit ? "CACHE HIT" : "COLD"} · {durationMs} ms
        </span>

        <span
          title={`SHA-256 key: ${cacheKey}`}
          className="hidden items-center gap-1 font-mono text-[11px] text-slate-400 sm:inline-flex"
        >
          <Database className="h-3 w-3" />
          {cacheKey.slice(0, 10)}…
        </span>

        <span className="hidden font-mono text-[11px] text-slate-500 md:inline">
          {targetTriple}
        </span>
      </div>

      {/* Instruction Counts */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 font-mono">
          <Layers className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-400">{before}</span>
          <span className="text-slate-600">→</span>
          <span className="font-semibold text-slate-100">{after} insts</span>
          {deltaPct > 0 && (
            <span className="inline-flex items-center rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              <ArrowDownRight className="mr-0.5 h-3 w-3" />-{deltaPct}%
            </span>
          )}
        </div>

        <div className="hidden h-3 w-px bg-surface-700 lg:block" />

        <div className="hidden items-center gap-2.5 font-mono text-[11px] lg:flex">
          {categories.map((c) => (
            <span key={c.label} className="text-slate-400">
              {c.label}: <span className={`font-semibold ${c.color}`}>{c.val}</span>
            </span>
          ))}
        </div>

        {totalTx > 0 && (
          <span className="rounded bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300 ring-1 ring-cyan-500/25">
            SimpleOpt: {tx.foldedConstants} fold · {tx.simplifiedBranches} br · {tx.removedDeadInsts} dce
          </span>
        )}
      </div>
    </div>
  );
}
