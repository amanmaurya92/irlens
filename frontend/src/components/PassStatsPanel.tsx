import { ArrowDownRight, ArrowUpRight, Clock, Zap, Database, Layers } from "lucide-react";
import type { CompileResponse } from "../types";

interface PassStatsPanelProps {
  result: CompileResponse | null;
  error: string | null;
}

export function PassStatsPanel({ result, error }: PassStatsPanelProps) {
  if (error) {
    return (
      <div className="border-t border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-700 dark:text-rose-200">
        {error}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="border-t border-[#d4d4cd] bg-white px-4 py-2 text-xs text-neutral-500 dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-400">
        Ready. Press Compile (<kbd className="border border-[#d4d4cd] bg-[#f6f6f3] px-1 font-mono text-[10px] dark:border-[#262e3d] dark:bg-[#151922]">Ctrl+Enter</kbd>) to inspect LLVM IR &amp; pass telemetry.
      </div>
    );
  }

  const { passStats, cacheHit, durationMs, cacheKey, targetTriple } = result;
  const before = passStats.instructionsBefore;
  const after = passStats.instructionsAfter;
  const deltaPct = before > 0 ? Math.round(((before - after) / before) * 100) : 0;

  const categories = [
    { label: "Mem", val: passStats.byCategory.memory, color: "text-[#b45309] dark:text-amber-300", bar: "bg-amber-500" },
    { label: "Br", val: passStats.byCategory.branch, color: "text-[#6d28d9] dark:text-violet-300", bar: "bg-violet-500" },
    { label: "Arith", val: passStats.byCategory.arithmetic, color: "text-[#0e7490] dark:text-cyan-300", bar: "bg-cyan-600" },
    { label: "Call", val: passStats.byCategory.call, color: "text-[#047857] dark:text-emerald-300", bar: "bg-emerald-600" },
    { label: "Phi", val: passStats.byCategory.phi, color: "text-pink-700 dark:text-pink-300", bar: "bg-pink-500" },
  ];
  const catSum = Math.max(1, categories.reduce((s, c) => s + c.val, 0));

  const tx = passStats.transformations;
  const totalTx = tx.foldedConstants + tx.simplifiedBranches + tx.removedDeadInsts;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4d4cd] bg-white px-4 py-2 text-xs dark:border-[#262e3d] dark:bg-[#0f1218]">
      {/* Latency & Cache */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px] font-medium ${
            cacheHit
              ? "border-[#047857]/40 bg-[#047857]/10 text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
              : "border-[#b45309]/40 bg-[#b45309]/10 text-[#b45309] dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
          }`}
        >
          {cacheHit ? <Zap className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
          {cacheHit ? "CACHE HIT" : "COLD"} · {durationMs} ms
        </span>

        <span
          title={`SHA-256 key: ${cacheKey}`}
          className="hidden items-center gap-1 font-mono text-[11px] text-neutral-500 dark:text-slate-400 sm:inline-flex"
        >
          <Database className="h-3 w-3" />
          {cacheKey.slice(0, 10)}…
        </span>

        <span className="hidden font-mono text-[11px] text-neutral-400 dark:text-slate-500 xl:inline">
          {targetTriple}
        </span>
      </div>

      {/* Instruction Counts + Proportion Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 font-mono">
          <Layers className="h-3.5 w-3.5 text-neutral-500 dark:text-slate-400" />
          <span className="text-neutral-500 dark:text-slate-400">{before}</span>
          <span className="text-neutral-400">→</span>
          <span className="font-semibold text-[#111318] dark:text-white">{after} insts</span>
          {deltaPct > 0 && (
            <span className="inline-flex items-center border border-[#047857]/30 bg-[#047857]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#047857] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <ArrowDownRight className="mr-0.5 h-3 w-3" />-{deltaPct}%
            </span>
          )}
          {deltaPct < 0 && (
            <span
              title="Static IR grew due to loop unrolling / SIMD vectorization"
              className="inline-flex items-center border border-[#b45309]/30 bg-[#b45309]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#b45309] dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300"
            >
              <ArrowUpRight className="mr-0.5 h-3 w-3" />+{Math.abs(deltaPct)}%
            </span>
          )}
        </div>

        {/* Stacked Category Proportion Bar */}
        <div className="hidden h-2 w-24 overflow-hidden bg-[#ecece7] dark:bg-white/[0.08] md:flex">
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
            <span key={c.label} className="text-neutral-500 dark:text-slate-500">
              {c.label}:<span className={`ml-0.5 font-semibold ${c.color}`}>{c.val}</span>
            </span>
          ))}
        </div>

        {totalTx > 0 && (
          <span className="border border-[#0e7490]/30 bg-[#0e7490]/10 px-2 py-0.5 font-mono text-[10px] text-[#0e7490] dark:border-cyan-500/25 dark:bg-cyan-500/10 dark:text-cyan-300">
            SimpleOpt: {tx.foldedConstants} fold · {tx.simplifiedBranches} br · {tx.removedDeadInsts} dce
          </span>
        )}
      </div>
    </div>
  );
}
