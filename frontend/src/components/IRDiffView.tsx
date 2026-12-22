import { DiffEditor } from "@monaco-editor/react";

interface IRDiffViewProps {
  original: string;
  modified: string;
  originalLabel: string;
  modifiedLabel: string;
  theme?: "light" | "dark";
}

export function IRDiffView({
  original,
  modified,
  originalLabel,
  modifiedLabel,
  theme = "light",
}: IRDiffViewProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 border-b border-[#d4d4cd] bg-[#f6f6f3] px-3 py-1.5 text-[11px] font-medium text-neutral-600 dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 bg-rose-500" />
          Before: {originalLabel}
        </span>
        <span className="flex items-center gap-1.5 pl-3">
          <span className="h-2 w-2 bg-[#047857] dark:bg-emerald-400" />
          After: {modifiedLabel}
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <DiffEditor
          height="100%"
          language="plaintext"
          theme={theme === "dark" ? "vs-dark" : "vs"}
          original={original}
          modified={modified}
          options={{
            readOnly: true,
            renderSideBySide: true,
            fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, monospace",
            fontSize: 12,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
