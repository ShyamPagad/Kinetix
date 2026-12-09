import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { EXERCISE_MAP, EXERCISES, VARIATION_OPTIONS } from '../data/calisthenicsCatalog';
import {
  LoggedExercise,
  UserProfile,
  VariationAdjustment,
  WorkoutLog,
} from '../types/calisthenics';

interface ManualLogModalProps {
  profile: UserProfile;
  existingLog?: WorkoutLog | null;
  onSave: (log: WorkoutLog) => void;
  onClose: () => void;
}

export const ManualLogModal: React.FC<ManualLogModalProps> = ({
  profile,
  existingLog,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(existingLog?.title || 'Custom Calisthenics Session');
  const [date, setDate] = useState(existingLog?.date || new Date().toISOString().slice(0, 10));
  const [durationMinutes, setDurationMinutes] = useState(existingLog?.durationMinutes || 40);
  const [notes, setNotes] = useState(existingLog?.notes || '');
  const [wasDeload, setWasDeload] = useState(existingLog?.wasDeload || false);

  const [selectedExToAdd, setSelectedExToAdd] = useState(EXERCISES[2].id);
  const [exercises, setExercises] = useState<LoggedExercise[]>(
    existingLog?.exercises && existingLog.exercises.length > 0
      ? existingLog.exercises
      : [
          {
            exerciseId: 'push_standard',
            exerciseName: 'Standard Push-up',
            pattern: 'Push',
            ladderId: 'ladder_push_horiz',
            sets: [
              {
                setNumber: 1,
                repsOrSeconds: 12,
                metricType: 'reps',
                variation: 'Standard',
                rpe: 8,
                completed: true,
              },
              {
                setNumber: 2,
                repsOrSeconds: 12,
                metricType: 'reps',
                variation: 'Standard',
                rpe: 8,
                completed: true,
              },
            ],
          },
        ]
  );

  const addExercise = () => {
    const ex = EXERCISE_MAP[selectedExToAdd];
    if (!ex) return;
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        exerciseName: ex.name,
        pattern: ex.pattern,
        ladderId: ex.ladderId,
        sets: [
          {
            setNumber: 1,
            repsOrSeconds: Math.round((ex.targetMin + ex.targetMax) / 2),
            metricType: ex.metricType,
            variation: 'Standard',
            addedWeightKg: 0,
            rpe: 8,
            completed: true,
          },
        ],
      },
    ]);
  };

  const addSet = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setNumber: ex.sets.length + 1,
              repsOrSeconds: last?.repsOrSeconds ?? 10,
              metricType: last?.metricType ?? 'reps',
              variation: last?.variation ?? 'Standard',
              addedWeightKg: last?.addedWeightKg ?? 0,
              rpe: last?.rpe ?? 8,
              completed: true,
            },
          ],
        };
      })
    );
  };

  const removeExercise = (exIdx: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== exIdx));
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    patch: Partial<LoggedExercise['sets'][number]>
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) => (j !== setIdx ? s : { ...s, ...patch })),
            }
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allSets = exercises.flatMap((ex) => ex.sets);
    const avgRpe =
      allSets.length > 0
        ? allSets.reduce((sum, s) => sum + s.rpe, 0) / allSets.length
        : 7.5;

    onSave({
      id: existingLog?.id || `log_${Date.now()}`,
      date,
      startedAt: existingLog?.startedAt || new Date(date + 'T12:00:00').toISOString(),
      durationMinutes: Math.max(1, durationMinutes),
      title: title.trim() || 'Logged Workout',
      phaseId: existingLog?.phaseId || profile.activePhaseId,
      wasDeload,
      averageRpe: Number(avgRpe.toFixed(1)),
      exercises,
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold text-stone-900 dark:text-zinc-50">
            {existingLog ? 'Edit Workout Log' : 'Log Workout Session'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
              Session Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-3 py-2 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
              Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono-tabular min-h-[44px]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
              Duration (min)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value) || 30))}
              className="w-28 rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono-tabular min-h-[44px]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-zinc-300 mt-5 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={wasDeload}
              onChange={(e) => setWasDeload(e.target.checked)}
              className="w-4 h-4 accent-orange-600"
            />
            <span>Mark as Lighter / Deload Session</span>
          </label>
        </div>

        {/* Add Exercise Row */}
        <div className="flex gap-2">
          <select
            value={selectedExToAdd}
            onChange={(e) => setSelectedExToAdd(e.target.value)}
            className="flex-1 rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-3 py-2 text-sm min-h-[44px]"
          >
            {EXERCISES.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.pattern} — {ex.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addExercise}
            className="inline-flex items-center gap-1 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-xs font-semibold shrink-0 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {/* Logged Exercises */}
        <div className="space-y-3">
          {exercises.map((ex, exIdx) => (
            <div
              key={`${ex.exerciseId}-${exIdx}`}
              className="rounded-xl border border-stone-200 dark:border-zinc-800 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                  {ex.exerciseName}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addSet(exIdx)}
                    className="text-xs font-semibold text-orange-600 hover:underline px-2 py-1"
                  >
                    + Set
                  </button>
                  <button
                    type="button"
                    onClick={() => removeExercise(exIdx)}
                    aria-label="Remove exercise"
                    className="text-stone-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {ex.sets.map((s, sIdx) => (
                  <div
                    key={s.setNumber}
                    className="grid grid-cols-12 gap-2 items-center text-xs"
                  >
                    <span className="col-span-2 font-mono-tabular text-stone-500">
                      Set {s.setNumber}
                    </span>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        value={s.repsOrSeconds}
                        onChange={(e) =>
                          updateSetField(exIdx, sIdx, {
                            repsOrSeconds: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-2 py-1.5 font-mono-tabular text-center min-h-[38px]"
                      />
                      <span className="text-stone-400">
                        {s.metricType === 'hold' ? 's' : 'r'}
                      </span>
                    </div>
                    <select
                      value={s.variation}
                      onChange={(e) =>
                        updateSetField(exIdx, sIdx, {
                          variation: e.target.value as VariationAdjustment,
                        })
                      }
                      className="col-span-5 rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-2 py-1.5 min-h-[38px]"
                    >
                      {VARIATION_OPTIONS.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <div className="col-span-2 flex items-center gap-1">
                      <input
                        type="number"
                        min={5}
                        max={10}
                        step={0.5}
                        value={s.rpe}
                        onChange={(e) =>
                          updateSetField(exIdx, sIdx, {
                            rpe: Math.min(10, Math.max(5, Number(e.target.value) || 8)),
                          })
                        }
                        className="w-full rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-1.5 py-1.5 font-mono-tabular text-center min-h-[38px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
            Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Session observations..."
            className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 p-3 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-stone-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-orange-700 min-h-[44px]"
          >
            <Check className="w-4 h-4" />
            <span>Save Workout</span>
          </button>
        </div>
      </form>
    </div>
  );
};
