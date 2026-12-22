import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "top", num: "01", label: "TOP" },
  { id: "pipeline", num: "02", label: "PIPE" },
  { id: "benchmarks", num: "03", label: "DATA" },
  { id: "presets", num: "04", label: "LAB" },
  { id: "architecture", num: "05", label: "ARCH" },
];

/**
 * Experimental scroll-spy section index rail (Figma 2026 Trend 2).
 * Fixed vertical rail on large viewports for instant section jumping.
 */
export function SectionIndexRail() {
  const [activeId, setActiveId] = useState("top");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Section index"
      className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col border border-[#d4d4cd] bg-white/95 backdrop-blur-sm dark:border-[#262e3d] dark:bg-[#0f1218]/95 xl:flex"
    >
      {SECTIONS.map((s) => {
        const active = activeId === s.id;
        return (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`group flex items-center gap-2 border-b border-[#ecece7] px-2.5 py-2 font-mono text-[10px] transition last:border-b-0 dark:border-[#262e3d] ${
              active
                ? "bg-[#111318] font-semibold text-white dark:bg-cyan-400 dark:text-[#090b0f]"
                : "text-neutral-500 hover:bg-[#f6f6f3] hover:text-[#111318] dark:text-slate-400 dark:hover:bg-[#151922] dark:hover:text-white"
            }`}
          >
            <span>{s.num}</span>
            <span className="tracking-wider">{s.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
