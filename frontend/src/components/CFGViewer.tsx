import { useMemo, useState } from "react";
import type { CFGFunction } from "../types";

interface CFGViewerProps {
  functions: CFGFunction[];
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

export function CFGViewer({ functions }: CFGViewerProps) {
  const [selectedFnIdx, setSelectedFnIdx] = useState(0);
  const [activeBlock, setActiveBlock] = useState<string | null>(null);

  const fn = functions[selectedFnIdx] ?? functions[0];

  const layout = useMemo(() => {
    if (!fn || fn.blocks.length === 0) {
      return { nodes: [] as NodePos[], edges: [] as { from: NodePos; to: NodePos }[], w: 400, h: 200 };
    }

    // BFS level assignment from entry block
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

    // Unreachable blocks get placed after deepest reachable level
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
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        No functions found in LLVM IR to render a CFG.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-surface-950">
      <div className="flex items-center justify-between border-b border-surface-700 bg-surface-900/70 px-3 py-1.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Function:</span>
          {functions.length > 1 ? (
            <select
              value={selectedFnIdx}
              onChange={(e) => setSelectedFnIdx(Number(e.target.value))}
              className="rounded border border-surface-700 bg-surface-850 px-2 py-0.5 font-mono text-xs text-cyan-300"
            >
              {functions.map((f, idx) => (
                <option key={f.name} value={idx}>
                  @{f.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="font-mono text-cyan-300">@{fn.name}</span>
          )}
        </div>
        <span className="text-[11px] text-slate-500">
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
              <path d="M0,0 L0,6 L8,3 z" fill="#38bdf8" />
            </marker>
            <marker
              id="cfg-arrow-loop"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L8,3 z" fill="#f59e0b" />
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
                  stroke="#f59e0b"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  markerEnd="url(#cfg-arrow-loop)"
                  opacity={0.85}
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
                stroke="#38bdf8"
                strokeWidth="1.6"
                markerEnd="url(#cfg-arrow)"
                opacity={0.75}
              />
            );
          })}

          {/* Nodes */}
          {layout.nodes.map((node) => {
            const selected = activeBlock === node.id;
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
                  rx={8}
                  fill="#0f172a"
                  stroke={selected ? "#22d3ee" : "#243247"}
                  strokeWidth={selected ? 2 : 1.2}
                />
                <rect
                  width={node.width}
                  height={HEADER_H}
                  rx={8}
                  fill={selected ? "#083344" : "#162033"}
                />
                <rect
                  y={HEADER_H - 8}
                  width={node.width}
                  height={8}
                  fill={selected ? "#083344" : "#162033"}
                />
                <text
                  x={10}
                  y={17}
                  className="fill-cyan-300 font-mono text-[11px] font-semibold"
                >
                  %{node.label}:
                </text>
                {node.instructions.map((inst, idx) => (
                  <text
                    key={idx}
                    x={10}
                    y={HEADER_H + 14 + idx * LINE_H}
                    className="fill-slate-300 font-mono text-[10px]"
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
