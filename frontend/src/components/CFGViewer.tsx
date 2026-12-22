import { useMemo, useState } from "react";
import type { CFGFunction } from "../types";

interface CFGViewerProps {
  functions: CFGFunction[];
  theme?: "light" | "dark";
}

interface NodePos {
  id: string;
  label: string;
  instructions: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  level: number;
}

const NODE_W = 260;
const LINE_H = 16;
const HEADER_H = 26;
const PAD_X = 48;
const PAD_Y = 56;

export function CFGViewer({ functions, theme = "light" }: CFGViewerProps) {
  const [selectedFnIdx, setSelectedFnIdx] = useState(0);
  const [activeBlock, setActiveBlock] = useState<string | null>(null);
  const isDark = theme === "dark";

  const fn = functions[selectedFnIdx] ?? functions[0];

  const layout = useMemo(() => {
    if (!fn || fn.blocks.length === 0) {
      return { nodes: [] as NodePos[], edges: [] as { from: NodePos; to: NodePos }[], w: 400, h: 200 };
    }

    const blockMap = new Map(fn.blocks.map((b) => [b.id, b]));
    const levels = new Map<string, number>();
    const queue: string[] = [fn.blocks[0].id];
    levels.set(fn.blocks[0].id, 0);

    while (queue.length > 0) {
      const id = queue.shift()!;
      const lvl = levels.get(id) ?? 0;
      const b = blockMap.get(id);
      if (!b) continue;
      for (const succ of b.successors) {
        if (!levels.has(succ) && blockMap.has(succ)) {
          levels.set(succ, lvl + 1);
          queue.push(succ);
        }
      }
    }

    let maxLvl = Math.max(0, ...Array.from(levels.values()));
    for (const b of fn.blocks) {
      if (!levels.has(b.id)) {
        levels.set(b.id, ++maxLvl);
      }
    }

    const byLevel = new Map<number, typeof fn.blocks>();
    for (const b of fn.blocks) {
      const l = levels.get(b.id) ?? 0;
      if (!byLevel.has(l)) byLevel.set(l, []);
      byLevel.get(l)!.push(b);
    }

    const sortedLevels = Array.from(byLevel.keys()).sort((a, b) => a - b);
    const maxCols = Math.max(1, ...sortedLevels.map((l) => byLevel.get(l)!.length));
    const totalW = Math.max(600, maxCols * NODE_W + (maxCols + 1) * PAD_X);

    const nodes: NodePos[] = [];
    const nodeById = new Map<string, NodePos>();
    let curY = 28;

    for (const l of sortedLevels) {
      const row = byLevel.get(l)!;
      const rowW = row.length * NODE_W + (row.length - 1) * PAD_X;
      const startX = (totalW - rowW) / 2;
      let maxH = 0;

      row.forEach((b, idx) => {
        const shown = b.instructions.slice(0, 6);
        const height = HEADER_H + Math.max(1, shown.length) * LINE_H + 14;
        maxH = Math.max(maxH, height);
        const node: NodePos = {
          id: b.id,
          label: b.label,
          instructions: shown,
          x: startX + idx * (NODE_W + PAD_X),
          y: curY,
          width: NODE_W,
          height,
          level: l,
        };
        nodes.push(node);
        nodeById.set(b.id, node);
      });

      curY += maxH + PAD_Y;
    }

    const edges: { from: NodePos; to: NodePos }[] = [];
    for (const b of fn.blocks) {
      const from = nodeById.get(b.id);
      if (!from) continue;
      for (const succ of b.successors) {
        const to = nodeById.get(succ);
        if (to) edges.push({ from, to });
      }
    }

    return { nodes, edges, w: totalW, h: curY + 20 };
  }, [fn]);

  if (!fn) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-neutral-500 dark:text-slate-400">
        No functions found in LLVM IR to render a CFG.
      </div>
    );
  }

  const edgeColor = isDark ? "#38bdf8" : "#0e7490";
  const loopColor = isDark ? "#f59e0b" : "#b45309";

  return (
    <div className="flex h-full flex-col bg-[#fafaf8] dark:bg-[#090b0f]">
      <div className="flex items-center justify-between border-b border-[#d4d4cd] bg-[#f6f6f3] px-3 py-1.5 text-xs dark:border-[#262e3d] dark:bg-[#0f1218]">
        <div className="flex items-center gap-2">
          <span className="text-neutral-600 dark:text-slate-400">Function:</span>
          {functions.length > 1 ? (
            <select
              value={selectedFnIdx}
              onChange={(e) => setSelectedFnIdx(Number(e.target.value))}
              className="border border-[#d4d4cd] bg-white px-2 py-0.5 font-mono text-xs text-[#0e7490] dark:border-[#262e3d] dark:bg-[#151922] dark:text-cyan-300"
            >
              {functions.map((f, idx) => (
                <option key={f.name} value={idx}>
                  @{f.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="font-mono text-[#0e7490] dark:text-cyan-300">@{fn.name}</span>
          )}
        </div>
        <span className="text-[11px] text-neutral-500 dark:text-slate-500">
          {fn.blocks.length} basic block{fn.blocks.length === 1 ? "" : "s"} · {layout.edges.length} edge
          {layout.edges.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-4">
        <svg
          width={layout.w}
          height={layout.h}
          viewBox={`0 0 ${layout.w} ${layout.h}`}
          className="mx-auto block"
        >
          <defs>
            <marker
              id="cfg-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L8,3 z" fill={edgeColor} />
            </marker>
            <marker
              id="cfg-arrow-loop"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L8,3 z" fill={loopColor} />
            </marker>
          </defs>

          {/* Edges */}
          {layout.edges.map((e, i) => {
            const isBackEdge = e.to.y <= e.from.y;
            if (isBackEdge) {
              const x1 = e.from.x + e.from.width;
              const y1 = e.from.y + e.from.height / 2;
              const x2 = e.to.x + e.to.width;
              const y2 = e.to.y + HEADER_H / 2;
              const bulge = Math.max(x1, x2) + 46;
              return (
                <path
                  key={`${e.from.id}-${e.to.id}-${i}`}
                  d={`M ${x1} ${y1} C ${bulge} ${y1}, ${bulge} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={loopColor}
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  markerEnd="url(#cfg-arrow-loop)"
                  opacity={0.9}
                />
              );
            }
            const x1 = e.from.x + e.from.width / 2;
            const y1 = e.from.y + e.from.height;
            const x2 = e.to.x + e.to.width / 2;
            const y2 = e.to.y;
            const midY = (y1 + y2) / 2;
            return (
              <path
                key={`${e.from.id}-${e.to.id}-${i}`}
                d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                fill="none"
                stroke={edgeColor}
                strokeWidth="1.6"
                markerEnd="url(#cfg-arrow)"
                opacity={0.85}
              />
            );
          })}

          {/* Sharp Nodes (0px radius) */}
          {layout.nodes.map((node) => {
            const selected = activeBlock === node.id;
            const nodeBg = isDark ? "#0f1218" : "#ffffff";
            const nodeBorder = selected
              ? isDark
                ? "#22d3ee"
                : "#0e7490"
              : isDark
                ? "#262e3d"
                : "#bdbdb4";
            const headerBg = selected
              ? isDark
                ? "#083344"
                : "#e0f2fe"
              : isDark
                ? "#151922"
                : "#f0f0eb";
            const labelColor = isDark ? "#67e8f9" : "#0e7490";
            const instColor = isDark ? "#cbd5e1" : "#1f2937";

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer"
                onClick={() => setActiveBlock(selected ? null : node.id)}
              >
                <rect
                  width={node.width}
                  height={node.height}
                  rx={0}
                  fill={nodeBg}
                  stroke={nodeBorder}
                  strokeWidth={selected ? 2 : 1.2}
                />
                <rect
                  width={node.width}
                  height={HEADER_H}
                  rx={0}
                  fill={headerBg}
                  stroke={nodeBorder}
                  strokeWidth={1}
                />
                <text
                  x={10}
                  y={17}
                  fill={labelColor}
                  className="font-mono text-[11px] font-semibold"
                >
                  %{node.label}:
                </text>
                {node.instructions.map((inst, idx) => (
                  <text
                    key={idx}
                    x={10}
                    y={HEADER_H + 14 + idx * LINE_H}
                    fill={instColor}
                    className="font-mono text-[10px]"
                  >
                    {inst.length > 36 ? `${inst.slice(0, 35)}…` : inst}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
