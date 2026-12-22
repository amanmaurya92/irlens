import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Code2, Sparkles, Layers, Cpu, ChevronRight } from "lucide-react";

interface StageInfo {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  accent: string;
  ring: string;
  icon: typeof Code2;
  note: string;
  code: string;
}

const STAGES: StageInfo[] = [
  {
    id: "source",
    step: "01",
    title: "C / C++20 Source",
    subtitle: "High-level intent",
    accent: "text-cyan-300",
    ring: "border-cyan-400/40 bg-cyan-500/10",
    icon: Code2,
    note: "Structured loops, constexpr math, dead branches, and type information are preserved cleanly in the AST before lowering.",
    code: `int compute(int x) {
  const int scale = (3 + 5) * 2;
  int unused = scale * 99;
  if (scale > 10)
    return x * scale;
  return x - 1;
}`,
  },
  {
    id: "cir",
    step: "02",
    title: "ClangIR (CIR)",
    subtitle: "Structured MLIR dialect",
    accent: "text-fuchsia-300",
    ring: "border-fuchsia-400/40 bg-fuchsia-500/10",
    icon: Sparkles,
    note: "Unlike raw LLVM IR, ClangIR keeps scopes (`cir.scope`), structured control flow (`cir.if`), and C++ semantics intact for high-level diagnostics & optimizations.",
    code: `cir.func @_Z7computei(%arg0: !s32i) -> !s32i {
  %scale = cir.const #cir.int<16> : !s32i
  cir.scope {
    %cond = cir.cmp(gt, %scale, 10) : !cir.bool
    cir.if %cond {
      %res = cir.binop(mul, %arg0, %scale)
      cir.return %res : !s32i
    }
  }
}`,
  },
  {
    id: "ir",
    step: "03",
    title: "LLVM IR",
    subtitle: "SSA optimization layer",
    accent: "text-emerald-300",
    ring: "border-emerald-400/40 bg-emerald-500/10",
    icon: Layers,
    note: "LLVM's New Pass Manager + IRLens `SimpleOptPass` fold constants, prune unreachable blocks, eliminate dead stores, and turn `x * 16` into a shift.",
    code: `define dso_local i32 @_Z7computei(i32 %x) {
entry:
  %mul = shl nsw i32 %x, 4   ; folded from x * 16
  ret i32 %mul               ; dead branch pruned
}`,
  },
  {
    id: "asm",
    step: "04",
    title: "Machine Assembly",
    subtitle: "x86-64 & AArch64",
    accent: "text-violet-300",
    ring: "border-violet-400/40 bg-violet-500/10",
    icon: Cpu,
    note: "Target backends emit optimal native code with `.loc` debug directives mapped straight back to your original C++ line numbers.",
    code: `; x86-64 (Intel)          ; AArch64 (ARM64)
_Z7computei:              _Z7computei:
  mov eax, edi              lsl w0, w0, #4
  shl eax, 4                ret
  ret`,
  },
];

export function PipelineSection() {
  const [activeIdx, setActiveIdx] = useState(1); // Highlight ClangIR stage first!
  const current = STAGES[activeIdx];

  return (
    <section id="pipeline" className="relative mx-auto max-w-6xl px-6 py-24">
      <div className="mb-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/25 bg-fuchsia-500/10 px-3 py-1 font-mono text-[11px] font-medium text-fuchsia-300">
          <Sparkles className="h-3 w-3" /> The Compiler Pipeline
        </span>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Four representations. One live mental model.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 sm:text-base">
          Most playgrounds stop at assembly. IRLens exposes the full lowering journey — including an optional <span className="text-fuchsia-300">ClangIR (CIR)</span> stage inspired by upstream LLVM work.
        </p>
      </div>

      {/* Interactive Stage Stepper */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const active = idx === activeIdx;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`group relative flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-300 ${
                active
                  ? `${stage.ring} shadow-lg shadow-black/40`
                  : "border-white/[0.07] bg-surface-900/50 hover:border-white/20 hover:bg-surface-850/70"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className={`font-mono text-xs font-semibold ${active ? stage.accent : "text-slate-500"}`}>
                  {stage.step}
                </span>
                <Icon className={`h-4 w-4 ${active ? stage.accent : "text-slate-500 group-hover:text-slate-300"}`} />
              </div>
              <div className="mt-3 text-sm font-semibold text-white">{stage.title}</div>
              <div className="mt-0.5 text-xs text-slate-400">{stage.subtitle}</div>
              {idx < STAGES.length - 1 && (
                <ChevronRight className="absolute -right-2.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 rounded-full bg-surface-950 text-slate-600 lg:block" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Stage Detail Card */}
      <div className="glass-panel mt-6 overflow-hidden rounded-2xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 p-6 md:grid-cols-5 md:items-center md:p-8"
          >
            <div className="md:col-span-2">
              <div className={`font-mono text-xs font-semibold uppercase tracking-wider ${current.accent}`}>
                Stage {current.step} · {current.subtitle}
              </div>
              <h3 className="mt-2 text-2xl font-bold text-white">{current.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{current.note}</p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#060910] p-4 font-mono text-[12px] leading-6 text-slate-200 md:col-span-3">
              <pre className="m-0">{current.code}</pre>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
