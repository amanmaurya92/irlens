import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Code2, Sparkles, Layers, Cpu } from "lucide-react";

interface StageInfo {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  accent: string;
  activeBox: string;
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
    accent: "text-[#0e7490] dark:text-cyan-300",
    activeBox: "border-[#0e7490] bg-[#0e7490]/5 dark:border-cyan-400 dark:bg-cyan-500/10",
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
    accent: "text-[#6d28d9] dark:text-violet-300",
    activeBox: "border-[#6d28d9] bg-[#6d28d9]/5 dark:border-violet-400 dark:bg-violet-500/10",
    icon: Sparkles,
    note: "Unlike raw LLVM IR, ClangIR keeps scopes (cir.scope), structured control flow (cir.if), and C++ semantics intact for high-level diagnostics and optimizations.",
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
    accent: "text-[#047857] dark:text-emerald-300",
    activeBox: "border-[#047857] bg-[#047857]/5 dark:border-emerald-400 dark:bg-emerald-500/10",
    icon: Layers,
    note: "LLVM's New Pass Manager + IRLens SimpleOptPass fold constants, prune unreachable blocks, eliminate dead stores, and turn x * 16 into a shift.",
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
    accent: "text-[#b45309] dark:text-amber-300",
    activeBox: "border-[#b45309] bg-[#b45309]/5 dark:border-amber-400 dark:bg-amber-500/10",
    icon: Cpu,
    note: "Target backends emit optimal native code with .loc debug directives mapped straight back to your original C++ line numbers.",
    code: `; x86-64 (Intel)          ; AArch64 (ARM64)
_Z7computei:              _Z7computei:
  mov eax, edi              lsl w0, w0, #4
  shl eax, 4                ret
  ret`,
  },
];

export function PipelineSection() {
  const [activeIdx, setActiveIdx] = useState(1);
  const current = STAGES[activeIdx];

  return (
    <section id="pipeline" className="relative mx-auto max-w-6xl px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="mb-12 text-center"
      >
        <span className="inline-flex items-center gap-1.5 border border-[#d4d4cd] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-300">
          <Sparkles className="h-3 w-3 text-[#6d28d9] dark:text-violet-400" /> The Compiler Pipeline
        </span>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#111318] dark:text-white sm:text-4xl">
          Four representations. One live mental model.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-neutral-600 dark:text-slate-400 sm:text-base">
          Most playgrounds stop at assembly. IRLens exposes the full lowering journey — including an optional{" "}
          <span className="font-medium text-[#6d28d9] dark:text-violet-300">ClangIR (CIR)</span> stage inspired by upstream LLVM work.
        </p>
      </motion.div>

      {/* Interactive Stage Stepper */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const active = idx === activeIdx;
          return (
            <motion.button
              key={stage.id}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              onClick={() => setActiveIdx(idx)}
              className={`group relative flex flex-col items-start border p-4 text-left transition-colors duration-200 ${
                active
                  ? stage.activeBox
                  : "border-[#d4d4cd] bg-white hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:hover:border-slate-500"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className={`font-mono text-xs font-semibold ${active ? stage.accent : "text-neutral-400 dark:text-slate-500"}`}>
                  {stage.step}
                </span>
                <Icon className={`h-4 w-4 ${active ? stage.accent : "text-neutral-400 group-hover:text-[#111318] dark:text-slate-500 dark:group-hover:text-white"}`} />
              </div>
              <div className="mt-3 text-sm font-semibold text-[#111318] dark:text-white">{stage.title}</div>
              <div className="mt-0.5 text-xs text-neutral-500 dark:text-slate-400">{stage.subtitle}</div>
            </motion.button>
          );
        })}
      </div>

      {/* Active Stage Detail Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45 }}
        className="flat-panel mt-5 overflow-hidden"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-6 p-6 md:grid-cols-5 md:items-center md:p-8"
          >
            <div className="md:col-span-2">
              <div className={`font-mono text-xs font-semibold uppercase tracking-wider ${current.accent}`}>
                Stage {current.step} · {current.subtitle}
              </div>
              <h3 className="mt-2 text-2xl font-bold text-[#111318] dark:text-white">{current.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-slate-300">{current.note}</p>
            </div>

            <div className="overflow-x-auto border border-[#d4d4cd] bg-[#fafaf8] p-4 font-mono text-[12px] leading-6 text-[#111318] dark:border-[#262e3d] dark:bg-[#090b0f] dark:text-slate-200 md:col-span-3">
              <pre className="m-0">{current.code}</pre>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
