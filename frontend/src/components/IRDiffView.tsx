import { DiffEditor } from "@monaco-editor/react";

interface IRDiffViewProps {
  original: string;
  modified: string;
  originalLabel: string;
  modifiedLabel: string;
}

export function IRDiffView({
  original,
  modified,
  originalLabel,
  modifiedLabel,
}: IRDiffViewProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 border-b border-surface-700 bg-surface-900/70 px-3 py-1.5 text-[11px] font-medium text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400/80" />
          Before: {originalLabel}
        </span>
        <span className="flex items-center gap-1.5 pl-3">
          <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
          After: {modifiedLabel}
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <DiffEditor
          height="100%"
          language="plaintext"
          theme="vs-dark"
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
