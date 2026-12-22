import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowDownRight, Sparkles } from "lucide-react";
import { presetBundle } from "../../services/demoEngine";

type HeroStage = "source" | "cir" | "ir" | "x86" | "arm64";

interface HeroPreviewProps {
  onLaunchPreset: (presetId: string) => void;
}

const HERO_PRESET_ID = "const-fold-dce";

function trimIrForPreview(ir: string): string {
  const lines = ir.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith("define "));
  if (start === -1) return lines.slice(0, 18).join("\n");
  const end = lines.findIndex((l, i) => i > start && l.trim() === "}");
  return lines.slice(start, (end === -1 ? start + 18 : end) + 1).join("\n");
}

function trimAsmForPreview(asm: string): string {
  return asm
    .split(/\r?\n/)
    .filter((l) => {
      const t = l.trim();
      if (!t) return false;
      if (
        t.startsWith(".file") ||
        t.startsWith(".cfi_") ||
        t.startsWith(".ident") ||
        t.startsWith(".section") ||
        t.startsWith(".addrsig") ||
        t.startsWith(".p2align") ||
        t.startsWith(".type") ||
        t.startsWith(".size") ||
        t.startsWith(".globl") ||
        t.startsWith(".intel_syntax") ||
        t.startsWith(".text")
      ) {
        return false;
      }
      if (t.startsWith("#DEBUG_VALUE") || t.startsWith("//DEBUG_VALUE") || t.startsWith("# kill:")) {
        return false;
      }
      return true;
    })
    .slice(0, 18)
    .join("\n");
}

function colorizeLine(line: string, stage: HeroStage) {
  const t = line.trim();
  if (t.startsWith(";") || t.startsWith("//") || t.startsWith("#")) {
    return "text-neutral-400 italic dark:text-slate-500";
  }
  if (stage === "source") {
    if (/\b(int|const|if|else|return|void)\b/.test(line)) {
      return "text-[#0e7490] dark:text-cyan-300";
    }
    return "text-[#111318] dark:text-slate-200";
  }
  if (stage === "cir") {
    if (t.includes("cir.func") || t.includes("cir.return")) {
      return "text-[#047857] dark:text-emerald-300";
    }
    if (t.includes("cir.if") || t.includes("cir.scope")) {
      return "text-[#6d28d9] dark:text-violet-300";
    }
    return "text-[#0e7490] dark:text-cyan-100";
  }
  if (stage === "ir") {
    if (t.startsWith("define ")) return "text-[#0e7490] font-semibold dark:text-cyan-300";
    if (t.endsWith(":")) return "text-[#b45309] font-medium dark:text-amber-300";
    if (/\b(ret|br)\b/.test(t)) return "text-[#6d28d9] dark:text-violet-300";
    if (/\b(add|sub|mul|shl|icmp)\b/.test(t)) return "text-[#047857] dark:text-emerald-300";
    return "text-[#1f2937] dark:text-slate-300";
  }
  if (t.endsWith(":") && !t.startsWith(".loc")) {
    return "text-[#b45309] font-semibold dark:text-amber-300";
  }
  if (t.startsWith(".loc")) return "text-neutral-400 dark:text-slate-500";
  if (/\b(ret|jmp|jle|jge|call)\b/.test(t)) return "text-[#6d28d9] dark:text-violet-300";
  return "text-[#047857] dark:text-emerald-300";
}

export function HeroPreview({ onLaunchPreset }: HeroPreviewProps) {
  const [stage, setStage] = useState<HeroStage>("ir");
  const [opt, setOpt] = useState<"-O0" | "-O2">("-O2");
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const scale = useTransform(scrollYProgress, [0, 0.45, 1], [0.97, 1, 0.99]);

  const preset = useMemo(
    () => presetBundle.presets.find((p) => p.id === HERO_PRESET_ID) ?? presetBundle.presets[0],
    []
  );

  const variantX86 = presetBundle.compiled[preset.id]?.x86_64?.[`${opt}|simple-opt`];
  const variantArm = presetBundle.compiled[preset.id]?.aarch64?.[`${opt}|simple-opt`];

  const o0Count =
    presetBundle.compiled[preset.id]?.x86_64?.["-O0|simple-opt"]?.passStats.instructionsAfter ?? 10;
  const activeCount = variantX86?.passStats.instructionsAfter ?? 2;
  const reduction = o0Count > 0 ? Math.round(((o0Count - activeCount) / o0Count) * 100) : 0;

  const snippet = useMemo(() => {
    switch (stage) {
      case "source":
        return preset.source;
      case "cir":
        return (preset.clangIr ?? "").split("\n").slice(0, 17).join("\n");
      case "ir":
        return trimIrForPreview(variantX86?.outputs.llvmIr ?? "");
      case "x86":
        return trimAsmForPreview(variantX86?.outputs.assembly ?? "");
      case "arm64":
        return trimAsmForPreview(variantArm?.outputs.assembly ?? "");
    }
  }, [stage, preset, variantX86, variantArm]);

  const tabs: { id: HeroStage; label: string }[] = [
    { id: "source", label: "C++20" },
    { id: "cir", label: "ClangIR" },
    { id: "ir", label: "LLVM IR" },
    { id: "x86", label: "x86-64" },
    { id: "arm64", label: "AArch64" },
  ];

  return (
    <div ref={wrapperRef} className="relative mx-auto mt-14 max-w-4xl">
      <motion.div
        style={{ y, scale }}
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="flat-panel overflow-hidden shadow-[10px_10px_0px_0px_rgba(17,19,24,0.08)] dark:shadow-[10px_10px_0px_0px_rgba(34,211,238,0.12)]"
      >
        {/* Top Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4d4cd] bg-[#f6f6f3] px-4 py-3 dark:border-[#262e3d] dark:bg-[#151922]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[#111318] dark:bg-slate-400" />
              <span className="h-2.5 w-2.5 border border-[#111318] dark:border-slate-400" />
              <span className="h-2.5 w-2.5 border border-[#111318] dark:border-slate-400" />
            </div>
            <span className="font-mono text-[11px] text-neutral-600 dark:text-slate-400">
              const_fold_dce.cpp · real clang 19.1.4 output
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Opt toggle */}
            <div className="flex border border-[#d4d4cd] bg-white p-0.5 font-mono text-[11px] dark:border-[#262e3d] dark:bg-[#090b0f]">
              {(["-O0", "-O2"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setOpt(lvl)}
                  className={`relative px-2.5 py-1 transition ${
                    opt === lvl
                      ? "bg-[#111318] text-white dark:bg-cyan-400 dark:text-[#090b0f]"
                      : "text-neutral-600 hover:text-[#111318] dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onLaunchPreset(preset.id)}
              className="hidden items-center gap-1 border border-[#111318] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111318] transition hover:bg-[#111318] hover:text-white dark:border-white/20 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white dark:hover:text-[#090b0f] sm:inline-flex"
            >
              Inspect in IDE <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Stage Tabs */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-[#d4d4cd] bg-white px-4 pt-1 dark:border-[#262e3d] dark:bg-[#0f1218]">
          <div className="flex items-center gap-1">
            {tabs.map((tab) => {
              const active = stage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStage(tab.id)}
                  className={`relative shrink-0 px-3 py-2 font-mono text-xs font-medium transition ${
                    active
                      ? "text-[#0e7490] dark:text-cyan-300"
                      : "text-neutral-500 hover:text-[#111318] dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="hero-stage-underline"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0e7490] dark:bg-cyan-400"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 items-center gap-2 pb-1.5 font-mono text-[11px] sm:flex">
            <span className="text-neutral-500 dark:text-slate-500">{o0Count} insts</span>
            <span className="text-neutral-400">→</span>
            <span className="font-semibold text-[#111318] dark:text-white">{activeCount} insts</span>
            {reduction > 0 && (
              <span className="inline-flex items-center border border-[#047857]/30 bg-[#047857]/10 px-2 py-0.5 text-[10px] font-semibold text-[#047857] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <ArrowDownRight className="mr-0.5 h-3 w-3" />-{reduction}%
              </span>
            )}
          </div>
        </div>

        {/* Code Body */}
        <div className="relative min-h-[290px] overflow-x-auto bg-[#fafaf8] p-5 text-left font-mono text-[12.5px] leading-6 dark:bg-[#090b0f]">
          <AnimatePresence mode="wait">
            <motion.pre
              key={`${stage}-${opt}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="m-0"
            >
              {snippet.split("\n").map((line, i) => (
                <div
                  key={i}
                  className="group flex px-2 transition-colors hover:bg-[#0e7490]/10 dark:hover:bg-cyan-500/10"
                >
                  <span className="mr-4 w-6 shrink-0 select-none text-right text-neutral-400 group-hover:text-[#0e7490] dark:text-slate-600 dark:group-hover:text-cyan-400">
                    {i + 1}
                  </span>
                  <span className={colorizeLine(line, stage)}>{line || " "}</span>
                </div>
              ))}
            </motion.pre>
          </AnimatePresence>
        </div>

        {/* Bottom Telemetry Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4d4cd] bg-[#f6f6f3] px-4 py-2 font-mono text-[11px] text-neutral-600 dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-[#0e7490] dark:text-cyan-400" />
            Click tabs above to trace <strong className="text-[#111318] dark:text-white">Source → CIR → IR → ASM</strong>
          </span>
          <span className="text-[#047857] dark:text-emerald-300">SimpleOptPass active · 0.24 ms cached</span>
        </div>
      </motion.div>
    </div>
  );
}
