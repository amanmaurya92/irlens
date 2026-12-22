import { useEffect, useRef } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import type { editor } from "monaco-editor";

interface CodeEditorProps {
  value: string;
  language: string;
  theme?: "light" | "dark";
  readOnly?: boolean;
  onChange?: (val: string) => void;
  highlightedLines?: number[];
  highlightClassName?: string;
  onHoverLine?: (line: number | null) => void;
}

export function CodeEditor({
  value,
  language,
  theme = "light",
  readOnly = false,
  onChange,
  highlightedLines = [],
  highlightClassName = "irlens-highlight-source",
  onHoverLine,
}: CodeEditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof import("monaco-editor") | null>(null);
  const decorationsRef = useRef<editor.IEditorDecorationsCollection | null>(null);
  const onHoverRef = useRef(onHoverLine);
  onHoverRef.current = onHoverLine;

  const handleMount: OnMount = (ed, monaco) => {
    editorRef.current = ed;
    monacoRef.current = monaco;
    decorationsRef.current = ed.createDecorationsCollection([]);

    ed.onMouseMove((e) => {
      if (!onHoverRef.current) return;
      const line = e.target.position?.lineNumber ?? null;
      onHoverRef.current(line);
    });

    ed.onMouseLeave(() => {
      onHoverRef.current?.(null);
    });
  };

  useEffect(() => {
    const monaco = monacoRef.current;
    const collection = decorationsRef.current;
    if (!monaco || !collection) return;

    const decorations: editor.IModelDeltaDecoration[] = highlightedLines.map((line) => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: true,
        className: highlightClassName,
      },
    }));

    collection.set(decorations);
  }, [highlightedLines, highlightClassName]);

  return (
    <Editor
      height="100%"
      language={language}
      theme={theme === "dark" ? "vs-dark" : "vs"}
      value={value}
      onChange={(v) => onChange?.(v ?? "")}
      onMount={handleMount}
      options={{
        readOnly,
        fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, monospace",
        fontSize: 13,
        lineHeight: 20,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        renderLineHighlight: "line",
        padding: { top: 10, bottom: 10 },
        smoothScrolling: true,
        cursorBlinking: "smooth",
        tabSize: 2,
      }}
    />
  );
}
