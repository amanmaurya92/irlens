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
  theme?: "light" | "dark";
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
  theme = "light",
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
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-[#090b0f]">
      {/* Tab Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#d4d4cd] bg-[#f6f6f3] px-2 pt-1 dark:border-[#262e3d] dark:bg-[#0f1218]">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-medium transition ${
                active
                  ? "text-[#0e7490] dark:text-cyan-300"
                  : "text-neutral-600 hover:text-[#111318] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.badge && (
                <span className="border border-[#d4d4cd] bg-white px-1.5 py-0.5 font-mono text-[9px] text-[#0e7490] dark:border-[#262e3d] dark:bg-[#151922] dark:text-cyan-300">
                  {tab.badge}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="ide-output-tab-underline"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0e7490] dark:bg-cyan-400"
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
          <div className="flex h-full items-center justify-center text-sm text-neutral-500">
            Compile a snippet to view compiler stages.
          </div>
        ) : activeTab === "llvm-ir" ? (
          <CodeEditor
            value={result.outputs.llvmIr}
            language="plaintext"
            theme={theme}
            readOnly
            highlightedLines={highlightedIrLines}
            highlightClassName="irlens-highlight-ir"
            onHoverLine={onHoverIrLine}
          />
        ) : activeTab === "asm" ? (
          <CodeEditor
            value={result.outputs.assembly}
            language="plaintext"
            theme={theme}
            readOnly
            highlightedLines={highlightedAsmLines}
            highlightClassName="irlens-highlight-asm"
            onHoverLine={onHoverAsmLine}
          />
        ) : activeTab === "diff" ? (
          <IRDiffView
            theme={theme}
            original={result.outputs.llvmIrBefore}
            modified={result.outputs.llvmIr}
            originalLabel="-O0 baseline"
            modifiedLabel={`${optLevel}${simpleOptEnabled ? " + SimpleOptPass" : ""}`}
          />
        ) : activeTab === "cir" ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-[#d4d4cd] bg-[#f6f6f3] px-3 py-1.5 text-[11px] text-neutral-600 dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-400">
              <span>
                Pipeline: <span className="font-mono text-[#6d28d9] dark:text-violet-300">Source → ClangIR → LLVM IR → Assembly</span>
              </span>
              <span className="border border-[#6d28d9]/30 bg-[#6d28d9]/10 px-2 py-0.5 font-mono text-[10px] text-[#6d28d9] dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300">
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
                theme={theme}
                readOnly
              />
            </div>
          </div>
        ) : activeTab === "cfg" ? (
          <CFGViewer functions={result.cfg} theme={theme} />
        ) : (
          <div className="h-full overflow-auto p-4">
            {result.diagnostics.length === 0 ? (
              <div className="border border-[#047857]/30 bg-[#047857]/5 px-4 py-3 text-xs text-[#047857] dark:border-emerald-500/20 dark:bg-emerald-500/5 dark:text-emerald-300">
                Clean compile — 0 errors, 0 warnings with <code className="font-mono">-Wall -Wextra</code>.
              </div>
            ) : (
              <ul className="space-y-2">
                {result.diagnostics.map((d, idx) => (
                  <li
                    key={idx}
                    className={`border px-3 py-2 font-mono text-xs ${
                      d.severity === "error"
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-200"
                        : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
                    }`}
                  >
                    <span className="font-semibold uppercase">{d.severity}</span>{" "}
                    <span className="text-neutral-500 dark:text-slate-400">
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
