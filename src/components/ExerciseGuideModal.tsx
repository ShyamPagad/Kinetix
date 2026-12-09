import React from 'react';
import { X } from 'lucide-react';
import { EQUIPMENT_LABELS, LADDER_MAP } from '../data/calisthenicsCatalog';
import { Exercise } from '../types/calisthenics';

interface ExerciseGuideModalProps {
  exercise: Exercise;
  onClose: () => void;
}

/**
 * Mobile-friendly bottom sheet / desktop modal presenting step-by-step execution
 * instructions, form cues, target muscles, and scaling notes for any exercise.
 */
export const ExerciseGuideModal: React.FC<ExerciseGuideModalProps> = ({
  exercise,
  onClose,
}) => {
  const ladder = LADDER_MAP[exercise.ladderId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 shadow-2xl space-y-5 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-stone-300 dark:bg-zinc-700 rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-stone-500 dark:text-zinc-400">
              {exercise.pattern} · {exercise.tier}
              {ladder ? ` · Step ${exercise.stepIndex + 1} of ${ladder.exerciseIds.length}` : ''}
            </div>
            <h3 className="text-xl font-bold text-stone-900 dark:text-zinc-50 mt-0.5">
              {exercise.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise guide"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-3">
            <div className="text-[11px] text-stone-500 dark:text-zinc-400">Target</div>
            <div className="font-mono-tabular text-sm font-bold text-stone-900 dark:text-zinc-100 mt-0.5">
              {exercise.defaultSets} × {exercise.targetMin}–{exercise.targetMax}
              {exercise.metricType === 'hold' ? 's' : ''}
            </div>
          </div>
          <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-3">
            <div className="text-[11px] text-stone-500 dark:text-zinc-400">Rest</div>
            <div className="font-mono-tabular text-sm font-bold text-stone-900 dark:text-zinc-100 mt-0.5">
              {exercise.restSeconds}s
            </div>
          </div>
          <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-3">
            <div className="text-[11px] text-stone-500 dark:text-zinc-400">Equipment</div>
            <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100 mt-0.5 truncate">
              {exercise.requiredEquipment.length === 0
                ? 'Bodyweight'
                : exercise.requiredEquipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}
            </div>
          </div>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <h4 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 mb-2">
              How to Perform (Step-by-Step)
            </h4>
            <ol className="space-y-2.5">
              {exercise.instructions.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-stone-800 dark:text-zinc-200">
                  <span className="w-5 h-5 rounded-md bg-orange-600 text-white font-mono-tabular text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{stepText}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 p-3.5 space-y-1.5">
            <h4 className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
              Form Cues · {exercise.targetMuscles.join(', ')}
            </h4>
            <ul className="space-y-1 text-xs text-stone-700 dark:text-zinc-300 list-disc list-inside leading-relaxed">
              {exercise.formCues.map((cue, idx) => (
                <li key={idx}>{cue}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 p-3.5">
            <div className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Leverage & Scaling Note
            </div>
            <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1">
              {exercise.leverageNotes}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-2.5 text-xs font-semibold min-h-[44px]"
        >
          Done
        </button>
      </div>
    </div>
  );
};
