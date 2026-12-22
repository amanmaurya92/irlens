import { useCallback, useEffect, useMemo, useState } from "react";
import { CodeEditor } from "./components/CodeEditor";
import { Header } from "./components/Header";
import { OutputPane } from "./components/OutputPane";
import { PassStatsPanel } from "./components/PassStatsPanel";
import { PresetPicker } from "./components/PresetPicker";
import { compileCode, probeLiveBackend } from "./services/api";
import { findMatchingPreset, PRESETS, presetBundle } from "./services/demoEngine";
import type {
  CompileResponse,
  ExecutionMode,
  Language,
  OptLevel,
  OutputTab,
  PresetDefinition,
  TargetArch,
} from "./types";

interface HashState {
  source?: string;
  language?: Language;
  optLevel?: OptLevel;
  target?: TargetArch;
  simpleOpt?: boolean;
  tab?: OutputTab;
}

function readHashState(): HashState {
  try {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return {};
    const params = new URLSearchParams(hash);
    const encoded = params.get("code");
    const decoded = encoded ? decodeURIComponent(escape(atob(encoded))) : undefined;
    return {
      source: decoded,
      language: (params.get("lang") as Language) || undefined,
      optLevel: (params.get("opt") as OptLevel) || undefined,
      target: (params.get("target") as TargetArch) || undefined,
      simpleOpt: params.has("simpleOpt") ? params.get("simpleOpt") === "1" : undefined,
      tab: (params.get("tab") as OutputTab) || undefined,
    };
  } catch {
    return {};
  }
}

export default function App() {
  const initialHash = useMemo(() => readHashState(), []);
  const defaultPreset = PRESETS[0];

  const [source, setSource] = useState<string>(initialHash.source ?? defaultPreset.source);
  const [language, setLanguage] = useState<Language>(initialHash.language ?? defaultPreset.language);
  const [optLevel, setOptLevel] = useState<OptLevel>(initialHash.optLevel ?? "-O2");
  const [target, setTarget] = useState<TargetArch>(initialHash.target ?? "x86_64");
  const [simpleOptEnabled, setSimpleOptEnabled] = useState<boolean>(initialHash.simpleOpt ?? true);
  const [debugMapEnabled, setDebugMapEnabled] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<OutputTab>(initialHash.tab ?? "llvm-ir");

  const [mode, setMode] = useState<ExecutionMode>("snapshot");
  const [compilerVersion, setCompilerVersion] = useState<string>(presetBundle.compilerVersion);
  const [result, setResult] = useState<CompileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const [hoveredSourceLine, setHoveredSourceLine] = useState<number | null>(null);

  const activePreset = useMemo(() => findMatchingPreset(source) ?? null, [source]);

  // Reverse lookup tables for bidirectional !dbg / .loc hover highlights
  const reverseIrMap = useMemo(() => {
    const rev = new Map<number, number>();
    if (!result) return rev;
    for (const [srcStr, entry] of Object.entries(result.lineMap)) {
      const srcLine = Number(srcStr);
      for (const irLine of entry.irLines) {
        rev.set(irLine, srcLine);
      }
    }
    return rev;
  }, [result]);

  const reverseAsmMap = useMemo(() => {
    const rev = new Map<number, number>();
    if (!result) return rev;
    for (const [srcStr, entry] of Object.entries(result.lineMap)) {
      const srcLine = Number(srcStr);
      for (const asmLine of entry.asmLines) {
        rev.set(asmLine, srcLine);
      }
    }
    return rev;
  }, [result]);

  const highlightedSourceLines = useMemo(
    () => (debugMapEnabled && hoveredSourceLine ? [hoveredSourceLine] : []),
    [debugMapEnabled, hoveredSourceLine]
  );

  const highlightedIrLines = useMemo(() => {
    if (!debugMapEnabled || !hoveredSourceLine || !result) return [];
    return result.lineMap[String(hoveredSourceLine)]?.irLines ?? [];
  }, [debugMapEnabled, hoveredSourceLine, result]);

  const highlightedAsmLines = useMemo(() => {
    if (!debugMapEnabled || !hoveredSourceLine || !result) return [];
    return result.lineMap[String(hoveredSourceLine)]?.asmLines ?? [];
  }, [debugMapEnabled, hoveredSourceLine, result]);

  const runCompile = useCallback(
    async (execMode: ExecutionMode = mode) => {
      setIsCompiling(true);
      setError(null);
      try {
        const res = await compileCode(
          {
            source,
            language,
            optLevel,
            target,
            customPasses: simpleOptEnabled ? ["inst-stats", "simple-opt"] : ["inst-stats"],
            includeDebugMap: debugMapEnabled,
          },
          execMode
        );
        setResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Compilation failed.");
      } finally {
        setIsCompiling(false);
      }
    },
    [source, language, optLevel, target, simpleOptEnabled, debugMapEnabled, mode]
  );

  // Detect live backend once on mount
  useEffect(() => {
    let active = true;
    probeLiveBackend().then((probe) => {
      if (!active) return;
      if (probe.available) {
        setMode("live-api");
        if (probe.version) setCompilerVersion(probe.version);
      } else {
        setMode("snapshot");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-compile when settings or preset change (debounced for live typing)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runCompile(mode);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [source, language, optLevel, target, simpleOptEnabled, debugMapEnabled, mode, runCompile]);

  const handleSelectPreset = (preset: PresetDefinition) => {
    setSource(preset.source);
    setLanguage(preset.language);
    setError(null);
  };

  const handleShare = async () => {
    const encoded = btoa(unescape(encodeURIComponent(source)));
    const params = new URLSearchParams({
      lang: language,
      opt: optLevel,
      target,
      simpleOpt: simpleOptEnabled ? "1" : "0",
      tab: activeTab,
      code: encoded,
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}#${params.toString()}`;
    window.history.replaceState(null, "", `#${params.toString()}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-surface-950 text-slate-100">
      <Header
        language={language}
        onLanguageChange={setLanguage}
        optLevel={optLevel}
        onOptLevelChange={setOptLevel}
        target={target}
        onTargetChange={setTarget}
        simpleOptEnabled={simpleOptEnabled}
        onToggleSimpleOpt={() => setSimpleOptEnabled((v) => !v)}
        debugMapEnabled={debugMapEnabled}
        onToggleDebugMap={() => setDebugMapEnabled((v) => !v)}
        isCompiling={isCompiling}
        onRun={() => void runCompile(mode)}
        onShare={() => void handleShare()}
        copiedLink={copiedLink}
        mode={mode}
        compilerVersion={compilerVersion}
      />

      <PresetPicker
        presets={PRESETS}
        activeId={activePreset?.id ?? null}
        onSelect={handleSelectPreset}
      />

      {/* Split Workspace */}
      <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        {/* Left: Source Editor */}
        <section className="flex min-h-0 flex-col border-b border-surface-700 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-surface-700 bg-surface-900 px-3 py-1.5 text-xs">
            <span className="font-mono text-slate-300">
              input.{language === "cpp" ? "cpp" : "c"}
            </span>
            <span className="text-[11px] text-slate-500">
              {debugMapEnabled
                ? "Hover any line to highlight mapped IR & ASM"
                : "Line mapping paused"}
            </span>
          </div>
          <div className="min-h-0 flex-1">
            <CodeEditor
              value={source}
              language={language === "cpp" ? "cpp" : "c"}
              onChange={setSource}
              highlightedLines={highlightedSourceLines}
              highlightClassName="irlens-highlight-source"
              onHoverLine={setHoveredSourceLine}
            />
          </div>
        </section>

        {/* Right: Compiler Stage Output */}
        <section className="flex min-h-0 flex-col">
          <OutputPane
            activeTab={activeTab}
            onTabChange={setActiveTab}
            result={result}
            optLevel={optLevel}
            simpleOptEnabled={simpleOptEnabled}
            highlightedIrLines={highlightedIrLines}
            highlightedAsmLines={highlightedAsmLines}
            onHoverIrLine={(line) =>
              setHoveredSourceLine(line ? (reverseIrMap.get(line) ?? null) : null)
            }
            onHoverAsmLine={(line) =>
              setHoveredSourceLine(line ? (reverseAsmMap.get(line) ?? null) : null)
            }
          />
        </section>
      </main>

      <PassStatsPanel result={result} error={error} />
    </div>
  );
}
