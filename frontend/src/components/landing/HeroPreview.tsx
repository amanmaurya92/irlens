import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
      if (t.startsWith(".file") || t.startsWith(".cfi_") || t.startsWith(".ident") || t.startsWith(".section") || t.startsWith(".addrsig") || t.startsWith(".p2align") || t.startsWith(".type") || t.startsWith(".size") || t.startsWith(".globl") || t.startsWith(".intel_syntax") || t.startsWith(".text")) {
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
    return "text-slate-500 italic";
  }
  if (stage === "source") {
    if (/\b(int|const|if|else|return|void)\b/.test(line)) return "text-cyan-200";
    return "text-slate-200";
  }
  if (stage === "cir") {
    if (t.includes("cir.func") || t.includes("cir.return")) return "text-emerald-300";
    if (t.includes("cir.if") || t.includes("cir.scope")) return "text-violet-300";
    return "text-cyan-100/90";
  }
  if (stage === "ir") {
    if (t.startsWith("define ")) return "text-cyan-300 font-semibold";
    if (t.endsWith(":")) return "text-amber-300 font-medium";
    if (/\b(ret|br)\b/.test(t)) return "text-violet-300";
    if (/\b(add|sub|mul|shl|icmp)\b/.test(t)) return "text-emerald-300";
    return "text-slate-300";
  }
  // asm
  if (t.endsWith(":") && !t.startsWith(".loc")) return "text-amber-300 font-semibold";
  if (t.startsWith(".loc")) return "text-slate-500";
  if (/\b(ret|jmp|jle|jge|call)\b/.test(t)) return "text-violet-300";
  return "text-emerald-200/95";
}

export function HeroPreview({ onLaunchPreset }: HeroPreviewProps) {
  const [stage, setStage] = useState<HeroStage>("ir");
  const [opt, setOpt] = useState<"-O0" | "-O2">("-O2");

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
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto mt-14 max-w-4xl"
    >
      {/* Ambient backlight behind window */}
      <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-r from-cyan-500/20 via-emerald-500/15 to-violet-500/20 opacity-70 blur-3xl" />

      <div className="glass-panel relative overflow-hidden rounded-2xl">
        {/* Top Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-surface-900/90 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              const_fold_dce.cpp · real clang 19.1.4 output
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Opt toggle */}
            <div className="flex overflow-hidden rounded-lg border border-white/10 bg-surface-950/80 p-0.5 font-mono text-[11px]">
              {(["-O0", "-O2"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setOpt(lvl)}
                  className={`relative rounded-md px-2.5 py-1 transition ${
                    opt === lvl ? "text-cyan-200" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt === lvl && (
                    <motion.span
                      layoutId="hero-opt-pill"
                      className="absolute inset-0 rounded-md bg-cyan-500/20 ring-1 ring-cyan-400/30"
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{lvl}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onLaunchPreset(preset.id)}
              className="hidden items-center gap-1 rounded-lg bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-200 ring-1 ring-white/10 transition hover:bg-cyan-500/15 hover:text-cyan-200 hover:ring-cyan-400/30 sm:inline-flex"
            >
              Inspect in IDE <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Stage Tabs */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-white/[0.06] bg-surface-950/60 px-4 pt-2">
          <div className="flex items-center gap-1">
            {tabs.map((tab) => {
              const active = stage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStage(tab.id)}
                  className={`relative shrink-0 px-3 py-2 font-mono text-xs font-medium transition ${
                    active ? "text-cyan-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="hero-stage-underline"
                      className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 items-center gap-2 pb-2 font-mono text-[11px] sm:flex">
            <span className="text-slate-500">{o0Count} insts</span>
            <span className="text-slate-600">→</span>
            <span className="font-semibold text-slate-100">{activeCount} insts</span>
            {reduction > 0 && (
              <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                <ArrowDownRight className="mr-0.5 h-3 w-3" />-{reduction}%
              </span>
            )}
          </div>
        </div>

        {/* Code Body */}
        <div className="relative min-h-[290px] overflow-x-auto bg-[#060910] p-5 text-left font-mono text-[12.5px] leading-6">
          <AnimatePresence mode="wait">
            <motion.pre
              key={`${stage}-${opt}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="m-0"
            >
              {snippet.split("\n").map((line, i) => (
                <div
                  key={i}
                  className="group flex rounded px-2 transition-colors hover:bg-cyan-500/[0.08]"
                >
                  <span className="mr-4 w-6 shrink-0 select-none text-right text-slate-600 group-hover:text-cyan-400/70">
                    {i + 1}
                  </span>
                  <span className={colorizeLine(line, stage)}>{line || " "}</span>
                </div>
              ))}
            </motion.pre>
          </AnimatePresence>
        </div>

        {/* Bottom Telemetry Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-surface-900/80 px-4 py-2 font-mono text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            Click tabs above to trace <strong className="text-slate-200">Source → CIR → IR → ASM</strong>
          </span>
          <span className="text-emerald-300">SimpleOptPass active · 0.24 ms cached</span>
        </div>
      </div>
    </motion.div>
  );
}
