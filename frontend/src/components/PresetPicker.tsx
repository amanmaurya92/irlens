import { Sparkles } from "lucide-react";
import type { PresetDefinition } from "../types";

interface PresetPickerProps {
  presets: PresetDefinition[];
  activeId: string | null;
  onSelect: (preset: PresetDefinition) => void;
}

export function PresetPicker({ presets, activeId, onSelect }: PresetPickerProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto border-b border-surface-700 bg-surface-900/60 px-4 py-1.5">
      <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-medium text-slate-400">
        <Sparkles className="h-3 w-3 text-cyan-400" />
        Presets:
      </span>
      {presets.map((preset) => {
        const isActive = activeId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset)}
            title={preset.description}
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
              isActive
                ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                : "border-surface-700 bg-surface-850 text-slate-400 hover:border-slate-500 hover:text-slate-200"
            }`}
          >
            {preset.title}
          </button>
        );
      })}
    </div>
  );
}
