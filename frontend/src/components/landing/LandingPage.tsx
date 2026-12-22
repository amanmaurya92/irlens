import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Cpu,
  Github,
  Terminal,
  Copy,
  Check,
  Sparkles,
  Server,
  ShieldCheck,
  Code2,
} from "lucide-react";
import { PRESETS, presetBundle } from "../../services/demoEngine";
import { BentoFeatures } from "./BentoFeatures";
import { HeroPreview } from "./HeroPreview";
import { PipelineSection } from "./PipelineSection";
import { SpotlightCard } from "./SpotlightCard";

interface LandingPageProps {
  onOpenPlayground: (presetId?: string) => void;
}

const DOCKER_CMD = "docker compose up --build";

export function LandingPage({ onOpenPlayground }: LandingPageProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DOCKER_CMD);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-surface-950 text-slate-100">
      {/* Ambient Background Layers */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-dot-grid opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
        <div className="absolute -top-48 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-cyan-500/20 via-emerald-500/12 to-violet-600/20 blur-[110px]" />
        <div className="absolute right-[-160px] top-[42%] h-[420px] w-[420px] rounded-full bg-fuchsia-500/10 blur-[120px]" />
      </div>

      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-surface-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <a href="#top" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-surface-950 shadow-lg shadow-cyan-500/25">
              <Cpu className="h-4 w-4 stroke-[2.5]" />
            </div>
            <span className="text-sm font-bold tracking-tight text-white">IRLens</span>
          </a>

          <nav className="hidden items-center gap-7 text-xs font-medium text-slate-400 md:flex">
            <a href="#pipeline" className="transition hover:text-white">
              Pipeline
            </a>
            <a href="#benchmarks" className="transition hover:text-white">
              Benchmarks
            </a>
            <a href="#presets" className="transition hover:text-white">
              Presets
            </a>
            <a href="#architecture" className="transition hover:text-white">
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="https://github.com/amanmaurya92/irlens"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:text-white sm:inline-flex"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>
            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="group inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-surface-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110"
            >
              Open Playground
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 text-center sm:pt-28">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3.5 py-1 font-mono text-[11px] font-medium text-cyan-200 backdrop-blur"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            LLVM 19.1.4 · ClangIR (CIR) · x86-64 &amp; AArch64
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-6 max-w-4xl text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            See every instruction{" "}
            <span className="gradient-text">your compiler thinks.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg"
          >
            A browser-based compiler workbench where C/C++20 lowers through{" "}
            <span className="text-slate-200">ClangIR</span>,{" "}
            <span className="text-slate-200">LLVM IR</span>, and{" "}
            <span className="text-slate-200">native assembly</span> — with custom LLVM pass diffs,
            interactive CFGs, and bidirectional <code className="font-mono text-cyan-300">!dbg</code>{" "}
            highlighting.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3 text-sm font-semibold text-surface-950 shadow-xl shadow-cyan-500/25 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99]"
            >
              Launch Playground
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <a
              href="#benchmarks"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-slate-200 backdrop-blur transition hover:border-white/30 hover:bg-white/[0.08]"
            >
              Explore Benchmarks
            </a>
          </motion.div>

          {/* Key Stats Ribbon */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="mx-auto mt-12 flex max-w-2xl flex-wrap items-center justify-center gap-x-10 gap-y-4 border-y border-white/[0.06] py-4 font-mono text-xs text-slate-400"
          >
            <div>
              <span className="text-base font-bold text-white">96</span>{" "}
              <span>real clang snapshots</span>
            </div>
            <div>
              <span className="text-base font-bold text-emerald-300">-87.1%</span>{" "}
              <span>peak IR reduction</span>
            </div>
            <div>
              <span className="text-base font-bold text-cyan-300">0.24 ms</span>{" "}
              <span>LRU cache p50</span>
            </div>
          </motion.div>

          {/* Interactive Floating Compiler Preview */}
          <HeroPreview onLaunchPreset={(id) => onOpenPlayground(id)} />
        </section>

        {/* 4-Stage Pipeline */}
        <PipelineSection />

        {/* Bento Features & Real Benchmarks */}
        <BentoFeatures />

        {/* Preset Microbenchmark Gallery */}
        <section id="presets" className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
                <Sparkles className="h-3 w-3" /> Interactive Microbenchmarks
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Jump straight into a real pass.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
            >
              Browse all in playground <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRESETS.map((preset) => {
              const o0 =
                presetBundle.compiled[preset.id]?.x86_64?.["-O0|simple-opt"]?.passStats
                  .instructionsAfter ?? 0;
              const o2 =
                presetBundle.compiled[preset.id]?.x86_64?.["-O2|simple-opt"]?.passStats
                  .instructionsAfter ?? 0;
              const delta = o0 > 0 ? Math.round(((o0 - o2) / o0) * 100) : 0;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onOpenPlayground(preset.id)}
                  className="text-left"
                >
                  <SpotlightCard className="group flex h-full flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-cyan-300">
                          {preset.category}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            delta > 0 ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {delta > 0 ? `-${delta}% insts` : "SIMD expanded"}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-white transition group-hover:text-cyan-200">
                        {preset.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {preset.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[11px]">
                      <span className="text-slate-500">
                        {o0} → {o2} insts (-O2)
                      </span>
                      <span className="inline-flex items-center gap-1 text-cyan-300 opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100">
                        Open <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </SpotlightCard>
                </button>
              );
            })}
          </div>
        </section>

        {/* Architecture & Local Run Strip */}
        <section id="architecture" className="mx-auto max-w-6xl px-6 pb-24 pt-8">
          <SpotlightCard className="p-6 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  Full-Stack Systems Architecture
                </span>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  Static on GitHub Pages. Sandboxed locally in one command.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  Spin up the full C++20/LLVM engine, custom pass plugin, and bounded Node.js/TypeScript worker pool with read-only containers and strict flag allowlisting.
                </p>

                <div className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060910] px-4 py-3 font-mono text-xs text-emerald-300">
                  <span className="flex items-center gap-2 truncate">
                    <Terminal className="h-4 w-4 shrink-0 text-slate-500" />
                    {DOCKER_CMD}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-white/[0.12]"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    icon: Code2,
                    color: "text-cyan-300",
                    title: "Frontend · React + Monaco + Framer Motion",
                    desc: "Dual-mode engine: instant Clang 19 snapshots on Pages, live HTTP compile API locally.",
                  },
                  {
                    icon: Server,
                    color: "text-emerald-300",
                    title: "API Gateway · Node.js / TypeScript",
                    desc: "SHA-256 LRU cache, bounded FIFO worker pool, strict allowlists, 64 KB input cap.",
                  },
                  {
                    icon: ShieldCheck,
                    color: "text-violet-300",
                    title: "Compile Worker · C++20 / LLVM 18+",
                    desc: "Direct execFile invocation, non-root read-only container, InstStats & SimpleOpt plugins.",
                  },
                ].map((tier) => {
                  const Icon = tier.icon;
                  return (
                    <div
                      key={tier.title}
                      className="flex items-start gap-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
                    >
                      <div className={`mt-0.5 rounded-lg bg-white/[0.05] p-2 ${tier.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{tier.title}</div>
                        <div className="mt-0.5 text-xs text-slate-400">{tier.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </SpotlightCard>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-surface-950/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <span>
              <strong className="text-slate-300">IRLens</strong> · Built by Aman Maurya
            </span>
          </div>

          <div className="flex items-center gap-5">
            <a
              href="https://github.com/amanmaurya92/irlens"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-slate-200"
            >
              Source on GitHub
            </a>
            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="inline-flex items-center gap-1 font-medium text-cyan-300 transition hover:text-cyan-200"
            >
              Launch Playground <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
