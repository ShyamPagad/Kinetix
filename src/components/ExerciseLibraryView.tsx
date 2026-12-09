import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_LABELS,
  EXERCISE_MAP,
  EXERCISES,
  LADDER_MAP,
  PROGRESSION_LADDERS,
} from '../data/calisthenicsCatalog';
import {
  DifficultyTier,
  Exercise,
  MovementPattern,
  UserProfile,
} from '../types/calisthenics';

interface ExerciseLibraryViewProps {
  profile: UserProfile;
  onSetLadderStep: (ladderId: string, stepIndex: number) => void;
}

const PATTERNS: ('All' | MovementPattern)[] = [
  'All',
  'Push',
  'Pull',
  'Legs',
  'Core',
  'Skill / Isometrics',
  'Mobility / Warm-up',
];

const TIERS: ('All' | DifficultyTier)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
  'Expert',
];

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  profile,
  onSetLadderStep,
}) => {
  const [viewMode, setViewMode] = useState<'ladders' | 'exercises'>('ladders');
  const [patternFilter, setPatternFilter] = useState<'All' | MovementPattern>('All');
  const [tierFilter, setTierFilter] = useState<'All' | DifficultyTier>('All');
  const [search, setSearch] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [imgErr1, setImgErr1] = useState(false);
  const [imgErr2, setImgErr2] = useState(false);

  const filteredLadders = useMemo(() => {
    return PROGRESSION_LADDERS.filter((ladder) => {
      if (patternFilter !== 'All' && ladder.pattern !== patternFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesLadder =
          ladder.name.toLowerCase().includes(q) || ladder.description.toLowerCase().includes(q);
        const matchesExercise = ladder.exerciseIds.some((id) =>
          EXERCISE_MAP[id]?.name.toLowerCase().includes(q)
        );
        if (!matchesLadder && !matchesExercise) return false;
      }
      if (tierFilter !== 'All') {
        const hasTier = ladder.exerciseIds.some((id) => EXERCISE_MAP[id]?.tier === tierFilter);
        if (!hasTier) return false;
      }
      return true;
    });
  }, [patternFilter, tierFilter, search]);

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter((ex) => {
      if (patternFilter !== 'All' && ex.pattern !== patternFilter) return false;
      if (tierFilter !== 'All' && ex.tier !== tierFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !ex.name.toLowerCase().includes(q) &&
          !ex.targetMuscles.some((m) => m.toLowerCase().includes(q))
        ) {
          return false;
        }
      }
      return true;
    });
  }, [patternFilter, tierFilter, search]);

  const selectedLadder = selectedExercise ? LADDER_MAP[selectedExercise.ladderId] : null;
  const activeStepForSelected = selectedLadder ? profile.ladderSteps[selectedLadder.id] ?? 0 : 0;

  return (
    <div className="space-y-6">
      {/* Header + Visual Equipment Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
              Exercise Library & Progression Ladders
            </h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400 max-w-2xl">
              Every movement sits on an explicit progression ladder with step-by-step instructions, prerequisites, target muscles, and form cues.
            </p>
          </div>

          {/* Search + View Toggle */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search movements, skills, or muscles..."
                className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-10 pr-4 py-2.5 text-sm text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 min-h-[44px]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F1F0EC] dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('ladders')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[38px] ${
                  viewMode === 'ladders'
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-50 shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900'
                }`}
              >
                Progression Ladders
              </button>
              <button
                type="button"
                onClick={() => setViewMode('exercises')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[38px] ${
                  viewMode === 'exercises'
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-50 shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900'
                }`}
              >
                All Movements ({EXERCISES.length})
              </button>
            </div>
          </div>
        </div>

        {/* Visual Showcase Pair */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-900 min-h-[140px]">
            {!imgErr1 ? (
              <img
                src="/src/assets/images/equipment_parallettes_1795010476854.jpg"
                alt="Birch wood calisthenics parallettes"
                referrerPolicy="no-referrer"
                onError={() => setImgErr1(true)}
                className="w-full h-full object-cover opacity-80"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-stone-800 to-stone-950" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 text-white">
              <div className="text-[11px] text-stone-300">Push & L-Sit</div>
              <div className="text-sm font-semibold">Parallettes & Floor</div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-900 min-h-[140px]">
            {!imgErr2 ? (
              <img
                src="/src/assets/images/equipment_pullup_bar_1795010476484.jpg"
                alt="Steel pull-up bar against concrete wall"
                referrerPolicy="no-referrer"
                onError={() => setImgErr2(true)}
                className="w-full h-full object-cover opacity-80"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-stone-800 to-stone-950" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 text-white">
              <div className="text-[11px] text-stone-300">Pull & Levers</div>
              <div className="text-sm font-semibold">Bar & Rings</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {PATTERNS.map((pattern) => (
            <button
              key={pattern}
              type="button"
              onClick={() => setPatternFilter(pattern)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                patternFilter === pattern
                  ? 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
              }`}
            >
              {pattern}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-xs text-stone-500 dark:text-zinc-400 mr-1 shrink-0">Tier:</span>
          {TIERS.map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                tierFilter === tier
                  ? 'bg-orange-600 text-white'
                  : 'bg-[#F1F0EC] dark:bg-zinc-800 text-stone-700 dark:text-zinc-300 hover:bg-stone-200 dark:hover:bg-zinc-700'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {/* Ladders View */}
      {viewMode === 'ladders' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredLadders.map((ladder) => {
            const currentStep = profile.ladderSteps[ladder.id] ?? 0;
            return (
              <section
                key={ladder.id}
                className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400">
                      <span>{ladder.pattern}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        Step {currentStep + 1} of {ladder.exerciseIds.length}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-stone-900 dark:text-zinc-50 mt-0.5">
                      {ladder.name}
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1">
                      {ladder.description}
                    </p>
                  </div>
                </div>

                {/* Step-by-Step Rungs */}
                <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                  {ladder.exerciseIds.map((exId, idx) => {
                    const ex = EXERCISE_MAP[exId];
                    if (!ex) return null;
                    if (tierFilter !== 'All' && ex.tier !== tierFilter) return null;
                    const isCurrent = idx === currentStep;
                    const isCompleted = idx < currentStep;

                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExercise(ex)}
                        className={`w-full flex items-center justify-between gap-3 py-3 px-2.5 text-left rounded-xl transition-colors min-h-[52px] ${
                          isCurrent
                            ? 'bg-orange-50/80 dark:bg-orange-950/30'
                            : 'hover:bg-stone-50 dark:hover:bg-zinc-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono-tabular font-bold shrink-0 ${
                              isCurrent
                                ? 'bg-orange-600 text-white'
                                : isCompleted
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-zinc-400'
                            }`}
                          >
                            {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100 truncate">
                              {ex.name}
                            </div>
                            <div className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                              {ex.tier} · {ex.targetMin}–{ex.targetMax}
                              {ex.metricType === 'hold' ? 's hold' : ' reps'}
                              {isCurrent ? ' · Active Step' : ''}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExercises.map((ex) => {
            const ladder = LADDER_MAP[ex.ladderId];
            const isCurrent = (profile.ladderSteps[ex.ladderId] ?? 0) === ex.stepIndex;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExercise(ex)}
                className="text-left rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-orange-500 transition-colors space-y-2.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                    <span>
                      {ex.pattern} · {ex.tier}
                    </span>
                    <span className="font-mono-tabular">
                      {ex.targetMin}–{ex.targetMax}
                      {ex.metricType === 'hold' ? 's' : ' reps'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50 mt-1">
                    {ex.name}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 truncate">
                    {ladder?.name} · Step {ex.stepIndex + 1}
                  </p>
                </div>

                <div className="pt-2 border-t border-stone-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="text-stone-600 dark:text-zinc-400 truncate pr-2">
                    {ex.targetMuscles.slice(0, 2).join(', ')}
                  </span>
                  <span className={`font-semibold shrink-0 ${isCurrent ? 'text-orange-600' : 'text-stone-700 dark:text-zinc-300'}`}>
                    {isCurrent ? 'Your Active Step' : 'Inspect'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Exercise & Ladder Inspector Modal */}
      {selectedExercise && selectedLadder && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="w-10 h-1.5 bg-stone-300 dark:bg-zinc-700 rounded-full mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-stone-500 dark:text-zinc-400">
                  {selectedExercise.pattern} · {selectedExercise.tier} · Step{' '}
                  {selectedExercise.stepIndex + 1} of {selectedLadder.exerciseIds.length}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-zinc-50 mt-0.5">
                  {selectedExercise.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                aria-label="Close details"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Key Targets */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-3">
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">Target Volume</div>
                <div className="font-mono-tabular text-sm font-bold text-stone-900 dark:text-zinc-100 mt-0.5">
                  {selectedExercise.defaultSets} × {selectedExercise.targetMin}–{selectedExercise.targetMax}
                  {selectedExercise.metricType === 'hold' ? 's' : ''}
                </div>
              </div>
              <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-3">
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">Rest</div>
                <div className="font-mono-tabular text-sm font-bold text-stone-900 dark:text-zinc-100 mt-0.5">
                  {selectedExercise.restSeconds}s
                </div>
              </div>
              <div className="rounded-xl bg-[#F1F0EC] dark:bg-zinc-950 p-3">
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">Equipment</div>
                <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100 mt-0.5 truncate">
                  {selectedExercise.requiredEquipment.length === 0
                    ? 'Bodyweight'
                    : selectedExercise.requiredEquipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}
                </div>
              </div>
            </div>

            {/* Step-by-Step Instructions, Form Cues, Target Muscles & Prerequisites */}
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 mb-2">
                  How to Perform (Step-by-Step)
                </h4>
                <ol className="space-y-2.5">
                  {selectedExercise.instructions.map((stepText, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-stone-800 dark:text-zinc-200"
                    >
                      <span className="w-5 h-5 rounded-md bg-orange-600 text-white font-mono-tabular text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 p-3.5 space-y-1.5">
                <h4 className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                  Key Form Cues
                </h4>
                <ul className="space-y-1.5 text-stone-700 dark:text-zinc-300 list-disc list-inside leading-relaxed">
                  {selectedExercise.formCues.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 mb-1">
                    Target Muscles
                  </h4>
                  <p className="text-stone-800 dark:text-zinc-200 font-medium">
                    {selectedExercise.targetMuscles.join(' · ')}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-stone-500 dark:text-zinc-400 mb-1">
                    Prerequisites
                  </h4>
                  <ul className="space-y-1 text-stone-700 dark:text-zinc-300 list-disc list-inside">
                    {selectedExercise.prerequisites.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 p-3.5">
                <div className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Leverage & Scaling Note
                </div>
                <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1">
                  {selectedExercise.leverageNotes}
                </p>
              </div>
            </div>

            {/* Regression / Progression Controls */}
            <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-600 dark:text-zinc-400">
                  Your current active step on {selectedLadder.name}:{' '}
                  <strong className="text-stone-900 dark:text-zinc-100">
                    {EXERCISE_MAP[selectedLadder.exerciseIds[activeStepForSelected]]?.name}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {selectedExercise.stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prevEx =
                        EXERCISE_MAP[selectedLadder.exerciseIds[selectedExercise.stepIndex - 1]];
                      if (prevEx) setSelectedExercise(prevEx);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-zinc-700 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>View Regression</span>
                  </button>
                )}

                {selectedExercise.stepIndex < selectedLadder.exerciseIds.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextEx =
                        EXERCISE_MAP[selectedLadder.exerciseIds[selectedExercise.stepIndex + 1]];
                      if (nextEx) setSelectedExercise(nextEx);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-zinc-700 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>View Progression</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSetLadderStep(selectedLadder.id, selectedExercise.stepIndex);
                    setSelectedExercise(null);
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-orange-600 text-white px-4 py-2.5 text-xs font-semibold hover:bg-orange-700 transition-colors min-h-[44px]"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {activeStepForSelected === selectedExercise.stepIndex
                      ? 'Active Step'
                      : 'Set as My Current Step'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
