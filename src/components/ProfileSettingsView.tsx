import React, { useRef } from 'react';
import { Download, Moon, RefreshCw, Sun, Trash2, Upload } from 'lucide-react';
import { EQUIPMENT_LABELS } from '../data/calisthenicsCatalog';
import { UserProfile, WorkoutLog } from '../types/calisthenics';
import { AppInstallControls } from './AppInstallControls';

interface ProfileSettingsViewProps {
  profile: UserProfile;
  logs: WorkoutLog[];
  onReassess: () => void;
  onToggleTheme: () => void;
  onImportBackup: (profile: UserProfile, logs: WorkoutLog[]) => void;
  onResetAll: () => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  profile,
  logs,
  onReassess,
  onToggleTheme,
  onImportBackup,
  onResetAll,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const payload = JSON.stringify({ profile, logs, exportedAt: new Date().toISOString() }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kinetix-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.profile && Array.isArray(parsed.logs)) {
          onImportBackup(parsed.profile, parsed.logs);
        }
      } catch {
        // Ignore malformed file
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-zinc-50">
            Athlete Profile & Settings
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
            Manage equipment, recalibrate your diagnostic baseline, export backups, or toggle appearance.
          </p>
        </div>

        <button
          type="button"
          onClick={onReassess}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2.5 text-sm font-semibold hover:bg-stone-800 dark:hover:bg-zinc-200 min-h-[44px] shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Update Level & Re-Assess</span>
        </button>
      </div>

      {/* Athlete Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50">
            Training Profile
          </h3>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between py-1.5 border-b border-stone-100 dark:border-zinc-800">
              <dt className="text-stone-500 dark:text-zinc-400">Athlete</dt>
              <dd className="font-semibold text-stone-900 dark:text-zinc-100">{profile.name}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-stone-100 dark:border-zinc-800">
              <dt className="text-stone-500 dark:text-zinc-400">Tier</dt>
              <dd className="font-semibold text-orange-600">{profile.fitnessLevel}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-stone-100 dark:border-zinc-800">
              <dt className="text-stone-500 dark:text-zinc-400">Weekly Cadence</dt>
              <dd className="font-mono-tabular font-semibold text-stone-900 dark:text-zinc-100">
                {profile.trainingDaysPerWeek} days · {profile.sessionDurationMinutes} min
              </dd>
            </div>
            <div className="py-1.5 border-b border-stone-100 dark:border-zinc-800">
              <dt className="text-stone-500 dark:text-zinc-400 mb-1">Primary Goals</dt>
              <dd className="font-medium text-stone-800 dark:text-zinc-200">
                {profile.goals.join(' · ')}
              </dd>
            </div>
            <div className="py-1.5">
              <dt className="text-stone-500 dark:text-zinc-400 mb-1">Available Equipment</dt>
              <dd className="font-medium text-stone-800 dark:text-zinc-200">
                {profile.equipment.map((e) => EQUIPMENT_LABELS[e]).join(' · ')}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50">
            Baseline Diagnostic & Preferences
          </h3>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-3">
              <dt className="text-stone-500 dark:text-zinc-400">Max Push-ups</dt>
              <dd className="font-mono-tabular text-lg font-bold mt-0.5">
                {profile.diagnostic.maxPushups}
              </dd>
            </div>
            <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-3">
              <dt className="text-stone-500 dark:text-zinc-400">Max Pull-ups</dt>
              <dd className="font-mono-tabular text-lg font-bold mt-0.5">
                {profile.diagnostic.maxPullups}
              </dd>
            </div>
            <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-3">
              <dt className="text-stone-500 dark:text-zinc-400">Max Dips</dt>
              <dd className="font-mono-tabular text-lg font-bold mt-0.5">
                {profile.diagnostic.maxDips}
              </dd>
            </div>
            <div className="rounded-xl bg-[#F8F7F4] dark:bg-zinc-950 p-3">
              <dt className="text-stone-500 dark:text-zinc-400">Hollow Hold</dt>
              <dd className="font-mono-tabular text-lg font-bold mt-0.5">
                {profile.diagnostic.hollowHoldSeconds}s
              </dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
            >
              {profile.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-orange-400" />
                  <span>Switch to Daylight Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" />
                  <span>Switch to Dark Mode</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[44px]"
            >
              <Upload className="w-4 h-4" />
              <span>Import Backup</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset All Data</span>
            </button>
          </div>
        </section>
      </div>

      {/* Studio APK Download Link & PWA Install Card (automatically hidden once installed on device) */}
      <AppInstallControls variant="card" />
    </div>
  );
};
