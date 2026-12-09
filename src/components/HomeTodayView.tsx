import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  ChevronRight,
  Clock,
  Dumbbell,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  TrendingUp,
} from 'lucide-react';
import { EXERCISE_MAP, LADDER_MAP, TRAINING_PHASES } from '../data/calisthenicsCatalog';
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
import { AppInstallControls } from './AppInstallControls';
import { ExerciseGuideModal } from './ExerciseGuideModal';

interface HomeTodayViewProps {
  profile: UserProfile;
  logs: WorkoutLog[];
  onStartWorkout: (template: WorkoutTemplate) => void;
  onOpenQuickLog: () => void;
  onSkipToday: (template: WorkoutTemplate) => void;
  onAdvanceLadder: (rec: ProgressionRecommendation) => void;
  onNavigateTab: (tab: 'today' | 'library' | 'programs' | 'progress' | 'profile') => void;
  onResetDeload: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const HomeTodayView: React.FC<HomeTodayViewProps> = ({
  profile,
  logs,
  onStartWorkout,
  onOpenQuickLog,
  onSkipToday,
  onAdvanceLadder,
  onNavigateTab,
  onResetDeload,
}) => {
  const todayJsDay = new Date().getDay();
  const todayIndex = todayJsDay === 0 ? 6 : todayJsDay - 1;
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(todayIndex);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);

  const weeklySchedule = useMemo(() => generateWeeklySchedule(profile), [profile]);
  const phase = TRAINING_PHASES.find((p) => p.id === profile.activePhaseId) ?? TRAINING_PHASES[0];
  const recommendations = useMemo(
    () => evaluateProgressionRecommendations(profile, logs),
    [profile, logs]
  );

  // Pick template for selected day or nearest upcoming scheduled day
  const selectedTemplate = useMemo(() => {
    const exact = weeklySchedule.find((t) => t.dayIndex === selectedDayIdx);
    if (exact) return exact;
    return weeklySchedule.find((t) => t.dayIndex >= selectedDayIdx) ?? weeklySchedule[0];
  }, [weeklySchedule, selectedDayIdx]);

  const isRestDay = !weeklySchedule.some((t) => t.dayIndex === selectedDayIdx);

  // Weekly progress stats
  const weekStats = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    const diff = now.getDay() === 0 ? 6 : now.getDay() - 1;
    startOfWeek.setDate(now.getDate() - diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const completedThisWeek = logs.filter((l) => {
      if (l.skipped) return false;
      const d = new Date(l.date + 'T00:00:00');
      return d >= startOfWeek;
    });

    const totalMinutes = completedThisWeek.reduce((acc, l) => acc + l.durationMinutes, 0);
    const targetSessions = profile.trainingDaysPerWeek;
    const pct = Math.min(100, Math.round((completedThisWeek.length / Math.max(1, targetSessions)) * 100));

    return {
      completedCount: completedThisWeek.length,
      targetSessions,
      totalMinutes,
      pct,
    };
  }, [logs, profile.trainingDaysPerWeek]);

  // Featured ladders (top 3 based on user goals)
  const featuredLadders = useMemo(() => {
    const priorityIds = ['ladder_push_horiz', 'ladder_pull_vert', 'ladder_core', 'ladder_dips', 'ladder_legs'];
    return priorityIds.slice(0, 3).map((id) => {
      const ladder = LADDER_MAP[id];
      const step = profile.ladderSteps[id] ?? 0;
      const ex = EXERCISE_MAP[ladder.exerciseIds[step]];
      return {
        ladder,
        step,
        total: ladder.exerciseIds.length,
        exercise: ex,
      };
    });
  }, [profile.ladderSteps]);

  const circumference = 2 * Math.PI * 22;
  const dashOffset = circumference - (weekStats.pct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Adaptive Deload Notice (if active) */}
      {profile.adaptation.deloadActive && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              Adaptive Deload Mode Active · 65% Volume
            </div>
            <p className="text-sm text-amber-900/90 dark:text-amber-100/90">
              {profile.adaptation.deloadReason || 'Working sets scaled to 65% to support tendon and CNS recovery.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDeload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 shrink-0 min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Full Volume</span>
          </button>
        </div>
      )}

      {/* Progression Unlock Banner */}
      {recommendations.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Progression Milestone Ready</span>
            </div>
            <p className="text-sm text-stone-800 dark:text-zinc-100">
              Ready to advance from <strong>{recommendations[0].currentExercise.name}</strong> to{' '}
              <strong>{recommendations[0].nextExercise.name}</strong>.{' '}
              <span className="text-stone-600 dark:text-zinc-400">{recommendations[0].reason}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAdvanceLadder(recommendations[0])}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-800 transition-colors shrink-0 min-h-[44px]"
          >
            <span>Advance Ladder</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Primary Hero Split: Today's Workout Focal Anchor + Weekly Ring/Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Dominant Focal Anchor (Left 7 cols) */}
        <section className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-900 text-white flex flex-col justify-between min-h-[290px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_calisthenics_rings_1795010476139.jpg"
              alt="Wooden gymnastic rings in sunlit training studio"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-stone-900 via-stone-800 to-orange-950/60" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/30" />

          <div className="relative z-10 p-5 sm:p-7 flex flex-col justify-between h-full gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-stone-300">
                <span>Week {profile.currentWeek} of {phase.durationWeeks}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{profile.fitnessLevel}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{WEEKDAYS[selectedDayIdx]}</span>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-orange-300">
                ~{selectedTemplate.estimatedMinutes} min
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                {isRestDay ? `Active Recovery · Next: ${selectedTemplate.title}` : selectedTemplate.title}
              </h2>
              <p className="text-sm text-stone-300 max-w-xl">
                {isRestDay
                  ? 'Scheduled rest day for tendon adaptation. You can still run mobility or jump ahead to your next session.'
                  : `${selectedTemplate.exercises.length} movements · ${selectedTemplate.focusPatterns.join(' / ')}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onStartWorkout(selectedTemplate)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white px-5 py-3 text-sm font-semibold transition-colors min-h-[48px] whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Today’s Workout</span>
              </button>

              <button
                type="button"
                onClick={onOpenQuickLog}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white px-4 py-3 text-sm font-semibold transition-colors min-h-[48px] whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Log Session</span>
              </button>

              {!isRestDay && (
                <button
                  type="button"
                  onClick={() => onSkipToday(selectedTemplate)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 hover:bg-white/10 text-stone-200 px-3.5 py-3 text-xs font-semibold transition-colors min-h-[48px] whitespace-nowrap shrink-0"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Skip & Adapt</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right 5 cols: Stat Summary Ring + Week Scroller + Session Preview */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* 2-Column Stat Summary Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-center gap-3.5">
              <svg className="w-14 h-14 -rotate-90 shrink-0" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-stone-200 dark:text-zinc-800"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="text-orange-600 transition-all duration-300"
                />
              </svg>
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-stone-900 dark:text-zinc-50">
                  {weekStats.completedCount}/{weekStats.targetSessions}
                </div>
                <div className="text-xs text-stone-500 dark:text-zinc-400">Weekly Sessions</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('progress')}
              className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-left hover:border-stone-300 dark:hover:border-zinc-700 transition-colors flex flex-col justify-center"
            >
              <div className="flex items-center justify-between">
                <Clock className="w-4 h-4 text-orange-600" />
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </div>
              <div className="mt-2 font-mono-tabular text-2xl font-bold text-stone-900 dark:text-zinc-50">
                {weekStats.totalMinutes}m
              </div>
              <div className="text-xs text-stone-500 dark:text-zinc-400">Trained This Week</div>
            </button>
          </div>

          {/* Interactive 7-Day Schedule Strip */}
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                Weekly Training Split
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('programs')}
                className="text-xs font-semibold text-orange-600 hover:underline min-h-[32px] px-1"
              >
                View Phase
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day, idx) => {
                const hasWorkout = weeklySchedule.some((w) => w.dayIndex === idx);
                const selected = selectedDayIdx === idx;
                const isToday = todayIndex === idx;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 min-h-[52px] transition-colors ${
                      selected
                        ? 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                        : 'bg-[#F1F0EC] dark:bg-zinc-800/70 text-stone-700 dark:text-zinc-300 hover:bg-stone-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="text-[11px] font-medium">{day.slice(0, 1)}</span>
                    <span className="mt-1 text-[10px] font-mono-tabular">
                      {hasWorkout ? 'Train' : 'Rest'}
                    </span>
                    {isToday && (
                      <span
                        className={`mt-0.5 text-[9px] font-semibold ${
                          selected ? 'text-orange-400 dark:text-orange-600' : 'text-orange-600'
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Exercise Preview List (tap for step-by-step guide) */}
            <div className="pt-2 border-t border-stone-100 dark:border-zinc-800 space-y-1">
              {selectedTemplate.exercises.slice(0, 4).map((item, i) => {
                const ex = EXERCISE_MAP[item.exerciseId];
                return (
                  <button
                    key={`${item.exerciseId}-${i}`}
                    type="button"
                    onClick={() => ex && setGuideExercise(ex)}
                    className="w-full flex items-center justify-between text-xs py-1.5 px-1.5 -mx-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800/70 transition-colors text-left"
                  >
                    <span className="text-stone-800 dark:text-zinc-200 font-medium truncate pr-2">
                      {ex?.name}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono-tabular text-stone-500 dark:text-zinc-400 shrink-0">
                      <span>
                        {item.sets} × {item.targetMin}–{item.targetMax}
                        {item.metricType === 'hold' ? 's' : ''}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                    </span>
                  </button>
                );
              })}
              {selectedTemplate.exercises.length > 4 && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                  +{selectedTemplate.exercises.length - 4} more movements in session
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Progression Ladders Snapshot + Quick Access */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-stone-900 dark:text-zinc-50">
            Active Progression Ladders
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('library')}
            className="text-xs font-semibold text-orange-600 hover:underline min-h-[36px] inline-flex items-center gap-1"
          >
            <span>Explore All 11 Ladders</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featuredLadders.map(({ ladder, step, total, exercise }) => {
            const pct = Math.round(((step + 1) / total) * 100);
            return (
              <button
                key={ladder.id}
                type="button"
                onClick={() => onNavigateTab('library')}
                className="text-left rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-stone-300 dark:hover:border-zinc-700 transition-colors space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                  <span>{ladder.pattern}</span>
                  <span className="font-mono-tabular">
                    Step {step + 1}/{total}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-zinc-50">
                    {exercise?.name}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 truncate">
                    {ladder.name}
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-zinc-800 overflow-hidden">
                  <div className="h-full bg-orange-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onStartWorkout(selectedTemplate)}
          className="flex items-center justify-between rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-orange-500 transition-colors min-h-[60px]"
        >
          <span className="flex items-center gap-3">
            <Play className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              Start Prescribed Session
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </button>

        <button
          type="button"
          onClick={onOpenQuickLog}
          className="flex items-center justify-between rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-orange-500 transition-colors min-h-[60px]"
        >
          <span className="flex items-center gap-3">
            <Dumbbell className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              Log Custom Session
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('progress')}
          className="flex items-center justify-between rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-orange-500 transition-colors min-h-[60px]"
        >
          <span className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              View PRs & Analytics
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </button>
      </div>

      {/* Studio APK Download & Web App Install Card (automatically hidden once installed on device) */}
      <AppInstallControls variant="card" />

      {guideExercise && (
        <ExerciseGuideModal
          exercise={guideExercise}
          onClose={() => setGuideExercise(null)}
        />
      )}
    </div>
  );
};
