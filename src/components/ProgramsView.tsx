import React, { useMemo, useState } from 'react';
import { Check, ChevronRight, Play, RotateCcw, ShieldAlert, TrendingUp } from 'lucide-react';
import { EXERCISE_MAP, TRAINING_PHASES } from '../data/calisthenicsCatalog';
import {
  evaluateProgressionRecommendations,
  generateWeeklySchedule,
} from '../engine/programEngine';
import {
  Exercise,
  ProgressionRecommendation,
  UserProfile,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/calisthenics';
import { ExerciseGuideModal } from './ExerciseGuideModal';

interface ProgramsViewProps {
  profile: UserProfile;
  logs: WorkoutLog[];
  onSelectPhase: (phaseId: string) => void;
  onStartWorkout: (template: WorkoutTemplate) => void;
  onToggleDeload: (active: boolean) => void;
  onAdvanceWeek: () => void;
  onAdvanceLadder: (rec: ProgressionRecommendation) => void;
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const ProgramsView: React.FC<ProgramsViewProps> = ({
  profile,
  logs,
  onSelectPhase,
  onStartWorkout,
  onToggleDeload,
  onAdvanceWeek,
  onAdvanceLadder,
}) => {
  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);
  const weeklySchedule = useMemo(() => generateWeeklySchedule(profile), [profile]);
  const activePhase =
    TRAINING_PHASES.find((p) => p.id === profile.activePhaseId) ?? TRAINING_PHASES[0];
  const recommendations = useMemo(
    () => evaluateProgressionRecommendations(profile, logs),
    [profile, logs]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
            Structured Training Phases & Regimen
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400 max-w-2xl">
            Multi-week training blocks automatically calibrated to your level, equipment, and recovery feedback.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAdvanceWeek}
            className="rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
          >
            Week {profile.currentWeek}/{activePhase.durationWeeks} · Next Week
          </button>
          <button
            type="button"
            onClick={() => onToggleDeload(!profile.adaptation.deloadActive)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold min-h-[44px] transition-colors ${
              profile.adaptation.deloadActive
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800'
            }`}
          >
            {profile.adaptation.deloadActive ? 'Deload On (65%)' : 'Enable Deload Week'}
          </button>
        </div>
      </div>

      {/* Multi-week Training Phases Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {TRAINING_PHASES.map((phase) => {
          const active = phase.id === profile.activePhaseId;
          const recommended = phase.recommendedFor.includes(profile.fitnessLevel);
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => onSelectPhase(phase.id)}
              className={`text-left rounded-2xl border p-4 transition-colors flex flex-col justify-between gap-3 ${
                active
                  ? 'border-orange-600 bg-orange-50/70 dark:bg-orange-950/30'
                  : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-stone-300 dark:hover:border-zinc-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                  <span>{phase.durationWeeks} Weeks</span>
                  {active ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-orange-600">
                      <Check className="w-3.5 h-3.5" /> Active
                    </span>
                  ) : recommended ? (
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      Recommended
                    </span>
                  ) : null}
                </div>
                <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50 mt-1.5">
                  {phase.name}
                </h3>
                <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  {phase.description}
                </p>
              </div>
              <div className="pt-2 border-t border-stone-200/70 dark:border-zinc-800 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                {phase.focus} · {phase.defaultRestSec}s base rest
              </div>
            </button>
          );
        })}
      </div>

      {/* Weekly Regimen Cards */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-stone-900 dark:text-zinc-50">
          Your {profile.trainingDaysPerWeek}-Day Weekly Split ({profile.sessionDurationMinutes} min/session)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {weeklySchedule.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400">
                      {WEEKDAYS[tpl.dayIndex]} · {tpl.estimatedMinutes} min
                      {tpl.isDeload ? ' · Deload Volume' : ''}
                    </div>
                    <h4 className="text-lg font-bold text-stone-900 dark:text-zinc-50 mt-0.5">
                      {tpl.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartWorkout(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-3.5 py-2 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-zinc-200 shrink-0 min-h-[40px]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start</span>
                  </button>
                </div>

                <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                  {tpl.exercises.map((item, idx) => {
                    const ex = EXERCISE_MAP[item.exerciseId];
                    return (
                      <button
                        key={`${item.exerciseId}-${idx}`}
                        type="button"
                        onClick={() => ex && setGuideExercise(ex)}
                        className="w-full py-2.5 px-1.5 -mx-1.5 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800/60 transition-colors flex items-center justify-between gap-3 text-xs text-left"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-stone-800 dark:text-zinc-200 truncate">
                            {ex?.name}
                          </div>
                          <div className="text-stone-500 dark:text-zinc-400">
                            {item.block} · Rest {item.restSeconds}s · Tap for guide
                          </div>
                        </div>
                        <span className="flex items-center gap-1.5 font-mono-tabular font-semibold text-stone-700 dark:text-zinc-300 shrink-0">
                          <span>
                            {item.sets} × {item.targetMin}–{item.targetMax}
                            {item.metricType === 'hold' ? 's' : ''}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Progression & Adaptive Deload Rules */}
      <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-zinc-50">
              Progression & Adaptive Deload Rules
            </h3>
            <p className="text-xs text-stone-600 dark:text-zinc-400">
              How Kinetix decides when you advance a ladder step, add reps, or dial back for recovery.
            </p>
          </div>
          {profile.adaptation.deloadActive && (
            <button
              type="button"
              onClick={() => onToggleDeload(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:underline min-h-[36px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Deload Override</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-4 space-y-1.5">
            <div className="font-semibold text-stone-900 dark:text-zinc-100 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>1. Add Reps or Hold Time</span>
            </div>
            <p className="text-stone-600 dark:text-zinc-400 leading-relaxed">
              Work inside the target rep/second window (e.g., 8–15 reps or 15–30s). Aim to add 1 rep or 2s per set while keeping form strict.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-4 space-y-1.5">
            <div className="font-semibold text-stone-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Check className="w-4 h-4 text-orange-600" />
              <span>2. Advance Ladder Step</span>
            </div>
            <p className="text-stone-600 dark:text-zinc-400 leading-relaxed">
              Hit the top of the target range across multiple sets at RPE ≤ 8.5 for 2 consecutive sessions to unlock the next ladder progression.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-4 space-y-1.5">
            <div className="font-semibold text-stone-900 dark:text-zinc-100 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>3. Auto-Deload & Adaptation</span>
            </div>
            <p className="text-stone-600 dark:text-zinc-400 leading-relaxed">
              Logging an overly taxing session (average RPE ≥ 9.3) or skipping 2+ workouts automatically scales upcoming set volume to 65% to protect tendons.
            </p>
          </div>
        </div>

        {recommendations.length > 0 && (
          <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 space-y-2">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Pending Ladder Upgrades ({recommendations.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {recommendations.map((rec) => (
                <div
                  key={rec.ladderId}
                  className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-stone-900 dark:text-zinc-100 truncate">
                      {rec.currentExercise.name} → {rec.nextExercise.name}
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-zinc-400 truncate">
                      {rec.reason}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAdvanceLadder(rec)}
                    className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-800 shrink-0 min-h-[36px]"
                  >
                    Upgrade
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {guideExercise && (
        <ExerciseGuideModal
          exercise={guideExercise}
          onClose={() => setGuideExercise(null)}
        />
      )}
    </div>
  );
};
