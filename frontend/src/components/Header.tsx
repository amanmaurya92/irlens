import {
  Cpu,
  Play,
  Share2,
  Check,
  Loader2,
  SlidersHorizontal,
  Wifi,
  Database,
} from "lucide-react";
import type { ExecutionMode, Language, OptLevel, TargetArch } from "../types";

interface HeaderProps {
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
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-700 bg-surface-900 px-4 py-2.5">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-500 text-surface-950 shadow-lg shadow-cyan-500/20">
          <Cpu className="h-4 w-4 stroke-[2.4]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-slate-100">IRLens</span>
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
          <p className="text-[11px] text-slate-400">
            Interactive Compiler, ClangIR &amp; LLVM IR Workbench
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Language */}
        <select
          aria-label="Language"
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as Language)}
          className="rounded-md border border-surface-700 bg-surface-850 px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none transition hover:border-slate-500 focus:border-cyan-400"
        >
          <option value="cpp">C++20</option>
          <option value="c">C17</option>
        </select>

        {/* Target Arch */}
        <select
          aria-label="Target architecture"
          value={target}
          onChange={(e) => onTargetChange(e.target.value as TargetArch)}
          className="rounded-md border border-surface-700 bg-surface-850 px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none transition hover:border-slate-500 focus:border-cyan-400"
        >
          <option value="x86_64">x86-64 (Intel)</option>
          <option value="aarch64">AArch64 (ARM64)</option>
        </select>

        {/* Opt Level Pills */}
        <div className="flex overflow-hidden rounded-md border border-surface-700 bg-surface-850">
          {OPT_LEVELS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onOptLevelChange(opt)}
              className={`px-2.5 py-1.5 font-mono text-xs font-medium transition ${
                optLevel === opt
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "text-slate-400 hover:bg-surface-800 hover:text-slate-200"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        {/* Custom Pass Toggle */}
        <button
          type="button"
          onClick={onToggleSimpleOpt}
          title="Toggle custom LLVM SimpleOptPass (constant folding, branch simplification, DCE)"
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
            simpleOptEnabled
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-surface-700 bg-surface-850 text-slate-400 hover:text-slate-200"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          SimpleOptPass
        </button>

        {/* Line Map Toggle */}
        <button
          type="button"
          onClick={onToggleDebugMap}
          title="Toggle bidirectional !dbg / .loc source line hover mapping"
          className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
            debugMapEnabled
              ? "border-violet-500/40 bg-violet-500/15 text-violet-300"
              : "border-surface-700 bg-surface-850 text-slate-400 hover:text-slate-200"
          }`}
        >
          !dbg Map
        </button>

        {/* Share */}
        <button
          type="button"
          onClick={onShare}
          title="Copy shareable URL with snippet and flags"
          className="inline-flex items-center gap-1.5 rounded-md border border-surface-700 bg-surface-850 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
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

        {/* Compile */}
        <button
          type="button"
          onClick={onRun}
          disabled={isCompiling}
          className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-surface-950 shadow-sm shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:opacity-60"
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
