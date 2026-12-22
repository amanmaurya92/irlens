import { motion } from "framer-motion";
import {
  FileCode2,
  Cpu,
  GitCompareArrows,
  Workflow,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import type { CompileResponse, OptLevel, OutputTab } from "../types";
import { CFGViewer } from "./CFGViewer";
import { CodeEditor } from "./CodeEditor";
import { IRDiffView } from "./IRDiffView";

interface OutputPaneProps {
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  result: CompileResponse | null;
  optLevel: OptLevel;
  simpleOptEnabled: boolean;
  highlightedIrLines: number[];
  highlightedAsmLines: number[];
  onHoverIrLine?: (line: number | null) => void;
  onHoverAsmLine?: (line: number | null) => void;
}

export function OutputPane({
  activeTab,
  onTabChange,
  result,
  optLevel,
  simpleOptEnabled,
  highlightedIrLines,
  highlightedAsmLines,
  onHoverIrLine,
  onHoverAsmLine,
}: OutputPaneProps) {
  const diagCount = result?.diagnostics.length ?? 0;

  const tabs: { id: OutputTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: "llvm-ir", label: "LLVM IR", icon: <FileCode2 className="h-3.5 w-3.5" /> },
    { id: "asm", label: "Assembly", icon: <Cpu className="h-3.5 w-3.5" /> },
    { id: "diff", label: "IR Diff", icon: <GitCompareArrows className="h-3.5 w-3.5" /> },
    {
      id: "cir",
      label: "ClangIR (CIR)",
      icon: <Sparkles className="h-3.5 w-3.5" />,
      badge: result?.outputs.clangIrMode === "native" ? "LIVE" : "STAGE",
    },
    { id: "cfg", label: "CFG", icon: <Workflow className="h-3.5 w-3.5" /> },
    {
      id: "diagnostics",
      label: "Diagnostics",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
      badge: diagCount > 0 ? String(diagCount) : undefined,
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface-950">
      {/* Tab Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.08] bg-surface-900/90 px-2 pt-1.5 backdrop-blur">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-t-md px-3 py-2 text-xs font-medium transition ${
                active ? "text-cyan-300" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.badge && (
                <span className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                  {tab.badge}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="ide-output-tab-underline"
                  className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                  transition={{ type: "spring", stiffness: 460, damping: 32 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="min-h-0 flex-1">
        {!result ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Compile a snippet to view compiler stages.
          </div>
        ) : activeTab === "llvm-ir" ? (
          <CodeEditor
            value={result.outputs.llvmIr}
            language="plaintext"
            readOnly
            highlightedLines={highlightedIrLines}
            highlightClassName="irlens-highlight-ir"
            onHoverLine={onHoverIrLine}
          />
        ) : activeTab === "asm" ? (
          <CodeEditor
            value={result.outputs.assembly}
            language="plaintext"
            readOnly
            highlightedLines={highlightedAsmLines}
            highlightClassName="irlens-highlight-asm"
            onHoverLine={onHoverAsmLine}
          />
        ) : activeTab === "diff" ? (
          <IRDiffView
            original={result.outputs.llvmIrBefore}
            modified={result.outputs.llvmIr}
            originalLabel="-O0 baseline"
            modifiedLabel={`${optLevel}${simpleOptEnabled ? " + SimpleOptPass" : ""}`}
          />
        ) : activeTab === "cir" ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-surface-900/70 px-3 py-1.5 text-[11px] text-slate-400">
              <span>
                Pipeline: <span className="font-mono text-fuchsia-300">Source → ClangIR → LLVM IR → Assembly</span>
              </span>
              <span className="rounded bg-fuchsia-500/10 px-2 py-0.5 font-mono text-[10px] text-fuchsia-300 ring-1 ring-fuchsia-500/25">
                {result.outputs.clangIrMode === "native"
                  ? "Native clang -fclangir"
                  : result.outputs.clangIrMode === "illustrative"
                    ? "Illustrative CIR dialect"
                    : "Unavailable"}
              </span>
            </div>
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={
                  result.outputs.clangIr ||
                  "// Native ClangIR (-fclangir) is not enabled in this compiler binary.\n// Build the worker with a ClangIR-enabled toolchain to emit live CIR."
                }
                language="plaintext"
                readOnly
              />
            </div>
          </div>
        ) : activeTab === "cfg" ? (
          <CFGViewer functions={result.cfg} />
        ) : (
          <div className="h-full overflow-auto p-4">
            {result.diagnostics.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-300">
                Clean compile — 0 errors, 0 warnings with <code className="font-mono">-Wall -Wextra</code>.
              </div>
            ) : (
              <ul className="space-y-2">
                {result.diagnostics.map((d, idx) => (
                  <li
                    key={idx}
                    className={`rounded-xl border px-3 py-2 font-mono text-xs ${
                      d.severity === "error"
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                    }`}
                  >
                    <span className="font-semibold uppercase">{d.severity}</span>{" "}
                    <span className="text-slate-400">
                      line {d.line}:{d.column}
                    </span>{" "}
                    — {d.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
