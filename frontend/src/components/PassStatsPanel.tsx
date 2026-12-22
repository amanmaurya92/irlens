import { ArrowDownRight, ArrowUpRight, Clock, Zap, Database, Layers } from "lucide-react";
import type { CompileResponse } from "../types";

interface PassStatsPanelProps {
  result: CompileResponse | null;
  error: string | null;
}

export function PassStatsPanel({ result, error }: PassStatsPanelProps) {
  if (error) {
    return (
      <div className="border-t border-rose-500/30 bg-rose-950/40 px-4 py-2 text-xs text-rose-200">
        {error}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="border-t border-white/[0.08] bg-surface-900 px-4 py-2 text-xs text-slate-400">
        Ready. Press Compile (<kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Ctrl+Enter</kbd>) to inspect LLVM IR &amp; pass telemetry.
      </div>
    );
  }

  const { passStats, cacheHit, durationMs, cacheKey, targetTriple } = result;
  const before = passStats.instructionsBefore;
  const after = passStats.instructionsAfter;
  const deltaPct = before > 0 ? Math.round(((before - after) / before) * 100) : 0;

  const categories = [
    { label: "Mem", val: passStats.byCategory.memory, color: "text-amber-300", bar: "bg-amber-400" },
    { label: "Br", val: passStats.byCategory.branch, color: "text-violet-300", bar: "bg-violet-400" },
    { label: "Arith", val: passStats.byCategory.arithmetic, color: "text-cyan-300", bar: "bg-cyan-400" },
    { label: "Call", val: passStats.byCategory.call, color: "text-emerald-300", bar: "bg-emerald-400" },
    { label: "Phi", val: passStats.byCategory.phi, color: "text-pink-300", bar: "bg-pink-400" },
  ];
  const catSum = Math.max(1, categories.reduce((s, c) => s + c.val, 0));

  const tx = passStats.transformations;
  const totalTx = tx.foldedConstants + tx.simplifiedBranches + tx.removedDeadInsts;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-surface-900/95 px-4 py-2 text-xs backdrop-blur-xl">
      {/* Latency & Cache */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-medium ${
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

        <span className="hidden font-mono text-[11px] text-slate-500 xl:inline">
          {targetTriple}
        </span>
      </div>

      {/* Instruction Counts + Proportion Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 font-mono">
          <Layers className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-400">{before}</span>
          <span className="text-slate-600">→</span>
          <span className="font-semibold text-white">{after} insts</span>
          {deltaPct > 0 && (
            <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              <ArrowDownRight className="mr-0.5 h-3 w-3" />-{deltaPct}%
            </span>
          )}
          {deltaPct < 0 && (
            <span
              title="Static IR grew due to loop unrolling / SIMD vectorization"
              className="inline-flex items-center rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
            >
              <ArrowUpRight className="mr-0.5 h-3 w-3" />+{Math.abs(deltaPct)}%
            </span>
          )}
        </div>

        {/* Stacked Category Proportion Bar */}
        <div className="hidden h-2 w-24 overflow-hidden rounded-full bg-white/[0.06] md:flex">
          {categories.map((c) =>
            c.val > 0 ? (
              <div
                key={c.label}
                title={`${c.label}: ${c.val}`}
                className={`${c.bar} h-full transition-all duration-300`}
                style={{ width: `${(c.val / catSum) * 100}%` }}
              />
            ) : null
          )}
        </div>

        <div className="hidden items-center gap-2 font-mono text-[11px] lg:flex">
          {categories.map((c) => (
            <span key={c.label} className="text-slate-500">
              {c.label}:<span className={`ml-0.5 font-semibold ${c.color}`}>{c.val}</span>
            </span>
          ))}
        </div>

        {totalTx > 0 && (
          <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300 ring-1 ring-cyan-500/25">
            SimpleOpt: {tx.foldedConstants} fold · {tx.simplifiedBranches} br · {tx.removedDeadInsts} dce
          </span>
        )}
      </div>
    </div>
  );
}
