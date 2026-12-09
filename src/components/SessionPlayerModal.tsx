import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Info,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';
import {
  EXERCISE_MAP,
  LADDER_MAP,
  VARIATION_OPTIONS,
} from '../data/calisthenicsCatalog';
import {
  LoggedExercise,
  LoggedSet,
  UserProfile,
  VariationAdjustment,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/calisthenics';

interface SessionPlayerModalProps {
  profile: UserProfile;
  template: WorkoutTemplate;
  onFinishSession: (log: WorkoutLog) => void;
  onClose: () => void;
}

function playBeep(freq = 880, durationMs = 180) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Audio unavailable
  }
}

export const SessionPlayerModal: React.FC<SessionPlayerModalProps> = ({
  profile,
  template,
  onFinishSession,
  onClose,
}) => {
  const startTimeRef = useRef<number>(Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  // Active exercises state (editable if user regresses/progresses mid-workout)
  const [exercises, setExercises] = useState<LoggedExercise[]>(() =>
    template.exercises.map((item) => {
      const ex = EXERCISE_MAP[item.exerciseId];
      const defaultTarget = Math.round((item.targetMin + item.targetMax) / 2);
      return {
        exerciseId: item.exerciseId,
        exerciseName: ex?.name ?? item.exerciseId,
        pattern: ex?.pattern ?? 'Push',
        ladderId: item.ladderId,
        sets: Array.from({ length: item.sets }, (_, i) => ({
          setNumber: i + 1,
          repsOrSeconds: defaultTarget,
          metricType: item.metricType,
          variation: 'Standard',
          addedWeightKg: 0,
          rpe: template.isDeload ? 6.5 : 8.0,
          completed: false,
        })),
      };
    })
  );

  const [activeExIdx, setActiveExIdx] = useState(0);
  const [notes, setNotes] = useState('');
  const [showCues, setShowCues] = useState(true);

  // Rest timer state
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState<number>(90);

  // Hold timer state (for isometric sets)
  const [holdActiveSetIdx, setHoldActiveSetIdx] = useState<number | null>(null);
  const [holdElapsed, setHoldElapsed] = useState(0);

  // Session stopwatch
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Rest countdown
  useEffect(() => {
    if (restRemaining === null) return;
    if (restRemaining <= 0) {
      playBeep(987, 250);
      setRestRemaining(null);
      return;
    }
    const id = window.setTimeout(() => {
      setRestRemaining((r) => (r !== null ? r - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [restRemaining]);

  // Isometric hold timer
  useEffect(() => {
    if (holdActiveSetIdx === null) return;
    const id = window.setInterval(() => {
      setHoldElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [holdActiveSetIdx]);

  const currentLoggedEx = exercises[activeExIdx];
  const currentCatalogEx = EXERCISE_MAP[currentLoggedEx?.exerciseId];
  const currentLadder = currentCatalogEx ? LADDER_MAP[currentCatalogEx.ladderId] : null;
  const currentPrescribed = template.exercises[activeExIdx];

  const completedSetsCount = useMemo(
    () => exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0),
    [exercises]
  );
  const totalSetsCount = useMemo(
    () => exercises.reduce((sum, ex) => sum + ex.sets.length, 0),
    [exercises]
  );

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<LoggedSet>) => {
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

  const toggleSetComplete = (exIdx: number, setIdx: number) => {
    const setObj = exercises[exIdx].sets[setIdx];
    const nextDone = !setObj.completed;
    updateSet(exIdx, setIdx, { completed: nextDone });

    if (nextDone) {
      playBeep(660, 110);
      const restSec = currentPrescribed?.restSeconds ?? currentCatalogEx?.restSeconds ?? 90;
      setRestTotal(restSec);
      setRestRemaining(restSec);
    }
  };

  const addSetToExercise = (exIdx: number) => {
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
              repsOrSeconds: last?.repsOrSeconds ?? 8,
              metricType: last?.metricType ?? 'reps',
              variation: last?.variation ?? 'Standard',
              addedWeightKg: last?.addedWeightKg ?? 0,
              rpe: last?.rpe ?? 8,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const swapLadderStep = (direction: -1 | 1) => {
    if (!currentLadder || !currentCatalogEx) return;
    const nextStep = currentCatalogEx.stepIndex + direction;
    if (nextStep < 0 || nextStep >= currentLadder.exerciseIds.length) return;
    const newEx = EXERCISE_MAP[currentLadder.exerciseIds[nextStep]];
    if (!newEx) return;

    const mid = Math.round((newEx.targetMin + newEx.targetMax) / 2);
    setExercises((prev) =>
      prev.map((ex, idx) =>
        idx !== activeExIdx
          ? ex
          : {
              ...ex,
              exerciseId: newEx.id,
              exerciseName: newEx.name,
              pattern: newEx.pattern,
              sets: ex.sets.map((s) => ({
                ...s,
                metricType: newEx.metricType,
                repsOrSeconds: s.completed ? s.repsOrSeconds : mid,
              })),
            }
      )
    );
  };

  const stopAndApplyHoldTimer = (setIdx: number) => {
    if (holdActiveSetIdx === setIdx) {
      updateSet(activeExIdx, setIdx, { repsOrSeconds: Math.max(1, holdElapsed) });
      setHoldActiveSetIdx(null);
      setHoldElapsed(0);
    } else {
      setHoldElapsed(0);
      setHoldActiveSetIdx(setIdx);
    }
  };

  const handleFinish = () => {
    const completedSets = exercises.flatMap((e) => e.sets.filter((s) => s.completed));
    const avgRpe =
      completedSets.length > 0
        ? completedSets.reduce((sum, s) => sum + s.rpe, 0) / completedSets.length
        : 7.5;

    const log: WorkoutLog = {
      id: `log_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      startedAt: new Date(startTimeRef.current).toISOString(),
      durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
      title: template.title,
      phaseId: profile.activePhaseId,
      wasDeload: Boolean(template.isDeload),
      averageRpe: Number(avgRpe.toFixed(1)),
      exercises: exercises.filter((e) => e.sets.some((s) => s.completed)),
      notes: notes.trim(),
    };

    onFinishSession(log);
  };

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#F8F7F4] dark:bg-[#0D0F12] flex flex-col">
      {/* Top Bar */}
      <header className="shrink-0 border-b border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 flex items-center justify-between gap-4 pt-safe">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
            <span className="font-mono-tabular font-semibold text-orange-600">
              {formatSec(elapsedSec)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {completedSetsCount}/{totalSetsCount} sets
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-zinc-50 truncate">
            {template.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 text-xs font-semibold min-h-[44px] whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>Finish Session</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit workout player"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Exercise Stepper Strip */}
      <div className="shrink-0 bg-white dark:bg-zinc-900 border-b border-stone-200 dark:border-zinc-800 px-4 py-2.5 overflow-x-auto">
        <div className="flex items-center gap-2 max-w-5xl mx-auto">
          {exercises.map((ex, idx) => {
            const allDone = ex.sets.every((s) => s.completed);
            const active = idx === activeExIdx;
            return (
              <button
                key={`${ex.exerciseId}-${idx}`}
                type="button"
                onClick={() => setActiveExIdx(idx)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] flex items-center gap-1.5 ${
                  active
                    ? 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : allDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                      : 'bg-[#F1F0EC] dark:bg-zinc-800 text-stone-700 dark:text-zinc-300'
                }`}
              >
                <span className="font-mono-tabular">{idx + 1}.</span>
                <span className="max-w-[140px] truncate">{ex.exerciseName}</span>
                {allDone && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-4 py-5 pb-32">
        <div className="max-w-3xl mx-auto space-y-5">
          {currentLoggedEx && currentCatalogEx && (
            <>
              {/* Active Exercise Header + Mid-Session Regress/Progress */}
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400">
                      {currentPrescribed?.block ?? currentCatalogEx.pattern} · Target{' '}
                      {currentCatalogEx.targetMin}–{currentCatalogEx.targetMax}
                      {currentCatalogEx.metricType === 'hold' ? 's hold' : ' reps'}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-zinc-50 mt-0.5">
                      {currentLoggedEx.exerciseName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!currentLadder || currentCatalogEx.stepIndex <= 0}
                      onClick={() => swapLadderStep(-1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-zinc-200 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[40px]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>Regress</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        !currentLadder ||
                        currentCatalogEx.stepIndex >= currentLadder.exerciseIds.length - 1
                      }
                      onClick={() => swapLadderStep(1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-zinc-200 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[40px]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>Progress</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCues((v) => !v)}
                      aria-label="Toggle step-by-step guide and form cues"
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold min-h-[40px] transition-colors ${
                        showCues
                          ? 'border-orange-500/50 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400'
                          : 'border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300'
                      }`}
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>Guide</span>
                    </button>
                  </div>
                </div>

                {showCues && (
                  <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 border border-stone-200/80 dark:border-zinc-800 p-3.5 text-xs space-y-3 text-stone-700 dark:text-zinc-300">
                    <div className="space-y-2">
                      <div className="font-semibold text-stone-900 dark:text-zinc-100">
                        Step-by-Step Instructions
                      </div>
                      <ol className="space-y-1.5">
                        {currentCatalogEx.instructions.map((stepText, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-4 h-4 rounded bg-orange-600 text-white font-mono-tabular text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{stepText}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="pt-2.5 border-t border-stone-200 dark:border-zinc-800 space-y-1.5">
                      <div className="font-semibold text-stone-900 dark:text-zinc-100">
                        Form Cues ({currentCatalogEx.targetMuscles.join(', ')})
                      </div>
                      <ul className="list-disc list-inside space-y-1 leading-relaxed">
                        {currentCatalogEx.formCues.map((cue, idx) => (
                          <li key={idx}>{cue}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Sets Logger */}
                <div className="space-y-3">
                  {currentLoggedEx.sets.map((s, sIdx) => (
                    <div
                      key={s.setNumber}
                      className={`rounded-xl border p-3.5 transition-colors space-y-3 ${
                        s.completed
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                          : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular text-xs font-bold text-stone-500 dark:text-zinc-400 w-10">
                            Set {s.setNumber}
                          </span>

                          {/* Stepper for Reps or Hold Seconds */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSet(activeExIdx, sIdx, {
                                  repsOrSeconds: Math.max(1, s.repsOrSeconds - 1),
                                })
                              }
                              aria-label="Decrease value"
                              className="w-9 h-9 rounded-lg border border-stone-200 dark:border-zinc-700 flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={s.repsOrSeconds}
                              onChange={(e) =>
                                updateSet(activeExIdx, sIdx, {
                                  repsOrSeconds: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-16 rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 py-1.5 text-center font-mono-tabular text-sm font-bold text-stone-900 dark:text-zinc-50 min-h-[38px]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateSet(activeExIdx, sIdx, {
                                  repsOrSeconds: s.repsOrSeconds + 1,
                                })
                              }
                              aria-label="Increase value"
                              className="w-9 h-9 rounded-lg border border-stone-200 dark:border-zinc-700 flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs text-stone-500 dark:text-zinc-400 ml-0.5">
                              {s.metricType === 'hold' ? 'sec' : 'reps'}
                            </span>
                          </div>

                          {/* Isometric Live Hold Timer Button */}
                          {s.metricType === 'hold' && (
                            <button
                              type="button"
                              onClick={() => stopAndApplyHoldTimer(sIdx)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold font-mono-tabular min-h-[38px] ${
                                holdActiveSetIdx === sIdx
                                  ? 'bg-orange-600 text-white'
                                  : 'bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200'
                              }`}
                            >
                              {holdActiveSetIdx === sIdx ? (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>{holdElapsed}s · Stop</span>
                                </>
                              ) : (
                                <>
                                  <Timer className="w-3.5 h-3.5" />
                                  <span>Hold Timer</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleSetComplete(activeExIdx, sIdx)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors min-h-[42px] ${
                            s.completed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-stone-800'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{s.completed ? 'Logged' : 'Log Set'}</span>
                        </button>
                      </div>

                      {/* Variation/Leverage & RPE Row */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-stone-100 dark:border-zinc-800/80 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-stone-500 dark:text-zinc-400">Leverage:</span>
                          <select
                            value={s.variation}
                            onChange={(e) =>
                              updateSet(activeExIdx, sIdx, {
                                variation: e.target.value as VariationAdjustment,
                              })
                            }
                            className="rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-stone-800 dark:text-zinc-200 min-h-[36px]"
                          >
                            {VARIATION_OPTIONS.map((v) => (
                              <option key={v} value={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </div>

                        {s.variation === 'Added Weight' && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-stone-500 dark:text-zinc-400">+kg:</span>
                            <input
                              type="number"
                              min={0}
                              step={2.5}
                              value={s.addedWeightKg ?? 0}
                              onChange={(e) =>
                                updateSet(activeExIdx, sIdx, {
                                  addedWeightKg: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-16 rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-2 py-1 text-center font-mono-tabular text-xs font-semibold min-h-[36px]"
                            />
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 ml-auto">
                          <span className="text-stone-500 dark:text-zinc-400">RPE:</span>
                          <div className="flex items-center gap-1">
                            {[6, 7, 8, 9, 10].map((val) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() => updateSet(activeExIdx, sIdx, { rpe: val })}
                                className={`w-7 h-7 rounded-md font-mono-tabular text-xs font-semibold transition-colors ${
                                  Math.round(s.rpe) === val
                                    ? val >= 9
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                                    : 'bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-zinc-400'
                                }`}
                              >
                                {val}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => addSetToExercise(activeExIdx)}
                  className="w-full rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 py-2.5 text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:bg-stone-50 dark:hover:bg-zinc-800/50 min-h-[44px]"
                >
                  + Add Extra Set
                </button>
              </div>

              {/* Session Notes */}
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Session Notes (form feel, tendon feedback, cues for next time)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Left shoulder felt smooth on RTO dips; ready to push 10s next session..."
                  className="w-full rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 p-3 text-sm text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </>
          )}
        </div>
      </main>

      {/* Bottom Sticky Rest Timer & Next Movement Bar */}
      <footer className="shrink-0 fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-3 pb-safe">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {restRemaining !== null ? (
            <div className="flex items-center gap-3 flex-1">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600" />
                <div>
                  <div className="text-[10px] text-stone-500 dark:text-zinc-400">Rest Timer</div>
                  <div className="font-mono-tabular text-base font-bold text-stone-900 dark:text-zinc-50">
                    {formatSec(restRemaining)}
                  </div>
                </div>
              </div>
              <div className="flex-1 h-1.5 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden max-w-[160px] hidden sm:block">
                <div
                  className="h-full bg-orange-600 transition-all duration-500"
                  style={{ width: `${Math.max(0, (restRemaining / Math.max(1, restTotal)) * 100)}%` }}
                />
              </div>
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setRestRemaining((r) => Math.max(5, (r ?? 0) - 15))}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-xs font-mono-tabular font-semibold min-h-[38px]"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => setRestRemaining((r) => (r ?? 0) + 15)}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-xs font-mono-tabular font-semibold min-h-[38px]"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={() => setRestRemaining(null)}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold min-h-[38px]"
                >
                  Skip
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-3">
              <button
                type="button"
                onClick={() => {
                  const sec = currentPrescribed?.restSeconds ?? 90;
                  setRestTotal(sec);
                  setRestRemaining(sec);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-zinc-200 min-h-[44px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start {currentPrescribed?.restSeconds ?? 90}s Rest</span>
              </button>

              <div className="flex items-center gap-2">
                {activeExIdx < exercises.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveExIdx((i) => Math.min(exercises.length - 1, i + 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2.5 text-xs font-semibold min-h-[44px]"
                  >
                    <span>Next Exercise</span>
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinish}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 text-white px-5 py-2.5 text-xs font-semibold min-h-[44px]"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Complete Workout</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};
