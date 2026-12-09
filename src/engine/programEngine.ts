import {
  EXERCISE_MAP,
  EXERCISES,
  LADDER_MAP,
  PROGRESSION_LADDERS,
  TRAINING_PHASES,
} from '../data/calisthenicsCatalog';
import {
  DiagnosticAssessment,
  EquipmentType,
  Exercise,
  FitnessLevel,
  PersonalRecord,
  PrescribedExercise,
  PrimaryGoal,
  ProgressionRecommendation,
  UserProfile,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/calisthenics';

/**
 * Evaluates user's diagnostic baseline and fitness level to place them
 * on the appropriate progression step on each ladder.
 */
export function computeInitialLadderSteps(
  level: FitnessLevel,
  diagnostic: DiagnosticAssessment,
  equipment: EquipmentType[]
): Record<string, number> {
  const hasBar = equipment.includes('pullup_bar') || equipment.includes('rings');
  const hasDipBars = equipment.includes('dip_bars') || equipment.includes('rings');
  const hasRings = equipment.includes('rings');
  const hasWeight = equipment.includes('weight_vest');

  // Horizontal push
  let pushHoriz = 0;
  if (diagnostic.maxPushups >= 35 && level === 'Expert') pushHoriz = 5;
  else if (diagnostic.maxPushups >= 25) pushHoriz = 4;
  else if (diagnostic.maxPushups >= 15) pushHoriz = 3;
  else if (diagnostic.maxPushups >= 5) pushHoriz = 2;
  else if (diagnostic.maxPushups >= 1) pushHoriz = 1;
  else pushHoriz = 0;

  // Vertical push
  let pushVert = 0;
  if (diagnostic.canHoldWallHandstandSeconds >= 40 && diagnostic.maxPushups >= 20) pushVert = 3;
  else if (diagnostic.canHoldWallHandstandSeconds >= 15 && diagnostic.maxPushups >= 12) pushVert = 2;
  else if (diagnostic.maxPushups >= 8) pushVert = 1;

  // Dips
  let dips = 0;
  if (!hasDipBars) {
    dips = 0; // Bench dip fallback
  } else if (diagnostic.maxDips >= 15 && hasWeight) {
    dips = 5;
  } else if (diagnostic.maxDips >= 12 && hasRings) {
    dips = 4;
  } else if (diagnostic.maxDips >= 4) {
    dips = 3;
  } else if (diagnostic.maxPushups >= 8) {
    dips = 2;
  } else if (diagnostic.maxPushups >= 3) {
    dips = 1;
  }

  // Vertical pull
  let pullVert = 0;
  if (hasBar) {
    if (diagnostic.maxPullups >= 15 && level === 'Expert') pullVert = 5;
    else if (diagnostic.maxPullups >= 10) pullVert = 4;
    else if (diagnostic.maxPullups >= 3) pullVert = 3;
    else if (diagnostic.deadHangSeconds >= 25) pullVert = 2;
    else if (diagnostic.deadHangSeconds >= 12) pullVert = 1;
  }

  // Horizontal pull
  let pullHoriz = 0;
  if (diagnostic.maxPullups >= 12 && hasBar) pullHoriz = 3;
  else if (diagnostic.maxPullups >= 5 && hasRings) pullHoriz = 2;
  else if (hasRings || hasBar) pullHoriz = diagnostic.maxPullups >= 2 ? 1 : 0;

  // Legs
  let legs = 0;
  if (diagnostic.maxSquats >= 35 && level === 'Expert') legs = 4;
  else if (diagnostic.maxSquats >= 30 && level === 'Advanced') legs = 3;
  else if (diagnostic.maxSquats >= 22) legs = 2;
  else if (diagnostic.maxSquats >= 12) legs = 1;

  // Core
  let core = 0;
  if (diagnostic.hollowHoldSeconds >= 50 && level === 'Expert') core = 4;
  else if (diagnostic.hollowHoldSeconds >= 45 && diagnostic.maxDips >= 8) core = 3;
  else if (diagnostic.hollowHoldSeconds >= 35) core = 2;
  else if (diagnostic.hollowHoldSeconds >= 25) core = 1;

  // Skills
  let skillPlanche = 0;
  if (diagnostic.maxPushups >= 30 && level === 'Expert') skillPlanche = 2;
  else if (diagnostic.maxPushups >= 18) skillPlanche = 1;

  let skillHandstand = 0;
  if (diagnostic.canHoldWallHandstandSeconds >= 45) skillHandstand = 1;

  let skillLevers = 0;
  if (hasBar && diagnostic.maxPullups >= 12 && level === 'Expert') skillLevers = 3;
  else if (hasBar && diagnostic.maxPullups >= 8) skillLevers = 1;

  return {
    ladder_push_horiz: pushHoriz,
    ladder_push_vert: pushVert,
    ladder_dips: dips,
    ladder_pull_vert: pullVert,
    ladder_pull_horiz: pullHoriz,
    ladder_legs: legs,
    ladder_core: core,
    ladder_skill_planche: skillPlanche,
    ladder_skill_handstand: skillHandstand,
    ladder_skill_levers: skillLevers,
    ladder_mobility: 0,
  };
}

export function selectRecommendedPhaseId(level: FitnessLevel, goals: PrimaryGoal[]): string {
  if (level === 'Beginner') return 'phase_conditioning';
  if (goals.includes('Hypertrophy') || goals.includes('Endurance')) return 'phase_hypertrophy';
  if (level === 'Expert' && (goals.includes('Planche') || goals.includes('Front Lever') || goals.includes('Muscle-ups'))) {
    return 'phase_peak_mastery';
  }
  return 'phase_strength_skill';
}

/**
 * Finds the best equipment-compatible exercise on a ladder at or below targetStep.
 */
export function resolveExerciseForEquipment(
  ladderId: string,
  targetStep: number,
  equipment: EquipmentType[]
): Exercise {
  const ladder = LADDER_MAP[ladderId];
  if (!ladder) return EXERCISES[0];

  const clamped = Math.max(0, Math.min(targetStep, ladder.exerciseIds.length - 1));
  const hasEquipment = (ex: Exercise) =>
    ex.requiredEquipment.every((req) => {
      if (equipment.includes(req)) return true;
      // Rings can substitute for dip_bars or pullup_bar for many progressions
      if (req === 'dip_bars' && equipment.includes('rings')) return true;
      if (req === 'pullup_bar' && equipment.includes('rings')) return true;
      return false;
    });

  for (let i = clamped; i >= 0; i--) {
    const ex = EXERCISE_MAP[ladder.exerciseIds[i]];
    if (ex && hasEquipment(ex)) return ex;
  }
  for (let i = 0; i < ladder.exerciseIds.length; i++) {
    const ex = EXERCISE_MAP[ladder.exerciseIds[i]];
    if (ex && hasEquipment(ex)) return ex;
  }
  return EXERCISE_MAP[ladder.exerciseIds[0]];
}

/**
 * Generates the user's weekly workout templates tailored to days/week, duration,
 * phase bias, equipment, and active adaptation state (e.g. Deload).
 */
export function generateWeeklySchedule(profile: UserProfile): WorkoutTemplate[] {
  const phase = TRAINING_PHASES.find((p) => p.id === profile.activePhaseId) ?? TRAINING_PHASES[0];
  const volMult = profile.adaptation.deloadActive ? 0.65 : profile.adaptation.volumeMultiplier;
  const days = Math.max(2, Math.min(6, profile.trainingDaysPerWeek));
  const duration = profile.sessionDurationMinutes;

  const isShort = duration <= 30;
  const isLong = duration >= 60;

  const scaleSets = (base: number) => Math.max(2, Math.round(base * volMult));
  const scaleRest = (base: number) =>
    phase.repRangeBias === 'low_heavy' ? Math.max(base, phase.defaultRestSec) : Math.min(base, phase.defaultRestSec + 15);

  const pick = (ladderId: string, block: PrescribedExercise['block'], extraSets = 0, note?: string): PrescribedExercise => {
    const step = profile.ladderSteps[ladderId] ?? 0;
    const ex = resolveExerciseForEquipment(ladderId, step, profile.equipment);
    const sets = scaleSets(Math.max(2, ex.defaultSets + extraSets - (isShort ? 1 : 0) + (isLong ? 1 : 0)));
    return {
      exerciseId: ex.id,
      ladderId,
      block,
      sets,
      targetMin: ex.targetMin,
      targetMax: ex.targetMax,
      metricType: ex.metricType,
      restSeconds: scaleRest(ex.restSeconds),
      note,
    };
  };

  const makeWarmup = (): PrescribedExercise[] => [
    {
      exerciseId: 'mob_wrist_prep',
      ladderId: 'ladder_mobility',
      block: 'Warm-up',
      sets: isShort ? 1 : 2,
      targetMin: 45,
      targetMax: 60,
      metricType: 'hold',
      restSeconds: 20,
    },
    {
      exerciseId: 'mob_scapular_prep',
      ladderId: 'ladder_mobility',
      block: 'Warm-up',
      sets: isShort ? 1 : 2,
      targetMin: 10,
      targetMax: 15,
      metricType: 'reps',
      restSeconds: 20,
    },
  ];

  // Decide skill ladder priority based on goals
  const wantsHandstand = profile.goals.includes('Handstands');
  const wantsLevers = profile.goals.includes('Front Lever') || profile.goals.includes('Back Lever');
  const wantsPlanche = profile.goals.includes('Planche');

  const skillLadderForPush = wantsPlanche ? 'ladder_skill_planche' : 'ladder_skill_handstand';
  const skillLadderForPull = wantsLevers && (profile.equipment.includes('pullup_bar') || profile.equipment.includes('rings'))
    ? 'ladder_skill_levers'
    : 'ladder_core';

  const fullBodyA = (dayIdx: number): WorkoutTemplate => ({
    id: `tpl_fb_a_${dayIdx}`,
    dayIndex: dayIdx,
    title: profile.adaptation.deloadActive ? 'Deload Full Body · Strength Flow' : 'Full Body A · Vertical Emphasis',
    subtitle: `${phase.name} · Vertical Push, Vertical Pull & Core`,
    focusPatterns: ['Push', 'Pull', 'Legs', 'Core'],
    estimatedMinutes: duration,
    isDeload: profile.adaptation.deloadActive,
    exercises: [
      ...makeWarmup(),
      ...(wantsHandstand || wantsPlanche ? [pick(skillLadderForPush, 'Skill & Strength', 0, 'Fresh CNS skill focus')] : []),
      pick('ladder_pull_vert', 'Skill & Strength'),
      pick('ladder_push_vert', 'Skill & Strength'),
      pick('ladder_legs', 'Conditioning'),
      pick('ladder_core', 'Core & Finisher'),
    ],
  });

  const fullBodyB = (dayIdx: number): WorkoutTemplate => ({
    id: `tpl_fb_b_${dayIdx}`,
    dayIndex: dayIdx,
    title: profile.adaptation.deloadActive ? 'Deload Full Body · Recovery Density' : 'Full Body B · Horizontal & Dip Emphasis',
    subtitle: `${phase.name} · Horizontal Push, Rows & Legs`,
    focusPatterns: ['Push', 'Pull', 'Legs', 'Core'],
    estimatedMinutes: duration,
    isDeload: profile.adaptation.deloadActive,
    exercises: [
      ...makeWarmup(),
      ...(wantsLevers ? [pick(skillLadderForPull, 'Skill & Strength', 0, 'Straight-arm control')] : []),
      pick('ladder_push_horiz', 'Skill & Strength'),
      pick('ladder_pull_horiz', 'Skill & Strength'),
      pick('ladder_dips', 'Conditioning'),
      pick('ladder_legs', 'Conditioning'),
      ...(isShort ? [] : [pick('ladder_core', 'Core & Finisher')]),
    ],
  });

  const upperDay = (dayIdx: number, variant: 'A' | 'B'): WorkoutTemplate => ({
    id: `tpl_upper_${variant}_${dayIdx}`,
    dayIndex: dayIdx,
    title: profile.adaptation.deloadActive
      ? `Deload Upper ${variant} · Joint Maintenance`
      : variant === 'A'
        ? 'Upper Strength A · Pull-up & Dip Focus'
        : 'Upper Strength B · Planche & Lever Focus',
    subtitle: `${phase.name} · Push/Pull Antagonist Pairing`,
    focusPatterns: ['Push', 'Pull', 'Skill / Isometrics'],
    estimatedMinutes: duration,
    isDeload: profile.adaptation.deloadActive,
    exercises: [
      ...makeWarmup(),
      pick(variant === 'A' ? 'ladder_skill_handstand' : 'ladder_skill_planche', 'Skill & Strength'),
      pick(variant === 'A' ? 'ladder_pull_vert' : 'ladder_skill_levers', 'Skill & Strength'),
      pick(variant === 'A' ? 'ladder_dips' : 'ladder_push_horiz', 'Conditioning'),
      pick('ladder_pull_horiz', 'Conditioning'),
      ...(isShort ? [] : [pick('ladder_push_vert', 'Conditioning')]),
    ],
  });

  const lowerCoreDay = (dayIdx: number): WorkoutTemplate => ({
    id: `tpl_lower_${dayIdx}`,
    dayIndex: dayIdx,
    title: profile.adaptation.deloadActive ? 'Deload Lower & Mobility' : 'Lower Body, Compression & Core',
    subtitle: `${phase.name} · Unilateral Legs, L-Sit & Thoracic Mobility`,
    focusPatterns: ['Legs', 'Core', 'Mobility / Warm-up'],
    estimatedMinutes: duration,
    isDeload: profile.adaptation.deloadActive,
    exercises: [
      ...makeWarmup(),
      pick('ladder_legs', 'Skill & Strength', 1),
      pick('ladder_core', 'Skill & Strength', 1),
      {
        exerciseId: 'mob_thoracic_bridge',
        ladderId: 'ladder_mobility',
        block: 'Core & Finisher',
        sets: 2,
        targetMin: 20,
        targetMax: 35,
        metricType: 'hold',
        restSeconds: 45,
      },
    ],
  });

  // Map 2..6 days onto Mon..Sat indices (0=Mon .. 6=Sun)
  if (days === 2) return [fullBodyA(0), fullBodyB(3)];
  if (days === 3) return [fullBodyA(0), fullBodyB(2), fullBodyA(4)];
  if (days === 4) return [upperDay(0, 'A'), lowerCoreDay(1), upperDay(3, 'B'), lowerCoreDay(4)];
  if (days === 5) return [upperDay(0, 'A'), lowerCoreDay(1), upperDay(2, 'B'), fullBodyA(4), lowerCoreDay(5)];
  return [upperDay(0, 'A'), lowerCoreDay(1), upperDay(2, 'B'), lowerCoreDay(3), fullBodyA(4), fullBodyB(5)];
}

/**
 * Calculates Personal Records from all logged workouts.
 */
export function computePersonalRecords(logs: WorkoutLog[]): PersonalRecord[] {
  const map: Record<string, PersonalRecord> = {};

  for (const log of logs) {
    if (log.skipped) continue;
    for (const ex of log.exercises) {
      for (const s of ex.sets) {
        if (!s.completed) continue;
        if (!map[ex.exerciseId]) {
          map[ex.exerciseId] = {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            pattern: ex.pattern,
            achievedDate: log.date,
          };
        }
        const rec = map[ex.exerciseId];
        if (s.metricType === 'reps') {
          if (rec.maxReps === undefined || s.repsOrSeconds > rec.maxReps) {
            rec.maxReps = s.repsOrSeconds;
            rec.achievedDate = log.date;
          }
        } else {
          if (rec.maxHoldSeconds === undefined || s.repsOrSeconds > rec.maxHoldSeconds) {
            rec.maxHoldSeconds = s.repsOrSeconds;
            rec.achievedDate = log.date;
          }
        }
        if (s.addedWeightKg && (rec.heaviestAddedKg === undefined || s.addedWeightKg > rec.heaviestAddedKg)) {
          rec.heaviestAddedKg = s.addedWeightKg;
          rec.achievedDate = log.date;
        }
      }
    }
  }

  return Object.values(map).sort((a, b) => b.achievedDate.localeCompare(a.achievedDate));
}

/**
 * Evaluates progression rules:
 * Rule 1 (Double Progression): Hit >= targetMax on >= 2 sets at avg RPE <= 8.5 in 2 recent sessions -> recommend Step Up!
 * Rule 2 (Auto-Deload): Latest session RPE >= 9.3 OR 2+ skipped sessions -> activate Deload (65% volume).
 */
export function evaluateProgressionRecommendations(
  profile: UserProfile,
  logs: WorkoutLog[]
): ProgressionRecommendation[] {
  const recs: ProgressionRecommendation[] = [];
  const validLogs = logs.filter((l) => !l.skipped).sort((a, b) => b.date.localeCompare(a.date));

  for (const ladder of PROGRESSION_LADDERS) {
    if (ladder.id === 'ladder_mobility') continue;
    const step = profile.ladderSteps[ladder.id] ?? 0;
    if (step >= ladder.exerciseIds.length - 1) continue;

    const currentId = ladder.exerciseIds[step];
    const nextId = ladder.exerciseIds[step + 1];
    const currentEx = EXERCISE_MAP[currentId];
    const nextEx = EXERCISE_MAP[nextId];
    if (!currentEx || !nextEx) continue;

    // Check recent logs for this exact exercise
    const matchingSessions = validLogs.filter((log) =>
      log.exercises.some((e) => e.exerciseId === currentId)
    );

    if (matchingSessions.length >= 2) {
      const lastTwo = matchingSessions.slice(0, 2);
      const qualified = lastTwo.every((session) => {
        const exLog = session.exercises.find((e) => e.exerciseId === currentId);
        if (!exLog) return false;
        const completedSets = exLog.sets.filter((s) => s.completed);
        if (completedSets.length < 2) return false;
        const avgRpe = completedSets.reduce((sum, s) => sum + s.rpe, 0) / completedSets.length;
        const hitTopCount = completedSets.filter((s) => s.repsOrSeconds >= currentEx.targetMax).length;
        return hitTopCount >= 2 && avgRpe <= 8.5;
      });

      if (qualified) {
        recs.push({
          ladderId: ladder.id,
          ladderName: ladder.name,
          currentExercise: currentEx,
          nextExercise: nextEx,
          reason: `Cleared ${currentEx.targetMax}${currentEx.metricType === 'hold' ? 's' : ' reps'} across multiple sets at RPE ≤ 8.5 in 2 sessions.`,
        });
      }
    }
  }

  return recs;
}

export function applyPostWorkoutAdaptation(
  profile: UserProfile,
  newLog: WorkoutLog
): UserProfile {
  if (newLog.skipped) {
    const skippedCount = profile.adaptation.skippedCountSinceLastLog + 1;
    const needsDeload = skippedCount >= 2;
    return {
      ...profile,
      adaptation: {
        deloadActive: needsDeload,
        deloadReason: needsDeload
          ? `${skippedCount} sessions skipped recently — volume reduced by 35% to restore momentum safely.`
          : '1 session skipped — next workout preserved at normal target.',
        volumeMultiplier: needsDeload ? 0.65 : 1.0,
        skippedCountSinceLastLog: skippedCount,
        lastAdaptedAt: new Date().toISOString(),
      },
    };
  }

  // Completed session: reset skip counter
  if (newLog.averageRpe >= 9.3) {
    return {
      ...profile,
      adaptation: {
        deloadActive: true,
        deloadReason: `Last session averaged RPE ${newLog.averageRpe.toFixed(1)} (very taxing) — Deload active: volume dialed to 65% to protect tendons & CNS.`,
        volumeMultiplier: 0.65,
        skippedCountSinceLastLog: 0,
        lastAdaptedAt: new Date().toISOString(),
      },
    };
  }

  // If user just completed a deload or normal low-RPE session, restore normal volume
  if (profile.adaptation.deloadActive && newLog.wasDeload && newLog.averageRpe <= 8.0) {
    return {
      ...profile,
      adaptation: {
        deloadActive: false,
        deloadReason: 'Deload completed cleanly — restored 100% working volume.',
        volumeMultiplier: 1.0,
        skippedCountSinceLastLog: 0,
        lastAdaptedAt: new Date().toISOString(),
      },
    };
  }

  return {
    ...profile,
    adaptation: {
      ...profile.adaptation,
      skippedCountSinceLastLog: 0,
    },
  };
}

export function createSampleAthleteData(): { profile: UserProfile; logs: WorkoutLog[] } {
  const diagnostic: DiagnosticAssessment = {
    maxPushups: 18,
    maxPullups: 6,
    deadHangSeconds: 42,
    maxDips: 9,
    hollowHoldSeconds: 38,
    maxSquats: 26,
    canHoldWallHandstandSeconds: 22,
  };
  const equipment: EquipmentType[] = ['pullup_bar', 'dip_bars', 'rings', 'resistance_bands'];
  const ladderSteps = computeInitialLadderSteps('Intermediate', diagnostic, equipment);

  const profile: UserProfile = {
    name: 'Alex Mercer',
    fitnessLevel: 'Intermediate',
    goals: ['Foundational Strength', 'Muscle-ups', 'L-sit', 'Handstands'],
    equipment,
    trainingDaysPerWeek: 4,
    sessionDurationMinutes: 45,
    diagnostic,
    ladderSteps,
    activePhaseId: 'phase_strength_skill',
    currentWeek: 3,
    adaptation: {
      deloadActive: false,
      volumeMultiplier: 1.0,
      skippedCountSinceLastLog: 0,
    },
    theme: 'light',
    onboardingCompleted: true,
    createdAt: new Date(Date.now() - 21 * 86400000).toISOString(),
  };

  const dayStr = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  const logs: WorkoutLog[] = [
    {
      id: 'log_seed_1',
      date: dayStr(14),
      startedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      durationMinutes: 42,
      title: 'Upper Strength A · Pull-up & Dip Focus',
      phaseId: 'phase_strength_skill',
      wasDeload: false,
      averageRpe: 8.0,
      notes: 'Clean chest-to-bar lockouts on sets 1-2. Focus on slower negative on dips.',
      exercises: [
        {
          exerciseId: 'pull_strict',
          exerciseName: 'Strict Pull-up',
          pattern: 'Pull',
          ladderId: 'ladder_pull_vert',
          sets: [
            { setNumber: 1, repsOrSeconds: 8, metricType: 'reps', variation: 'Standard', rpe: 7.5, completed: true },
            { setNumber: 2, repsOrSeconds: 8, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 7, metricType: 'reps', variation: 'Standard', rpe: 8.5, completed: true },
          ],
        },
        {
          exerciseId: 'dip_parallel',
          exerciseName: 'Strict Parallel Bar Dip',
          pattern: 'Push',
          ladderId: 'ladder_dips',
          sets: [
            { setNumber: 1, repsOrSeconds: 11, metricType: 'reps', variation: 'Standard', rpe: 7.5, completed: true },
            { setNumber: 2, repsOrSeconds: 10, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 10, metricType: 'reps', variation: 'Standard', rpe: 8.5, completed: true },
          ],
        },
      ],
    },
    {
      id: 'log_seed_2',
      date: dayStr(11),
      startedAt: new Date(Date.now() - 11 * 86400000).toISOString(),
      durationMinutes: 44,
      title: 'Lower Body, Compression & Core',
      phaseId: 'phase_strength_skill',
      wasDeload: false,
      averageRpe: 7.8,
      notes: 'Tuck L-sit felt solid on parallettes; kept shoulders depressed.',
      exercises: [
        {
          exerciseId: 'leg_bulgarian',
          exerciseName: 'Bulgarian Split Squat',
          pattern: 'Legs',
          ladderId: 'ladder_legs',
          sets: [
            { setNumber: 1, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 7.5, completed: true },
            { setNumber: 2, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
          ],
        },
        {
          exerciseId: 'core_one_leg_lsit',
          exerciseName: 'One-Leg Extended L-Sit',
          pattern: 'Core',
          ladderId: 'ladder_core',
          sets: [
            { setNumber: 1, repsOrSeconds: 18, metricType: 'hold', variation: 'Standard', rpe: 7.5, completed: true },
            { setNumber: 2, repsOrSeconds: 18, metricType: 'hold', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 16, metricType: 'hold', variation: 'Standard', rpe: 8.0, completed: true },
          ],
        },
      ],
    },
    {
      id: 'log_seed_3',
      date: dayStr(7),
      startedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      durationMinutes: 47,
      title: 'Upper Strength B · Planche & Lever Focus',
      phaseId: 'phase_strength_skill',
      wasDeload: false,
      averageRpe: 8.1,
      notes: 'Diamond push-ups hit 12 reps smoothly across 3 sets.',
      exercises: [
        {
          exerciseId: 'push_diamond',
          exerciseName: 'Diamond Push-up',
          pattern: 'Push',
          ladderId: 'ladder_push_horiz',
          sets: [
            { setNumber: 1, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 7.5, completed: true },
            { setNumber: 2, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 8.5, completed: true },
          ],
        },
        {
          exerciseId: 'skill_planche_lean',
          exerciseName: 'Straight-Arm Planche Lean',
          pattern: 'Skill / Isometrics',
          ladderId: 'ladder_skill_planche',
          sets: [
            { setNumber: 1, repsOrSeconds: 24, metricType: 'hold', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 2, repsOrSeconds: 22, metricType: 'hold', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 20, metricType: 'hold', variation: 'Standard', rpe: 8.5, completed: true },
          ],
        },
      ],
    },
    {
      id: 'log_seed_4',
      date: dayStr(3),
      startedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      durationMinutes: 46,
      title: 'Upper Strength A · Pull-up & Dip Focus',
      phaseId: 'phase_strength_skill',
      wasDeload: false,
      averageRpe: 8.2,
      notes: 'Diamond push-ups ready to advance to Archer Push-up! Pull-up PR: 9 reps.',
      exercises: [
        {
          exerciseId: 'pull_strict',
          exerciseName: 'Strict Pull-up',
          pattern: 'Pull',
          ladderId: 'ladder_pull_vert',
          sets: [
            { setNumber: 1, repsOrSeconds: 9, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 2, repsOrSeconds: 8, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 8, metricType: 'reps', variation: 'Standard', rpe: 8.5, completed: true },
          ],
        },
        {
          exerciseId: 'push_diamond',
          exerciseName: 'Diamond Push-up',
          pattern: 'Push',
          ladderId: 'ladder_push_horiz',
          sets: [
            { setNumber: 1, repsOrSeconds: 13, metricType: 'reps', variation: 'Standard', rpe: 7.5, completed: true },
            { setNumber: 2, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 3, repsOrSeconds: 12, metricType: 'reps', variation: 'Standard', rpe: 8.0, completed: true },
          ],
        },
        {
          exerciseId: 'skill_wall_handstand',
          exerciseName: 'Chest-to-Wall Handstand',
          pattern: 'Skill / Isometrics',
          ladderId: 'ladder_skill_handstand',
          sets: [
            { setNumber: 1, repsOrSeconds: 32, metricType: 'hold', variation: 'Standard', rpe: 8.0, completed: true },
            { setNumber: 2, repsOrSeconds: 28, metricType: 'hold', variation: 'Standard', rpe: 8.5, completed: true },
          ],
        },
      ],
    },
  ];

  return { profile, logs };
}
