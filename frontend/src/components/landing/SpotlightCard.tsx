import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Sharp, flat architectural card with scroll-triggered reveal
 * and crisp hover border shift (no rounded corners, no gradients).
 */
export function SpotlightCard({ children, className = "", delay = 0 }: SpotlightCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`border border-[#d4d4cd] bg-white transition-colors duration-200 hover:border-[#111318] dark:border-[#262e3d] dark:bg-[#0f1218] dark:hover:border-cyan-400 ${className}`}
    >
      {children}
    </motion.div>
  );
}
