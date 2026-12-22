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
  Sun,
  Moon,
} from "lucide-react";
import type { ExecutionMode, Language, OptLevel, TargetArch } from "../types";

interface HeaderProps {
  onBackHome: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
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
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4d4cd] bg-white px-4 py-2.5 dark:border-[#262e3d] dark:bg-[#0f1218]">
      {/* Brand + Back */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBackHome}
          title="Back to IRLens overview"
          className="inline-flex items-center gap-1 border border-[#d4d4cd] bg-[#f6f6f3] px-2.5 py-1.5 text-xs font-medium text-[#111318] transition hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-200 dark:hover:border-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Overview</span>
        </button>

        <div className="h-5 w-px bg-[#d4d4cd] dark:bg-[#262e3d]" />

        <div className="flex h-7 w-7 items-center justify-center bg-[#111318] text-white dark:bg-cyan-400 dark:text-[#090b0f]">
          <Cpu className="h-3.5 w-3.5 stroke-[2.2]" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-[#111318] dark:text-white">IRLens</span>
          <span
            title={compilerVersion}
            className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-medium ${
              mode === "live-api"
                ? "border-[#047857]/40 bg-[#047857]/10 text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "border-[#0e7490]/40 bg-[#0e7490]/10 text-[#0e7490] dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300"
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
          className="border border-[#d4d4cd] bg-[#f6f6f3] px-2.5 py-1.5 text-xs font-medium text-[#111318] outline-none transition hover:border-[#111318] focus:border-[#0e7490] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-200 dark:hover:border-slate-400"
        >
          <option value="cpp">C++20</option>
          <option value="c">C17</option>
        </select>

        <select
          aria-label="Target architecture"
          value={target}
          onChange={(e) => onTargetChange(e.target.value as TargetArch)}
          className="border border-[#d4d4cd] bg-[#f6f6f3] px-2.5 py-1.5 text-xs font-medium text-[#111318] outline-none transition hover:border-[#111318] focus:border-[#0e7490] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-200 dark:hover:border-slate-400"
        >
          <option value="x86_64">x86-64 (Intel)</option>
          <option value="aarch64">AArch64 (ARM64)</option>
        </select>

        {/* Opt Level Pills */}
        <div className="flex overflow-hidden border border-[#d4d4cd] bg-[#f6f6f3] p-0.5 dark:border-[#262e3d] dark:bg-[#090b0f]">
          {OPT_LEVELS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onOptLevelChange(opt)}
              className={`relative px-2.5 py-1 font-mono text-xs font-medium transition ${
                optLevel === opt
                  ? "text-white dark:text-[#090b0f]"
                  : "text-neutral-600 hover:text-[#111318] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {optLevel === opt && (
                <motion.span
                  layoutId="ide-opt-pill"
                  className="absolute inset-0 bg-[#111318] dark:bg-cyan-400"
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
          title="Toggle custom LLVM SimpleOptPass"
          className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition ${
            simpleOptEnabled
              ? "border-[#047857] bg-[#047857]/10 text-[#047857] dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-300"
              : "border-[#d4d4cd] bg-[#f6f6f3] text-neutral-600 hover:text-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-400"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          SimpleOptPass
        </button>

        <button
          type="button"
          onClick={onToggleDebugMap}
          title="Toggle bidirectional !dbg / .loc source line hover mapping"
          className={`border px-2.5 py-1.5 text-xs font-medium transition ${
            debugMapEnabled
              ? "border-[#6d28d9] bg-[#6d28d9]/10 text-[#6d28d9] dark:border-violet-400/50 dark:bg-violet-500/15 dark:text-violet-300"
              : "border-[#d4d4cd] bg-[#f6f6f3] text-neutral-600 hover:text-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-400"
          }`}
        >
          !dbg Map
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          aria-label="Toggle color theme"
          className="inline-flex h-8 w-8 items-center justify-center border border-[#d4d4cd] bg-[#f6f6f3] text-[#111318] transition hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-200 dark:hover:border-cyan-400"
        >
          {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onShare}
          title="Copy shareable URL with snippet and flags"
          className="inline-flex items-center gap-1.5 border border-[#d4d4cd] bg-[#f6f6f3] px-2.5 py-1.5 text-xs font-medium text-[#111318] transition hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-200 dark:hover:border-slate-400"
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" /> Copied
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
          className="inline-flex items-center gap-1.5 bg-[#111318] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0e7490] disabled:opacity-60 dark:bg-cyan-400 dark:text-[#090b0f] dark:hover:bg-cyan-300"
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
