import { useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Zap, Workflow, SlidersHorizontal, BarChart3 } from "lucide-react";
import { SpotlightCard } from "./SpotlightCard";

const BENCHMARK_BARS = [
  { name: "Branchless Clamp", before: 31, after: 4, note: "-87.1%" },
  { name: "Const Fold & DCE", before: 10, after: 2, note: "-80.0%" },
  { name: "Add & LEA", before: 14, after: 5, note: "-64.3%" },
  { name: "Bit Popcount", before: 22, after: 13, note: "-40.9%" },
];

const MINI_MAP = [
  {
    src: "int scale = (3 + 5) * 2;",
    ir: "%mul = shl nsw i32 %x, 4",
    asm: "shl eax, 4",
  },
  {
    src: "if (scale > 10)",
    ir: "; pruned by branch fold",
    asm: "; 0 branch instructions",
  },
  {
    src: "return x * scale;",
    ir: "ret i32 %mul",
    asm: "ret",
  },
];

export function BentoFeatures() {
  const [hoveredMap, setHoveredMap] = useState<number>(0);

  return (
    <section id="benchmarks" className="mx-auto max-w-6xl px-6 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="mb-12 text-center"
      >
        <span className="inline-flex items-center gap-1.5 border border-[#d4d4cd] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-300">
          Built for Systems Engineers
        </span>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#111318] dark:text-white sm:text-4xl">
          Every detail engineered for clarity.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-neutral-600 dark:text-slate-400 sm:text-base">
          Real LLVM pass plugins, real debug metadata mapping, and real measured latency benchmarks — zero fake demos.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        {/* Card 1: Bidirectional Line Mapping */}
        <SpotlightCard className="p-6 md:col-span-4" delay={0}>
          <div className="flex items-center gap-2 text-[#0e7490] dark:text-cyan-300">
            <Crosshair className="h-4 w-4" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">
              Bidirectional !dbg / .loc Mapping
            </span>
          </div>
          <h3 className="mt-2 text-xl font-bold text-[#111318] dark:text-white">
            Hover any line. Trace every layer.
          </h3>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-slate-400">
            Parses LLVM <code className="font-mono text-[#111318] dark:text-slate-200">!DILocation</code> and assembly{" "}
            <code className="font-mono text-[#111318] dark:text-slate-200">.loc</code> tables to link C++ lines to generated IR and machine instructions.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {["Source", "LLVM IR", "Assembly"].map((label, colIdx) => (
              <div
                key={label}
                className="border border-[#d4d4cd] bg-[#fafaf8] p-2.5 font-mono text-[11px] dark:border-[#262e3d] dark:bg-[#090b0f]"
              >
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-500">
                  {label}
                </div>
                {MINI_MAP.map((row, rowIdx) => {
                  const active = hoveredMap === rowIdx;
                  const text = colIdx === 0 ? row.src : colIdx === 1 ? row.ir : row.asm;
                  const activeStyle =
                    colIdx === 0
                      ? "bg-[#0e7490]/12 text-[#0e7490] border-l-2 border-[#0e7490] dark:bg-cyan-500/15 dark:text-cyan-200 dark:border-cyan-400"
                      : colIdx === 1
                        ? "bg-[#047857]/12 text-[#047857] border-l-2 border-[#047857] dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400"
                        : "bg-[#6d28d9]/12 text-[#6d28d9] border-l-2 border-[#6d28d9] dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400";
                  return (
                    <div
                      key={rowIdx}
                      onMouseEnter={() => setHoveredMap(rowIdx)}
                      data-cursor="interactive"
                      className={`cursor-pointer truncate px-2 py-1 transition ${
                        active
                          ? activeStyle
                          : "border-l-2 border-transparent text-neutral-500 hover:text-[#111318] dark:text-slate-500 dark:hover:text-slate-200"
                      }`}
                    >
                      {text}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </SpotlightCard>

        {/* Card 2: SHA-256 LRU Cache */}
        <SpotlightCard className="p-6 md:col-span-2" delay={0.05}>
          <div className="flex items-center gap-2 text-[#047857] dark:text-emerald-300">
            <Zap className="h-4 w-4" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">
              SHA-256 Cache
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-bold tracking-tight text-[#111318] dark:text-white">0.24</span>
            <span className="font-mono text-sm text-[#047857] dark:text-emerald-300">ms p50</span>
          </div>
          <p className="mt-1 text-xs text-neutral-600 dark:text-slate-400">
            vs. 317.21 ms cold compile — <span className="font-semibold text-[#047857] dark:text-emerald-300">1,321× faster</span> repeat compiles.
          </p>

          <div className="mt-6 space-y-3 font-mono text-[11px]">
            <div>
              <div className="mb-1 flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Cold compile</span>
                <span>317.2 ms</span>
              </div>
              <div className="h-2 overflow-hidden bg-[#ecece7] dark:bg-white/[0.08]">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: "100%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.75, ease: "easeOut" }}
                  className="h-full bg-[#111318] dark:bg-amber-400"
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[#047857] dark:text-emerald-300">
                <span>LRU cache hit</span>
                <span>0.24 ms</span>
              </div>
              <div className="h-2 overflow-hidden bg-[#ecece7] dark:bg-white/[0.08]">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: "4%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="h-full bg-[#047857] dark:bg-emerald-400"
                />
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* Card 3: Custom LLVM Pass */}
        <SpotlightCard className="p-6 md:col-span-2" delay={0.1}>
          <div className="flex items-center gap-2 text-[#b45309] dark:text-amber-300">
            <SlidersHorizontal className="h-4 w-4" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">
              Custom LLVM Pass
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-[#111318] dark:text-white">SimpleOptPass</h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-slate-400">
            New Pass Manager plugin written in C++20 performing real IR rewrites:
          </p>
          <div className="mt-4 flex flex-wrap gap-2 font-mono text-[11px]">
            {["constant-folding", "branch-simplify", "trivial-dce", "inst-stats"].map((tag) => (
              <span
                key={tag}
                className="border border-[#d4d4cd] bg-[#f6f6f3] px-2.5 py-1 text-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-200"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="mt-4 font-mono text-[11px] text-neutral-500 dark:text-slate-500">
            282.3 req/s warm-cache throughput · 0 rejections
          </div>
        </SpotlightCard>

        {/* Card 4: Mini CFG Visualizer */}
        <SpotlightCard className="p-6 md:col-span-2" delay={0.15}>
          <div className="flex items-center gap-2 text-[#6d28d9] dark:text-violet-300">
            <Workflow className="h-4 w-4" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">
              CFG Visualizer
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-[#111318] dark:text-white">Basic-block DAGs</h3>
          <svg viewBox="0 0 220 116" className="mt-3 w-full">
            <path d="M110 26 L55 56" stroke="#0e7490" strokeWidth="1.5" />
            <path d="M110 26 L165 56" stroke="#0e7490" strokeWidth="1.5" />
            <path d="M55 82 L110 98" stroke="#047857" strokeWidth="1.5" />
            <path d="M165 82 L110 98" stroke="#6d28d9" strokeWidth="1.5" />
            <rect x="75" y="4" width="70" height="22" fill="#f6f6f3" stroke="#0e7490" strokeWidth="1.4" className="dark:fill-[#151922]" />
            <text x="110" y="19" textAnchor="middle" className="fill-[#0e7490] font-mono text-[10px] dark:fill-cyan-300">
              %entry
            </text>
            <rect x="18" y="56" width="74" height="24" fill="#f6f6f3" stroke="#047857" strokeWidth="1.4" className="dark:fill-[#151922]" />
            <text x="55" y="72" textAnchor="middle" className="fill-[#047857] font-mono text-[10px] dark:fill-emerald-300">
              %if.then
            </text>
            <rect x="128" y="56" width="74" height="24" fill="#f6f6f3" stroke="#6d28d9" strokeWidth="1.4" className="dark:fill-[#151922]" />
            <text x="165" y="72" textAnchor="middle" className="fill-[#6d28d9] font-mono text-[10px] dark:fill-violet-300">
              %if.else
            </text>
            <rect x="75" y="92" width="70" height="20" fill="#f6f6f3" stroke="#111318" strokeWidth="1.4" className="dark:fill-[#151922] dark:stroke-slate-500" />
            <text x="110" y="106" textAnchor="middle" className="fill-[#111318] font-mono text-[10px] dark:fill-slate-300">
              %return
            </text>
          </svg>
        </SpotlightCard>

        {/* Card 5: Measured Instruction Impact */}
        <SpotlightCard className="p-6 md:col-span-2" delay={0.2}>
          <div className="flex items-center gap-2 text-[#047857] dark:text-emerald-300">
            <BarChart3 className="h-4 w-4" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">
              Clang 19 Benchmarks
            </span>
          </div>
          <div className="mt-3 space-y-2.5">
            {BENCHMARK_BARS.map((b) => {
              const widthPct = Math.max(10, Math.round((b.after / b.before) * 100));
              return (
                <div key={b.name} className="font-mono text-[11px]">
                  <div className="mb-1 flex justify-between">
                    <span className="truncate text-[#111318] dark:text-slate-300">{b.name}</span>
                    <span className="font-semibold text-[#047857] dark:text-emerald-300">{b.note}</span>
                  </div>
                  <div className="flex h-1.5 overflow-hidden bg-[#ecece7] dark:bg-white/[0.08]">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${widthPct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7 }}
                      className="h-full bg-[#0e7490] dark:bg-cyan-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[10px] text-neutral-500 dark:text-slate-500">
            *Loop benchmarks expand IR slightly for SIMD auto-vectorization + epilogues.
          </p>
        </SpotlightCard>
      </div>
    </section>
  );
}
