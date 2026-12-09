import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Dumbbell, Sparkles } from 'lucide-react';
import { EQUIPMENT_LABELS, EXERCISE_MAP, LADDER_MAP } from '../data/calisthenicsCatalog';
import {
  computeInitialLadderSteps,
  createSampleAthleteData,
  selectRecommendedPhaseId,
} from '../engine/programEngine';
import {
  DiagnosticAssessment,
  EquipmentType,
  FitnessLevel,
  PrimaryGoal,
  UserProfile,
  WorkoutLog,
} from '../types/calisthenics';
import { AppInstallControls } from './AppInstallControls';

interface OnboardingWizardProps {
  initialProfile?: UserProfile | null;
  onComplete: (profile: UserProfile, seedLogs?: WorkoutLog[]) => void;
  onCancel?: () => void;
}

const LEVELS: { value: FitnessLevel; summary: string }[] = [
  { value: 'Beginner', summary: 'Building clean push-ups, inverted rows, squats, and hollow holds.' },
  { value: 'Intermediate', summary: 'Strict pull-ups, parallel bar dips, L-sit progressions, and wall handstands.' },
  { value: 'Advanced', summary: 'Ring dips, chest-to-bar pull-ups, archer push-ups, tuck levers, and pistol squats.' },
  { value: 'Expert', summary: 'Muscle-ups, freestanding HSPU, full levers, planche work, and weighted sets.' },
];

const GOALS: PrimaryGoal[] = [
  'Foundational Strength',
  'Hypertrophy',
  'Endurance',
  'Pull-ups',
  'Dips',
  'Handstands',
  'Muscle-ups',
  'L-sit',
  'Front Lever',
  'Back Lever',
  'Planche',
];

const EQUIPMENT_LIST: EquipmentType[] = [
  'none',
  'pullup_bar',
  'dip_bars',
  'rings',
  'resistance_bands',
  'weight_vest',
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  initialProfile,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialProfile?.name || '');
  const [level, setLevel] = useState<FitnessLevel>(initialProfile?.fitnessLevel || 'Beginner');
  const [goals, setGoals] = useState<PrimaryGoal[]>(
    initialProfile?.goals || ['Foundational Strength', 'Pull-ups', 'L-sit']
  );
  const [equipment, setEquipment] = useState<EquipmentType[]>(
    initialProfile?.equipment || ['pullup_bar', 'dip_bars']
  );
  const [daysPerWeek, setDaysPerWeek] = useState(initialProfile?.trainingDaysPerWeek || 4);
  const [duration, setDuration] = useState(initialProfile?.sessionDurationMinutes || 45);
  const [diagnostic, setDiagnostic] = useState<DiagnosticAssessment>(
    initialProfile?.diagnostic || {
      maxPushups: 12,
      maxPullups: 3,
      deadHangSeconds: 30,
      maxDips: 4,
      hollowHoldSeconds: 30,
      maxSquats: 20,
      canHoldWallHandstandSeconds: 10,
    }
  );

  const previewSteps = useMemo(
    () => computeInitialLadderSteps(level, diagnostic, equipment),
    [level, diagnostic, equipment]
  );

  const toggleGoal = (goal: PrimaryGoal) => {
    setGoals((prev) =>
      prev.includes(goal)
        ? prev.length > 1
          ? prev.filter((g) => g !== goal)
          : prev
        : [...prev, goal]
    );
  };

  const toggleEquipment = (item: EquipmentType) => {
    if (item === 'none') {
      setEquipment(['none']);
      return;
    }
    setEquipment((prev) => {
      const cleaned = prev.filter((e) => e !== 'none');
      if (cleaned.includes(item)) {
        const next = cleaned.filter((e) => e !== item);
        return next.length === 0 ? ['none'] : next;
      }
      return [...cleaned, item];
    });
  };

  const handleFinish = () => {
    const cleanEquipment = equipment.filter((e) => e !== 'none');
    const finalEquipment: EquipmentType[] = cleanEquipment.length > 0 ? cleanEquipment : ['none'];
    const profile: UserProfile = {
      name: name.trim() || 'Athlete',
      fitnessLevel: level,
      goals,
      equipment: finalEquipment,
      trainingDaysPerWeek: daysPerWeek,
      sessionDurationMinutes: duration,
      diagnostic,
      ladderSteps: previewSteps,
      activePhaseId: selectRecommendedPhaseId(level, goals),
      currentWeek: 1,
      adaptation: initialProfile?.adaptation || {
        deloadActive: false,
        volumeMultiplier: 1.0,
        skippedCountSinceLastLog: 0,
      },
      theme: initialProfile?.theme || 'light',
      onboardingCompleted: true,
      createdAt: initialProfile?.createdAt || new Date().toISOString(),
    };
    onComplete(profile);
  };

  const handleLoadSample = () => {
    const sample = createSampleAthleteData();
    onComplete(sample.profile, sample.logs);
  };

  const totalSteps = 5;

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0D0F12] py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Kinetix emblem"
              className="w-10 h-10 rounded-xl object-cover shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-stone-900 dark:text-zinc-50">
                Kinetix Calisthenics
              </h1>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Step {step + 1} of {totalSteps} · Baseline Calibration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <AppInstallControls variant="mobile-pill" />
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
              >
                Cancel
              </button>
            )}
            {!initialProfile && (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                <span>Load Sample Athlete</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full bg-orange-600 transition-all duration-300"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>

        <AppInstallControls variant="banner" />

        {/* Main Card */}
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-8 shadow-sm">
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
                  Select your current calisthenics level
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
                  Your starting tier shapes exercise complexity, rest intervals, and multi-week training phases.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Athlete Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full max-w-sm rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEVELS.map((item) => {
                  const active = level === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setLevel(item.value)}
                      className={`text-left rounded-2xl border p-4 transition-colors min-h-[44px] ${
                        active
                          ? 'border-orange-600 bg-orange-50/70 dark:bg-orange-950/30'
                          : 'border-stone-200 dark:border-zinc-800 hover:border-stone-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-base text-stone-900 dark:text-zinc-50">
                          {item.value}
                        </span>
                        {active && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
                        {item.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
                  Choose your primary training goals
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
                  Select one or more attributes and signature skills you want prioritized in your weekly split.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {GOALS.map((goal) => {
                  const active = goals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-colors min-h-[44px] ${
                        active
                          ? 'border-orange-600 bg-orange-50/80 dark:bg-orange-950/30 text-stone-900 dark:text-zinc-50'
                          : 'border-stone-200 dark:border-zinc-800 text-stone-700 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <span className="truncate">{goal}</span>
                      {active && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
                  What equipment do you have access to?
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
                  Progressions automatically adapt to your setup — including zero-equipment bodyweight routines.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {EQUIPMENT_LIST.map((item) => {
                  const active = equipment.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleEquipment(item)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors min-h-[48px] ${
                        active
                          ? 'border-orange-600 bg-orange-50/80 dark:bg-orange-950/30 text-stone-900 dark:text-zinc-50'
                          : 'border-stone-200 dark:border-zinc-800 text-stone-700 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Dumbbell className="w-4 h-4 text-stone-400 shrink-0" />
                        <span>{EQUIPMENT_LABELS[item]}</span>
                      </span>
                      {active && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
                  Set your weekly training cadence
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
                  Sessions scale set volume and rest periods to fit cleanly inside your available schedule.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                      Training days per week
                    </span>
                    <span className="font-mono-tabular text-sm font-bold text-orange-600">
                      {daysPerWeek} days / wk
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[2, 3, 4, 5, 6].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDaysPerWeek(d)}
                        className={`rounded-xl border py-2.5 text-sm font-semibold font-mono-tabular min-h-[44px] transition-colors ${
                          daysPerWeek === d
                            ? 'border-orange-600 bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                            : 'border-stone-200 dark:border-zinc-800 text-stone-700 dark:text-zinc-300'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                      Session duration
                    </span>
                    <span className="font-mono-tabular text-sm font-bold text-orange-600">
                      {duration} min
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[20, 30, 45, 60, 75].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setDuration(mins)}
                        className={`rounded-xl border py-2.5 text-sm font-semibold font-mono-tabular min-h-[44px] transition-colors ${
                          duration === mins
                            ? 'border-orange-600 bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                            : 'border-stone-200 dark:border-zinc-800 text-stone-700 dark:text-zinc-300'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
                  Baseline self-assessment check
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
                  Enter honest, clean-form maxes (enter 0 if you cannot yet perform a movement). This places you on the exact right rung of every progression ladder.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'maxPushups', label: 'Strict Push-ups (max reps)', max: 80 },
                  { key: 'maxPullups', label: 'Strict Pull-ups (max reps)', max: 40 },
                  { key: 'deadHangSeconds', label: 'Active Dead Hang (seconds)', max: 120 },
                  { key: 'maxDips', label: 'Parallel Bar Dips (max reps)', max: 50 },
                  { key: 'hollowHoldSeconds', label: 'Hollow Body Hold (seconds)', max: 120 },
                  { key: 'maxSquats', label: 'Deep Bodyweight Squats (max reps)', max: 80 },
                  { key: 'canHoldWallHandstandSeconds', label: 'Wall Handstand Hold (seconds)', max: 120 },
                ].map((field) => (
                  <div
                    key={field.key}
                    className="rounded-xl border border-stone-200 dark:border-zinc-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <label className="text-xs font-medium text-stone-700 dark:text-zinc-300">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={field.max}
                      value={diagnostic[field.key as keyof DiagnosticAssessment]}
                      onChange={(e) =>
                        setDiagnostic((prev) => ({
                          ...prev,
                          [field.key]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-20 rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 px-2.5 py-2 text-right font-mono-tabular text-sm font-semibold text-stone-900 dark:text-zinc-100 min-h-[44px]"
                    />
                  </div>
                ))}
              </div>

              {/* Live Ladder Placement Preview */}
              <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-4 space-y-2.5">
                <div className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Calculated Starting Ladder Placement
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {(['ladder_push_horiz', 'ladder_pull_vert', 'ladder_dips', 'ladder_core', 'ladder_legs', 'ladder_skill_handstand'] as const).map(
                    (lid) => {
                      const ladder = LADDER_MAP[lid];
                      const exId = ladder.exerciseIds[previewSteps[lid] ?? 0];
                      const ex = EXERCISE_MAP[exId];
                      return (
                        <div
                          key={lid}
                          className="flex items-center justify-between gap-2 py-1 border-b border-stone-200/70 dark:border-zinc-800/70"
                        >
                          <span className="text-stone-500 dark:text-zinc-400 truncate">
                            {ladder.pattern}
                          </span>
                          <span className="font-semibold text-stone-900 dark:text-zinc-100 truncate">
                            {ex?.name}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 pt-5 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-stone-700 dark:text-zinc-200 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {step < totalSteps - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-5 py-2.5 text-sm font-semibold hover:bg-stone-800 dark:hover:bg-zinc-200 transition-colors min-h-[44px]"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-orange-700 transition-colors min-h-[44px]"
              >
                <Check className="w-4 h-4" />
                <span>Build My Program</span>
              </button>
            )}
          </div>
        </div>

        {/* APK Download & PWA Install Link (automatically hidden when installed on device) */}
        <AppInstallControls variant="card" />
      </div>
    </div>
  );
};
