import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const PASSES = [
  "clangir-lowering",
  "mem2reg",
  "sroa",
  "instcombine",
  "simplifycfg",
  "gvn",
  "licm",
  "loop-vectorize",
  "irlens-simple-opt",
  "irlens-inst-stats",
  "adce",
  "isel-x86-64",
  "isel-aarch64",
];

/**
 * Scroll-linked horizontal LLVM pass pipeline ticker.
 */
export function PassTicker() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-18%"]);

  return (
    <div
      ref={ref}
      className="relative overflow-hidden border-y border-[#d4d4cd] bg-white py-3.5 dark:border-[#262e3d] dark:bg-[#0f1218]"
    >
      <motion.div
        style={{ x }}
        className="flex w-max items-center gap-6 whitespace-nowrap px-6 font-mono text-xs font-medium uppercase tracking-widest text-neutral-500 dark:text-slate-400"
      >
        {[...PASSES, ...PASSES].map((pass, idx) => (
          <span key={`${pass}-${idx}`} className="inline-flex items-center gap-6">
            <span
              className={
                pass.startsWith("irlens-")
                  ? "font-semibold text-[#0e7490] dark:text-cyan-300"
                  : ""
              }
            >
              {pass}
            </span>
            <span className="h-1.5 w-1.5 bg-[#d4d4cd] dark:bg-[#262e3d]" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}
