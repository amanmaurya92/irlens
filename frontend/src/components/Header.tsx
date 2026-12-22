import { motion } from "framer-motion";
import {
  Cpu,
  Play,
  Share2,
  Check,
  Loader2,
  SlidersHorizontal,
  Wifi,
  Database,
  ArrowLeft,
} from "lucide-react";
import type { ExecutionMode, Language, OptLevel, TargetArch } from "../types";

interface HeaderProps {
  onBackHome: () => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  optLevel: OptLevel;
  onOptLevelChange: (opt: OptLevel) => void;
  target: TargetArch;
  onTargetChange: (target: TargetArch) => void;
  simpleOptEnabled: boolean;
  onToggleSimpleOpt: () => void;
  debugMapEnabled: boolean;
  onToggleDebugMap: () => void;
  isCompiling: boolean;
  onRun: () => void;
  onShare: () => void;
  copiedLink: boolean;
  mode: ExecutionMode;
  compilerVersion: string;
}

const OPT_LEVELS: OptLevel[] = ["-O0", "-O1", "-O2", "-O3"];

export function Header({
  onBackHome,
  language,
  onLanguageChange,
  optLevel,
  onOptLevelChange,
  target,
  onTargetChange,
  simpleOptEnabled,
  onToggleSimpleOpt,
  debugMapEnabled,
  onToggleDebugMap,
  isCompiling,
  onRun,
  onShare,
  copiedLink,
  mode,
  compilerVersion,
}: HeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-surface-900/90 px-4 py-2.5 backdrop-blur-xl">
      {/* Brand + Back */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBackHome}
          title="Back to IRLens overview"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/30 hover:bg-cyan-500/10 hover:text-cyan-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Overview</span>
        </button>

        <div className="h-5 w-px bg-white/10" />

        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-surface-950 shadow-md shadow-cyan-500/20">
          <Cpu className="h-3.5 w-3.5 stroke-[2.5]" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-white">IRLens</span>
          <span
            title={compilerVersion}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
              mode === "live-api"
                ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                : "bg-cyan-500/10 text-cyan-300 ring-cyan-500/30"
            }`}
          >
            {mode === "live-api" ? (
              <>
                <Wifi className="h-2.5 w-2.5" /> Live API
              </>
            ) : (
              <>
                <Database className="h-2.5 w-2.5" /> Clang 19 Snapshot
              </>
            )}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Language"
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as Language)}
          className="rounded-lg border border-white/10 bg-surface-850 px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none transition hover:border-white/25 focus:border-cyan-400"
        >
          <option value="cpp">C++20</option>
          <option value="c">C17</option>
        </select>

        <select
          aria-label="Target architecture"
          value={target}
          onChange={(e) => onTargetChange(e.target.value as TargetArch)}
          className="rounded-lg border border-white/10 bg-surface-850 px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none transition hover:border-white/25 focus:border-cyan-400"
        >
          <option value="x86_64">x86-64 (Intel)</option>
          <option value="aarch64">AArch64 (ARM64)</option>
        </select>

        {/* Opt Level Pills with spring layoutId */}
        <div className="flex overflow-hidden rounded-lg border border-white/10 bg-surface-950/80 p-0.5">
          {OPT_LEVELS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onOptLevelChange(opt)}
              className={`relative rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                optLevel === opt ? "text-cyan-200" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {optLevel === opt && (
                <motion.span
                  layoutId="ide-opt-pill"
                  className="absolute inset-0 rounded-md bg-cyan-500/20 ring-1 ring-cyan-400/30"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10">{opt}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleSimpleOpt}
          title="Toggle custom LLVM SimpleOptPass (constant folding, branch simplification, DCE)"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            simpleOptEnabled
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
              : "border-white/10 bg-surface-850 text-slate-400 hover:text-slate-200"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          SimpleOptPass
        </button>

        <button
          type="button"
          onClick={onToggleDebugMap}
          title="Toggle bidirectional !dbg / .loc source line hover mapping"
          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            debugMapEnabled
              ? "border-violet-400/40 bg-violet-500/15 text-violet-300"
              : "border-white/10 bg-surface-850 text-slate-400 hover:text-slate-200"
          }`}
        >
          !dbg Map
        </button>

        <button
          type="button"
          onClick={onShare}
          title="Copy shareable URL with snippet and flags"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-surface-850 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" /> Share
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onRun}
          disabled={isCompiling}
          title="Compile (Ctrl+Enter / Cmd+Enter)"
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 px-3 py-1.5 text-xs font-semibold text-surface-950 shadow-md shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
        >
          {isCompiling ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" />
          )}
          Compile
        </button>
      </div>
    </header>
  );
}
