import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Sharp, flat neo-brutalist card with scroll-triggered reveal
 * and crisp hard-offset hover shift (0px corners, zero gradients).
 */
export function SpotlightCard({ children, className = "", delay = 0 }: SpotlightCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`border border-[#111318]/25 bg-white transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[#111318] hover:shadow-[4px_4px_0px_0px_#111318] dark:border-[#2b3546] dark:bg-[#0f1218] dark:hover:border-cyan-400 dark:hover:shadow-[4px_4px_0px_0px_#22d3ee] ${className}`}
    >
      {children}
    </motion.div>
  );
}
