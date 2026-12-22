import { useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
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
  Sun,
  Moon,
} from "lucide-react";
import { PRESETS, presetBundle } from "../../services/demoEngine";
import { AnimatedMetric } from "./AnimatedMetric";
import { BentoFeatures } from "./BentoFeatures";
import { HeroPreview } from "./HeroPreview";
import { PassTicker } from "./PassTicker";
import { PipelineSection } from "./PipelineSection";
import { SectionIndexRail } from "./SectionIndexRail";
import { SpotlightCard } from "./SpotlightCard";

interface LandingPageProps {
  onOpenPlayground: (presetId?: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

const DOCKER_CMD = "docker compose up --build";

export function LandingPage({ onOpenPlayground, theme, onToggleTheme }: LandingPageProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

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
    <div className="relative min-h-screen overflow-x-clip bg-[#f6f6f3] text-[#111318] transition-colors duration-200 dark:bg-[#090b0f] dark:text-slate-100">
      {/* Scroll progress indicator bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#0e7490] dark:bg-cyan-400"
      />

      {/* Crisp architectural line grid background */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-arch-grid opacity-80" />

      {/* Experimental Scroll-Spy Section Index Rail */}
      <SectionIndexRail />

      {/* Sticky Flat Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#d4d4cd] bg-[#f6f6f3]/90 backdrop-blur-md dark:border-[#262e3d] dark:bg-[#090b0f]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <a href="#top" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center bg-[#111318] text-white dark:bg-cyan-400 dark:text-[#090b0f]">
              <Cpu className="h-4 w-4 stroke-[2.2]" />
            </div>
            <span className="text-sm font-bold tracking-tight text-[#111318] dark:text-white">
              IRLens
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-xs font-medium text-neutral-600 dark:text-slate-400 md:flex">
            <a href="#pipeline" className="transition hover:text-[#111318] dark:hover:text-white">
              Pipeline
            </a>
            <a href="#benchmarks" className="transition hover:text-[#111318] dark:hover:text-white">
              Benchmarks
            </a>
            <a href="#presets" className="transition hover:text-[#111318] dark:hover:text-white">
              Presets
            </a>
            <a href="#architecture" className="transition hover:text-[#111318] dark:hover:text-white">
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              aria-label="Toggle color theme"
              className="inline-flex h-8 w-8 items-center justify-center border border-[#d4d4cd] bg-white text-[#111318] transition hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-200 dark:hover:border-cyan-400"
            >
              {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>

            <a
              href="https://github.com/amanmaurya92/irlens"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 border border-[#d4d4cd] bg-white px-3 py-1.5 text-xs font-medium text-[#111318] transition hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-200 dark:hover:border-cyan-400 sm:inline-flex"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>

            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="group inline-flex items-center gap-1.5 bg-[#111318] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0e7490] dark:bg-cyan-400 dark:text-[#090b0f] dark:hover:bg-cyan-300"
            >
              Open Playground
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 text-center sm:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 border border-[#d4d4cd] bg-white px-3.5 py-1 font-mono text-[11px] font-medium text-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-300"
          >
            <span className="h-1.5 w-1.5 bg-[#047857] dark:bg-emerald-400" />
            LLVM 19.1.4 · ClangIR (CIR) · x86-64 &amp; AArch64
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-6 max-w-4xl text-balance text-4xl font-bold leading-[1.06] tracking-tight text-[#111318] dark:text-white sm:text-6xl lg:text-7xl"
          >
            See every instruction{" "}
            <span className="inline-block bg-[#111318] px-3 py-0.5 text-white dark:bg-cyan-400 dark:text-[#090b0f]">
              your compiler thinks.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-neutral-600 dark:text-slate-400 sm:text-lg"
          >
            A browser-based compiler workbench where C/C++20 lowers through{" "}
            <span className="font-medium text-[#111318] dark:text-slate-200">ClangIR</span>,{" "}
            <span className="font-medium text-[#111318] dark:text-slate-200">LLVM IR</span>, and{" "}
            <span className="font-medium text-[#111318] dark:text-slate-200">native assembly</span> — with custom LLVM pass diffs,
            interactive CFGs, and bidirectional{" "}
            <code className="font-mono text-[#0e7490] dark:text-cyan-300">!dbg</code> highlighting.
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
              className="group inline-flex items-center gap-2 bg-[#111318] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0e7490] dark:bg-cyan-400 dark:text-[#090b0f] dark:hover:bg-cyan-300"
            >
              Launch Playground
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <a
              href="#benchmarks"
              className="inline-flex items-center gap-2 border border-[#111318] bg-white px-6 py-3 text-sm font-medium text-[#111318] transition hover:bg-[#ecece7] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-200 dark:hover:border-cyan-400"
            >
              Explore Benchmarks
            </a>
          </motion.div>

          {/* Key Stats Ribbon with Scroll Count-Up */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.55, delay: 0.3 }}
            className="mx-auto mt-12 flex max-w-2xl flex-wrap items-center justify-center gap-x-10 gap-y-4 border-y border-[#111318]/25 bg-white px-6 py-4 font-mono text-xs text-neutral-600 dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-400"
          >
            <div>
              <AnimatedMetric
                value={96}
                className="text-base font-bold text-[#111318] dark:text-white"
              />{" "}
              <span>real clang snapshots</span>
            </div>
            <div>
              <AnimatedMetric
                value={87.1}
                decimals={1}
                prefix="-"
                suffix="%"
                className="text-base font-bold text-[#047857] dark:text-emerald-300"
              />{" "}
              <span>peak IR reduction</span>
            </div>
            <div>
              <AnimatedMetric
                value={0.24}
                decimals={2}
                suffix=" ms"
                className="text-base font-bold text-[#0e7490] dark:text-cyan-300"
              />{" "}
              <span>LRU cache p50</span>
            </div>
          </motion.div>

          {/* Interactive Floating Compiler Preview with Scroll Parallax */}
          <HeroPreview onLaunchPreset={(id) => onOpenPlayground(id)} />
        </section>

        {/* Scroll-linked LLVM Pass Ticker */}
        <PassTicker />

        {/* 4-Stage Pipeline */}
        <PipelineSection />

        {/* Bento Features & Real Benchmarks */}
        <BentoFeatures />

        {/* Preset Microbenchmark Gallery */}
        <section id="presets" className="mx-auto max-w-6xl px-6 py-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="mb-10 flex flex-wrap items-end justify-between gap-4"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 border border-[#d4d4cd] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:text-slate-300">
                <Sparkles className="h-3 w-3 text-[#047857] dark:text-emerald-400" /> Interactive Microbenchmarks
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#111318] dark:text-white sm:text-4xl">
                Jump straight into a real pass.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0e7490] transition hover:underline dark:text-cyan-300"
            >
              Browse all in playground <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRESETS.map((preset, idx) => {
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
                  <SpotlightCard delay={idx * 0.04} className="group flex h-full flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="border border-[#d4d4cd] bg-[#f6f6f3] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-cyan-300">
                          {preset.category}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            delta > 0
                              ? "text-[#047857] dark:text-emerald-300"
                              : "text-[#b45309] dark:text-amber-300"
                          }`}
                        >
                          {delta > 0 ? `-${delta}% insts` : "SIMD expanded"}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-[#111318] transition group-hover:text-[#0e7490] dark:text-white dark:group-hover:text-cyan-300">
                        {preset.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-slate-400">
                        {preset.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#ecece7] pt-3 font-mono text-[11px] dark:border-[#262e3d]">
                      <span className="text-neutral-500 dark:text-slate-500">
                        {o0} → {o2} insts (-O2)
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0e7490] transition group-hover:translate-x-0.5 dark:text-cyan-300">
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
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0e7490] dark:text-cyan-300">
                  Full-Stack Systems Architecture
                </span>
                <h2 className="mt-2 text-2xl font-bold text-[#111318] dark:text-white sm:text-3xl">
                  Static on GitHub Pages. Sandboxed locally in one command.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-slate-400">
                  Spin up the full C++20/LLVM engine, custom pass plugin, and bounded Node.js/TypeScript worker pool with read-only containers and strict flag allowlisting.
                </p>

                <div className="mt-5 flex items-center justify-between gap-2 border border-[#111318] bg-[#111318] px-4 py-3 font-mono text-xs text-white dark:border-[#262e3d] dark:bg-[#090b0f] dark:text-emerald-300">
                  <span className="flex items-center gap-2 truncate">
                    <Terminal className="h-4 w-4 shrink-0 text-neutral-400" />
                    {DOCKER_CMD}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex shrink-0 items-center gap-1 border border-white/20 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white hover:text-[#111318]"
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
                    color: "text-[#0e7490] dark:text-cyan-300",
                    title: "Frontend · React + Monaco + Framer Motion",
                    desc: "Dual-mode engine: instant Clang 19 snapshots on Pages, live HTTP compile API locally.",
                  },
                  {
                    icon: Server,
                    color: "text-[#047857] dark:text-emerald-300",
                    title: "API Gateway · Node.js / TypeScript",
                    desc: "SHA-256 LRU cache, bounded FIFO worker pool, strict allowlists, 64 KB input cap.",
                  },
                  {
                    icon: ShieldCheck,
                    color: "text-[#6d28d9] dark:text-violet-300",
                    title: "Compile Worker · C++20 / LLVM 18+",
                    desc: "Direct execFile invocation, non-root read-only container, InstStats & SimpleOpt plugins.",
                  },
                ].map((tier) => {
                  const Icon = tier.icon;
                  return (
                    <div
                      key={tier.title}
                      className="flex items-start gap-3.5 border border-[#d4d4cd] bg-[#fafaf8] p-4 dark:border-[#262e3d] dark:bg-[#151922]"
                    >
                      <div className={`mt-0.5 border border-[#d4d4cd] bg-white p-2 dark:border-[#262e3d] dark:bg-[#090b0f] ${tier.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#111318] dark:text-white">
                          {tier.title}
                        </div>
                        <div className="mt-0.5 text-xs text-neutral-600 dark:text-slate-400">
                          {tier.desc}
                        </div>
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
      <footer className="relative z-10 border-t border-[#d4d4cd] bg-white dark:border-[#262e3d] dark:bg-[#090b0f]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-neutral-500 dark:text-slate-500">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-4 w-4 text-[#0e7490] dark:text-cyan-400" />
            <span>
              <strong className="text-[#111318] dark:text-slate-200">IRLens</strong> · Built by Aman Maurya
            </span>
          </div>

          <div className="flex items-center gap-5">
            <a
              href="https://github.com/amanmaurya92/irlens"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[#111318] dark:hover:text-white"
            >
              Source on GitHub
            </a>
            <button
              type="button"
              onClick={() => onOpenPlayground()}
              className="inline-flex items-center gap-1 font-medium text-[#0e7490] transition hover:underline dark:text-cyan-300"
            >
              Launch Playground <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
