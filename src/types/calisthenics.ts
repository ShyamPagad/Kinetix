export type FitnessLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type PrimaryGoal =
  | 'Foundational Strength'
  | 'Hypertrophy'
  | 'Endurance'
  | 'Pull-ups'
  | 'Dips'
  | 'Handstands'
  | 'Muscle-ups'
  | 'L-sit'
  | 'Front Lever'
  | 'Back Lever'
  | 'Planche';

export type EquipmentType =
  | 'none'
  | 'pullup_bar'
  | 'dip_bars'
  | 'rings'
  | 'resistance_bands'
  | 'weight_vest';

export type MovementPattern =
  | 'Push'
  | 'Pull'
  | 'Legs'
  | 'Core'
  | 'Skill / Isometrics'
  | 'Mobility / Warm-up';

export type DifficultyTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type ExerciseMetricType = 'reps' | 'hold';

export type VariationAdjustment =
  | 'Standard'
  | 'Light Band Assist'
  | 'Heavy Band Assist'
  | 'Feet Elevated'
  | 'Incline / Reduced Leverage'
  | 'Rings Instability'
  | 'Slow Eccentric (4s)'
  | 'Added Weight';

export interface Exercise {
  id: string;
  name: string;
  ladderId: string;
  stepIndex: number;
  pattern: MovementPattern;
  tier: DifficultyTier;
  metricType: ExerciseMetricType;
  targetMin: number; // min reps or hold seconds
  targetMax: number; // max reps or hold seconds
  defaultSets: number;
  restSeconds: number;
  requiredEquipment: EquipmentType[]; // empty array means bodyweight only
  prerequisites: string[];
  targetMuscles: string[];
  instructions: string[];
  formCues: string[];
  leverageNotes: string;
}

export interface ProgressionLadder {
  id: string;
  name: string;
  pattern: MovementPattern;
  description: string;
  goalTag?: PrimaryGoal;
  exerciseIds: string[]; // ordered from easiest regression to hardest progression
}

export interface DiagnosticAssessment {
  maxPushups: number; // 0 if cannot do standard
  maxPullups: number; // 0 if cannot do strict
  deadHangSeconds: number;
  maxDips: number;
  hollowHoldSeconds: number;
  maxSquats: number;
  canHoldWallHandstandSeconds: number;
}

export interface TrainingPhase {
  id: string;
  name: string;
  focus: 'Conditioning & Hypertrophy' | 'Foundational Strength' | 'Strength & Skill' | 'Peak Isometric Mastery';
  durationWeeks: number;
  description: string;
  repRangeBias: 'high' | 'moderate' | 'low_heavy';
  defaultRestSec: number;
  recommendedFor: FitnessLevel[];
}

export interface AdaptationState {
  deloadActive: boolean;
  deloadReason?: string;
  volumeMultiplier: number; // 1.0 normal, 0.65 deload, 0.85 fatigue adjustment
  skippedCountSinceLastLog: number;
  lastAdaptedAt?: string;
}

export interface UserProfile {
  name: string;
  fitnessLevel: FitnessLevel;
  goals: PrimaryGoal[];
  equipment: EquipmentType[];
  trainingDaysPerWeek: number; // 2..6
  sessionDurationMinutes: number; // 20..75
  diagnostic: DiagnosticAssessment;
  ladderSteps: Record<string, number>; // ladderId -> current stepIndex
  activePhaseId: string;
  currentWeek: number;
  adaptation: AdaptationState;
  theme: 'light' | 'dark';
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface PrescribedExercise {
  exerciseId: string;
  ladderId: string;
  block: 'Warm-up' | 'Skill & Strength' | 'Conditioning' | 'Core & Finisher';
  sets: number;
  targetMin: number;
  targetMax: number;
  metricType: ExerciseMetricType;
  restSeconds: number;
  note?: string;
}

export interface WorkoutTemplate {
  id: string;
  dayIndex: number; // 0..6
  title: string;
  subtitle: string;
  focusPatterns: MovementPattern[];
  estimatedMinutes: number;
  isDeload?: boolean;
  exercises: PrescribedExercise[];
}

export interface LoggedSet {
  setNumber: number;
  repsOrSeconds: number;
  metricType: ExerciseMetricType;
  variation: VariationAdjustment;
  addedWeightKg?: number;
  rpe: number; // 6..10
  completed: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  exerciseName: string;
  pattern: MovementPattern;
  ladderId: string;
  sets: LoggedSet[];
}

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: string;
  durationMinutes: number;
  title: string;
  phaseId: string;
  wasDeload: boolean;
  averageRpe: number;
  exercises: LoggedExercise[];
  notes: string;
  skipped?: boolean;
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  pattern: MovementPattern;
  maxReps?: number;
  maxHoldSeconds?: number;
  heaviestAddedKg?: number;
  achievedDate: string;
}

export interface ProgressionRecommendation {
  ladderId: string;
  ladderName: string;
  currentExercise: Exercise;
  nextExercise: Exercise;
  reason: string;
}
