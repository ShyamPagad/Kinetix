import { UserProfile, WorkoutLog } from '../types/calisthenics';

const PROFILE_KEY = 'kinetix_calisthenics_profile_v1';
const LOGS_KEY = 'kinetix_calisthenics_logs_v1';

export function loadProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to persist profile:', err);
  }
}

export function loadWorkoutLogs(): WorkoutLog[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkoutLog[]) : [];
  } catch {
    return [];
  }
}

export function saveWorkoutLogs(logs: WorkoutLog[]): void {
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch (err) {
    console.error('Failed to persist workout logs:', err);
  }
}

export function clearAllAppData(): void {
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(LOGS_KEY);
  } catch (err) {
    console.error('Failed to clear storage:', err);
  }
}
