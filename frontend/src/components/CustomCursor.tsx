import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

interface CustomCursorProps {
  theme: "light" | "dark";
}

/**
 * Precision spring-physics square crosshair cursor for desktop pointers.
 * Adapts to light/dark theme, expands on interactive elements, and displays subtle coordinates.
 */
export function CustomCursor({ theme }: CustomCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [clicking, setClicking] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.4 });

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setCoords({ x: Math.round(e.clientX), y: Math.round(e.clientY) });
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (target?.closest("a, button, select, input, textarea, [data-cursor='interactive']")) {
        setHovering(true);
      } else {
        setHovering(false);
      }
    };

    const onDown = () => setClicking(true);
    const onUp = () => setClicking(false);
    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [mouseX, mouseY]);

  if (!enabled || !visible) return null;

  const isDark = theme === "dark";
  const borderColor = hovering
    ? isDark
      ? "#22d3ee"
      : "#0e7490"
    : isDark
      ? "rgba(241, 245, 249, 0.55)"
      : "rgba(17, 19, 24, 0.48)";
  const dotColor = isDark ? "#22d3ee" : "#0e7490";

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] hidden md:block">
      {/* Outer sharp square frame */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          width: hovering ? 42 : 24,
          height: hovering ? 42 : 24,
          scale: clicking ? 0.85 : 1,
          borderColor,
        }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="fixed left-0 top-0 border"
      />
      {/* Precision center dot */}
      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          translateX: "-50%",
          translateY: "-50%",
          backgroundColor: dotColor,
        }}
        animate={{
          scale: hovering ? 0.65 : clicking ? 1.5 : 1,
        }}
        transition={{ duration: 0.12 }}
        className="fixed left-0 top-0 h-1.5 w-1.5"
      />
      {/* Subtle coordinate readout */}
      <motion.span
        style={{
          x: ringX,
          y: ringY,
        }}
        animate={{ opacity: hovering ? 0 : 0.6 }}
        transition={{ duration: 0.15 }}
        className="fixed left-4 top-3 font-mono text-[9px] tracking-tight text-[#111318] dark:text-slate-300"
      >
        {coords.x},{coords.y}
      </motion.span>
    </div>
  );
}
