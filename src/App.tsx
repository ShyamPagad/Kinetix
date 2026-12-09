import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  CalendarRange,
  Home,
  Play,
  User,
} from 'lucide-react';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { HomeTodayView } from './components/HomeTodayView';
import { ManualLogModal } from './components/ManualLogModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { ProgramsView } from './components/ProgramsView';
import { ProgressAnalyticsView } from './components/ProgressAnalyticsView';
import { SessionPlayerModal } from './components/SessionPlayerModal';
import { TRAINING_PHASES } from './data/calisthenicsCatalog';
import {
  applyPostWorkoutAdaptation,
  generateWeeklySchedule,
} from './engine/programEngine';
import { useAppInstallation } from './hooks/useAppInstallation';
import {
  APK_DOWNLOAD_PATH,
  APK_FILENAME,
  AppInstallControls,
  downloadSignedApk,
} from './components/AppInstallControls';
import {
  ProgressionRecommendation,
  UserProfile,
  WorkoutLog,
  WorkoutTemplate,
} from './types/calisthenics';
import {
  clearAllAppData,
  loadProfile,
  loadWorkoutLogs,
  saveProfile,
  saveWorkoutLogs,
} from './utils/storage';

type AppTab = 'today' | 'library' | 'programs' | 'progress' | 'profile';

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile());
  const [logs, setLogs] = useState<WorkoutLog[]>(() => loadWorkoutLogs());
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [isReassessing, setIsReassessing] = useState(false);

  const [activeSessionTemplate, setActiveSessionTemplate] = useState<WorkoutTemplate | null>(null);
  const [manualLogModalOpen, setManualLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<WorkoutLog | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const { isInstalledOnDevice } = useAppInstallation();

  // Sync dark mode class on <html>
  useEffect(() => {
    const isDark = profile?.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [profile?.theme]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const weeklySchedule = useMemo(
    () => (profile ? generateWeeklySchedule(profile) : []),
    [profile]
  );

  const todayTemplate = useMemo(() => {
    if (!weeklySchedule.length) return null;
    const jsDay = new Date().getDay();
    const idx = jsDay === 0 ? 6 : jsDay - 1;
    return (
      weeklySchedule.find((w) => w.dayIndex === idx) ??
      weeklySchedule.find((w) => w.dayIndex >= idx) ??
      weeklySchedule[0]
    );
  }, [weeklySchedule]);

  const persistProfile = (next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const persistLogs = (next: WorkoutLog[]) => {
    setLogs(next);
    saveWorkoutLogs(next);
  };

  const handleOnboardingComplete = (newProfile: UserProfile, seedLogs?: WorkoutLog[]) => {
    persistProfile(newProfile);
    if (seedLogs) {
      persistLogs(seedLogs);
    }
    setIsReassessing(false);
    setActiveTab('today');
    setToastMessage('Training plan calibrated to your baseline.');
  };

  const handleFinishSession = (newLog: WorkoutLog) => {
    const nextLogs = [newLog, ...logs];
    persistLogs(nextLogs);
    if (profile) {
      const adapted = applyPostWorkoutAdaptation(profile, newLog);
      persistProfile(adapted);
      if (adapted.adaptation.deloadActive && !profile.adaptation.deloadActive) {
        setToastMessage('High effort logged — Deload mode activated for recovery.');
      } else {
        setToastMessage('Workout saved and PRs updated.');
      }
    }
    setActiveSessionTemplate(null);
  };

  const handleSaveManualLog = (savedLog: WorkoutLog) => {
    const exists = logs.some((l) => l.id === savedLog.id);
    const nextLogs = exists
      ? logs.map((l) => (l.id === savedLog.id ? savedLog : l))
      : [savedLog, ...logs];
    persistLogs(nextLogs);

    if (!exists && profile) {
      const adapted = applyPostWorkoutAdaptation(profile, savedLog);
      persistProfile(adapted);
    }
    setManualLogModalOpen(false);
    setEditingLog(null);
    setToastMessage(exists ? 'Workout log updated.' : 'Workout logged.');
  };

  const handleDeleteLog = (logId: string) => {
    const next = logs.filter((l) => l.id !== logId);
    persistLogs(next);
    setToastMessage('Workout entry deleted.');
  };

  const handleSkipToday = (tpl: WorkoutTemplate) => {
    if (!profile) return;
    const skipLog: WorkoutLog = {
      id: `skip_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      startedAt: new Date().toISOString(),
      durationMinutes: 0,
      title: tpl.title,
      phaseId: profile.activePhaseId,
      wasDeload: false,
      averageRpe: 0,
      exercises: [],
      notes: 'Session skipped — schedule adapted.',
      skipped: true,
    };
    const nextLogs = [skipLog, ...logs];
    persistLogs(nextLogs);
    const adapted = applyPostWorkoutAdaptation(profile, skipLog);
    persistProfile(adapted);
    setToastMessage(
      adapted.adaptation.deloadActive
        ? '2+ sessions skipped — Adaptive Deload (65% volume) applied.'
        : 'Session skipped — next training day stays ready.'
    );
  };

  const handleSetLadderStep = (ladderId: string, stepIndex: number) => {
    if (!profile) return;
    persistProfile({
      ...profile,
      ladderSteps: {
        ...profile.ladderSteps,
        [ladderId]: stepIndex,
      },
    });
    setToastMessage('Progression ladder step updated.');
  };

  const handleAdvanceLadder = (rec: ProgressionRecommendation) => {
    if (!profile) return;
    const current = profile.ladderSteps[rec.ladderId] ?? 0;
    persistProfile({
      ...profile,
      ladderSteps: {
        ...profile.ladderSteps,
        [rec.ladderId]: current + 1,
      },
    });
    setToastMessage(`Advanced to ${rec.nextExercise.name}.`);
  };

  const handleSelectPhase = (phaseId: string) => {
    if (!profile) return;
    persistProfile({
      ...profile,
      activePhaseId: phaseId,
      currentWeek: 1,
    });
    setToastMessage('Training phase updated.');
  };

  const handleToggleDeload = (active: boolean) => {
    if (!profile) return;
    persistProfile({
      ...profile,
      adaptation: {
        ...profile.adaptation,
        deloadActive: active,
        volumeMultiplier: active ? 0.65 : 1.0,
        deloadReason: active ? 'Manual recovery deload enabled (65% working sets).' : undefined,
      },
    });
  };

  const handleAdvanceWeek = () => {
    if (!profile) return;
    const phase =
      TRAINING_PHASES.find((p) => p.id === profile.activePhaseId) ?? TRAINING_PHASES[0];
    const nextWeek =
      profile.currentWeek >= phase.durationWeeks ? 1 : profile.currentWeek + 1;
    persistProfile({ ...profile, currentWeek: nextWeek });
  };

  const handleToggleTheme = () => {
    if (!profile) return;
    persistProfile({
      ...profile,
      theme: profile.theme === 'dark' ? 'light' : 'dark',
    });
  };

  const handleImportBackup = (importedProfile: UserProfile, importedLogs: WorkoutLog[]) => {
    persistProfile(importedProfile);
    persistLogs(importedLogs);
    setToastMessage('Backup restored successfully.');
  };

  const handleResetAllConfirmed = () => {
    clearAllAppData();
    setProfile(null);
    setLogs([]);
    setConfirmResetOpen(false);
    setActiveTab('today');
  };

  if (!profile || !profile.onboardingCompleted || isReassessing) {
    return (
      <>
        <OnboardingWizard
          initialProfile={isReassessing ? profile : null}
          onComplete={handleOnboardingComplete}
          onCancel={isReassessing ? () => setIsReassessing(false) : undefined}
        />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'today', label: 'Today', icon: Home },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'programs', label: 'Programs', icon: CalendarRange },
    { id: 'progress', label: 'Progress', icon: Activity },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const pageTitleMap: Record<AppTab, string> = {
    today: 'Today',
    library: 'Exercise Library',
    programs: 'Training Phases',
    progress: 'Progress & PRs',
    profile: 'Profile',
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0D0F12] text-stone-900 dark:text-zinc-100 flex flex-col">
      {/* Desktop Top Bar (Strict 3-Zone Contract) */}
      <header className="hidden md:flex sticky top-0 z-30 h-16 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-stone-200 dark:border-zinc-800 px-6 lg:px-10 items-center justify-between gap-8">
        <a
          href="#today"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('today');
          }}
          className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-zinc-50 whitespace-nowrap shrink-0"
        >
          Kinetix
        </a>

        <nav className="flex items-center gap-7 text-sm font-medium text-stone-600 dark:text-zinc-400">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                activeTab === item.id
                  ? 'border-orange-600 text-stone-900 dark:text-zinc-50 font-semibold'
                  : 'border-transparent hover:text-stone-900 dark:hover:text-zinc-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => todayTemplate && setActiveSessionTemplate(todayTemplate)}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Workout</span>
          </button>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-stone-200 dark:border-zinc-800 px-4 flex items-center justify-between gap-2 pt-safe">
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className="font-display text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-50 whitespace-nowrap shrink-0"
        >
          Kinetix
        </button>
        <span className="text-sm font-semibold text-stone-700 dark:text-zinc-200 truncate">
          {pageTitleMap[activeTab]}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <AppInstallControls variant="mobile-pill" />
          <button
            type="button"
            onClick={() => todayTemplate && setActiveSessionTemplate(todayTemplate)}
            aria-label="Start today's workout"
            className="inline-flex items-center gap-1 rounded-lg bg-orange-600 text-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Train</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-24 md:pb-12">
        <div className="mb-6">
          <AppInstallControls variant="banner" />
        </div>

        {activeTab === 'today' && (
          <HomeTodayView
            profile={profile}
            logs={logs}
            onStartWorkout={(tpl) => setActiveSessionTemplate(tpl)}
            onOpenQuickLog={() => {
              setEditingLog(null);
              setManualLogModalOpen(true);
            }}
            onSkipToday={handleSkipToday}
            onAdvanceLadder={handleAdvanceLadder}
            onNavigateTab={setActiveTab}
            onResetDeload={() => handleToggleDeload(false)}
          />
        )}

        {activeTab === 'library' && (
          <ExerciseLibraryView
            profile={profile}
            onSetLadderStep={handleSetLadderStep}
          />
        )}

        {activeTab === 'programs' && (
          <ProgramsView
            profile={profile}
            logs={logs}
            onSelectPhase={handleSelectPhase}
            onStartWorkout={(tpl) => setActiveSessionTemplate(tpl)}
            onToggleDeload={handleToggleDeload}
            onAdvanceWeek={handleAdvanceWeek}
            onAdvanceLadder={handleAdvanceLadder}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressAnalyticsView
            profile={profile}
            logs={logs}
            onOpenNewLog={() => {
              setEditingLog(null);
              setManualLogModalOpen(true);
            }}
            onEditLog={(log) => {
              setEditingLog(log);
              setManualLogModalOpen(true);
            }}
            onDeleteLog={handleDeleteLog}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileSettingsView
            profile={profile}
            logs={logs}
            onReassess={() => setIsReassessing(true)}
            onToggleTheme={handleToggleTheme}
            onImportBackup={handleImportBackup}
            onResetAll={() => setConfirmResetOpen(true)}
          />
        )}

        {/* Quiet Footer (includes APK download link ONLY when not installed on device) */}
        <footer className="mt-12 pt-6 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500 dark:text-zinc-400">
          <span>Kinetix Calisthenics · Progressive Bodyweight Training</span>
          {!isInstalledOnDevice && (
            <a
              href={APK_DOWNLOAD_PATH}
              download={APK_FILENAME}
              onClick={async (e) => {
                let inIframe = false;
                try {
                  inIframe = window.self !== window.top;
                } catch {
                  inIframe = true;
                }
                if (!inIframe) return;
                e.preventDefault();
                const res = await downloadSignedApk();
                if (!res.ok && res.error) {
                  setToastMessage(res.error);
                }
              }}
              className="font-semibold text-orange-600 hover:underline"
            >
              Download Android APK ({APK_FILENAME})
            </a>
          )}
        </footer>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-stone-200 dark:border-zinc-800 grid grid-cols-5 items-center pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                active
                  ? 'text-orange-600'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" />
              <span className="text-[10px] font-medium tracking-tight mt-1">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Full-Screen Session Player Modal */}
      {activeSessionTemplate && (
        <SessionPlayerModal
          profile={profile}
          template={activeSessionTemplate}
          onFinishSession={handleFinishSession}
          onClose={() => setActiveSessionTemplate(null)}
        />
      )}

      {/* Manual / Edit Workout Log Modal */}
      {manualLogModalOpen && (
        <ManualLogModal
          profile={profile}
          existingLog={editingLog}
          onSave={handleSaveManualLog}
          onClose={() => {
            setManualLogModalOpen(false);
            setEditingLog(null);
          }}
        />
      )}

      {/* Reset Confirmation Modal (avoids window.confirm) */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900 dark:text-zinc-50">
              Reset all training data?
            </h3>
            <p className="text-sm text-stone-600 dark:text-zinc-400">
              This will clear your profile, progression steps, and workout logs on this device. Export a JSON backup first if you want to keep a copy.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl border border-stone-300 dark:border-zinc-700 px-4 py-2 text-xs font-semibold min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetAllConfirmed}
                className="rounded-xl bg-red-600 text-white px-4 py-2 text-xs font-semibold hover:bg-red-700 min-h-[44px]"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-16 md:top-20 right-4 z-50 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
