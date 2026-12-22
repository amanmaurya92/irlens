import { Sparkles } from "lucide-react";
import type { PresetDefinition } from "../types";

interface PresetPickerProps {
  presets: PresetDefinition[];
  activeId: string | null;
  onSelect: (preset: PresetDefinition) => void;
}

export function PresetPicker({ presets, activeId, onSelect }: PresetPickerProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#d4d4cd] bg-[#f6f6f3] px-4 py-1.5 dark:border-[#262e3d] dark:bg-[#0f1218]">
      <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-medium text-neutral-600 dark:text-slate-400">
        <Sparkles className="h-3 w-3 text-[#0e7490] dark:text-cyan-400" />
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
            className={`shrink-0 border px-2.5 py-0.5 text-[11px] font-medium transition ${
              isActive
                ? "border-[#111318] bg-[#111318] text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-[#090b0f]"
                : "border-[#d4d4cd] bg-white text-neutral-600 hover:border-[#111318] hover:text-[#111318] dark:border-[#262e3d] dark:bg-[#151922] dark:text-slate-400 dark:hover:border-slate-400 dark:hover:text-white"
            }`}
          >
            {preset.title}
          </button>
        );
      })}
    </div>
  );
}
