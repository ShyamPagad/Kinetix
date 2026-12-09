import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Edit3,
  List,
  Plus,
  Trash2,
} from 'lucide-react';
import { EXERCISE_MAP, LADDER_MAP, PROGRESSION_LADDERS } from '../data/calisthenicsCatalog';
import { computePersonalRecords } from '../engine/programEngine';
import { MovementPattern, UserProfile, WorkoutLog } from '../types/calisthenics';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  logs: WorkoutLog[];
  onOpenNewLog: () => void;
  onEditLog: (log: WorkoutLog) => void;
  onDeleteLog: (logId: string) => void;
}

const PATTERN_LIST: MovementPattern[] = [
  'Push',
  'Pull',
  'Legs',
  'Core',
  'Skill / Isometrics',
];

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({
  profile,
  logs,
  onOpenNewLog,
  onEditLog,
  onDeleteLog,
}) => {
  const [historyMode, setHistoryMode] = useState<'list' | 'calendar'>('list');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);

  const personalRecords = useMemo(() => computePersonalRecords(logs), [logs]);

  const sortedLogs = useMemo(
    () => [...logs].sort((a, b) => b.date.localeCompare(a.date)),
    [logs]
  );

  // Weekly frequency & training minutes over last 6 weeks
  const weeklyChartData = useMemo(() => {
    const now = new Date();
    const weeks: { label: string; sessions: number; minutes: number }[] = [];

    for (let w = 5; w >= 0; w--) {
      const start = new Date(now);
      const dayOfWeek = start.getDay() === 0 ? 6 : start.getDay() - 1;
      start.setDate(start.getDate() - dayOfWeek - w * 7);
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      const weekLogs = logs.filter((l) => {
        if (l.skipped) return false;
        const d = new Date(l.date + 'T12:00:00');
        return d >= start && d <= end;
      });

      const label = `${start.getMonth() + 1}/${start.getDate()}`;
      weeks.push({
        label,
        sessions: weekLogs.length,
        minutes: weekLogs.reduce((s, l) => s + l.durationMinutes, 0),
      });
    }
    return weeks;
  }, [logs]);

  const maxWeeklyMinutes = Math.max(60, ...weeklyChartData.map((w) => w.minutes));

  // Recent RPE & Set Volume trend
  const rpeTrend = useMemo(() => {
    const active = sortedLogs.filter((l) => !l.skipped).slice(0, 10).reverse();
    return active.map((l) => ({
      date: l.date.slice(5),
      rpe: l.averageRpe,
      sets: l.exercises.reduce((sum, e) => sum + e.sets.filter((s) => s.completed).length, 0),
    }));
  }, [sortedLogs]);

  // Pattern distribution
  const patternSets = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of PATTERN_LIST) counts[p] = 0;
    for (const log of logs) {
      if (log.skipped) continue;
      for (const ex of log.exercises) {
        if (counts[ex.pattern] !== undefined) {
          counts[ex.pattern] += ex.sets.filter((s) => s.completed).length;
        }
      }
    }
    const maxSets = Math.max(1, ...Object.values(counts));
    return PATTERN_LIST.map((p) => ({
      pattern: p,
      sets: counts[p],
      pct: Math.round((counts[p] / maxSets) * 100),
    }));
  }, [logs]);

  // Calendar grid for calendarMonth
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { dateStr: string | null; dayNum: number | null; logs: WorkoutLog[] }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: null, dayNum: null, logs: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr,
        dayNum: d,
        logs: logs.filter((l) => l.date === dateStr),
      });
    }
    return cells;
  }, [calendarMonth, logs]);

  const totalCompleted = logs.filter((l) => !l.skipped).length;
  const totalMinutes = logs
    .filter((l) => !l.skipped)
    .reduce((sum, l) => sum + l.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-zinc-50 text-balance">
            Progress Tracking & Performance Analytics
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-zinc-400">
            Personal records, skill progression milestones, volume trends, and editable workout history.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewLog}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 text-sm font-semibold transition-colors min-h-[44px] shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Log Workout</span>
        </button>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="text-xs text-stone-500 dark:text-zinc-400">Completed Workouts</div>
          <div className="font-mono-tabular text-2xl font-bold text-stone-900 dark:text-zinc-50 mt-1">
            {totalCompleted}
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="text-xs text-stone-500 dark:text-zinc-400">Total Training Time</div>
          <div className="font-mono-tabular text-2xl font-bold text-stone-900 dark:text-zinc-50 mt-1">
            {totalMinutes} min
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="text-xs text-stone-500 dark:text-zinc-400">Tracked PRs</div>
          <div className="font-mono-tabular text-2xl font-bold text-stone-900 dark:text-zinc-50 mt-1">
            {personalRecords.length}
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="text-xs text-stone-500 dark:text-zinc-400">Current Level</div>
          <div className="text-2xl font-bold text-orange-600 mt-1">{profile.fitnessLevel}</div>
        </div>
      </div>

      {/* Charts Row: Weekly Minutes Bar Chart + RPE & Set Trend SVG */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50">
                Weekly Training Time & Frequency
              </h3>
              <p className="text-xs text-stone-500 dark:text-zinc-400">Last 6 weeks (minutes & session count)</p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-44 pt-4">
            {weeklyChartData.map((w) => {
              const barPct = Math.max(6, Math.round((w.minutes / maxWeeklyMinutes) * 100));
              return (
                <div key={w.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="font-mono-tabular text-[11px] font-semibold text-stone-700 dark:text-zinc-300">
                    {w.minutes}m
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end bg-stone-100 dark:bg-zinc-800 rounded-lg overflow-hidden">
                    <div
                      className="w-full bg-orange-600 rounded-t-lg transition-all duration-300"
                      style={{ height: `${w.minutes === 0 ? 4 : barPct}%` }}
                    />
                  </div>
                  <div className="text-center">
                    <div className="font-mono-tabular text-[10px] text-stone-500 dark:text-zinc-400">
                      {w.label}
                    </div>
                    <div className="font-mono-tabular text-[10px] font-semibold text-stone-700 dark:text-zinc-300">
                      {w.sessions}×
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50">
              Effort (RPE) & Movement Pattern Balance
            </h3>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Recent session RPE trajectory & total working sets per pattern
            </p>
          </div>

          {rpeTrend.length >= 2 ? (
            <div className="space-y-1">
              <svg viewBox="0 0 320 90" className="w-full h-24 overflow-visible">
                {[6, 8, 10].map((val) => {
                  const y = 78 - ((val - 5) / 5) * 68;
                  return (
                    <g key={val}>
                      <line
                        x1="24"
                        x2="312"
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        className="text-stone-200 dark:text-zinc-800"
                      />
                      <text
                        x="2"
                        y={y + 3}
                        fontSize="9"
                        fill="currentColor"
                        className="text-stone-400 font-mono"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}
                <polyline
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={rpeTrend
                    .map((pt, i) => {
                      const x = 30 + (i / Math.max(1, rpeTrend.length - 1)) * 276;
                      const y = 78 - ((Math.min(10, Math.max(5, pt.rpe)) - 5) / 5) * 68;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {rpeTrend.map((pt, i) => {
                  const x = 30 + (i / Math.max(1, rpeTrend.length - 1)) * 276;
                  const y = 78 - ((Math.min(10, Math.max(5, pt.rpe)) - 5) / 5) * 68;
                  return <circle key={i} cx={x} cy={y} r="3.5" fill="#EA580C" />;
                })}
              </svg>
            </div>
          ) : (
            <div className="h-20 flex items-center justify-center text-xs text-stone-500 dark:text-zinc-400 bg-[#F8F7F4] dark:bg-zinc-950 rounded-xl">
              Log at least 2 sessions to plot your RPE trend curve.
            </div>
          )}

          <div className="space-y-2 pt-1">
            {patternSets.map((item) => (
              <div key={item.pattern} className="flex items-center gap-3 text-xs">
                <span className="w-28 text-stone-600 dark:text-zinc-400 truncate">
                  {item.pattern}
                </span>
                <div className="flex-1 h-2 rounded-full bg-stone-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-stone-900 dark:bg-zinc-200 rounded-full"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <span className="w-12 text-right font-mono-tabular font-semibold text-stone-700 dark:text-zinc-300">
                  {item.sets} sets
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Personal Records & Skill Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50">
              Personal Records (Max Reps, Longest Hold & Added Load)
            </h3>
          </div>

          {personalRecords.length === 0 ? (
            <div className="py-8 text-center text-sm text-stone-500 dark:text-zinc-400">
              Complete or log a workout to start tracking Personal Records.
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {personalRecords.map((pr) => (
                <div
                  key={pr.exerciseId}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100 truncate">
                      {pr.exerciseName}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400">
                      {pr.pattern} · {pr.achievedDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 font-mono-tabular text-sm font-bold text-orange-600 shrink-0">
                    {pr.maxReps !== undefined && <span>{pr.maxReps} reps</span>}
                    {pr.maxHoldSeconds !== undefined && <span>{pr.maxHoldSeconds}s hold</span>}
                    {pr.heaviestAddedKg !== undefined && pr.heaviestAddedKg > 0 && (
                      <span className="text-stone-900 dark:text-zinc-100">
                        +{pr.heaviestAddedKg} kg
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-orange-600" />
            <h3 className="text-base font-bold text-stone-900 dark:text-zinc-50">
              Skill Ladder Milestones
            </h3>
          </div>

          <div className="space-y-3">
            {PROGRESSION_LADDERS.filter((l) => l.id !== 'ladder_mobility').map((ladder) => {
              const step = profile.ladderSteps[ladder.id] ?? 0;
              const ex = EXERCISE_MAP[ladder.exerciseIds[step]];
              const pct = Math.round(((step + 1) / ladder.exerciseIds.length) * 100);
              return (
                <div key={ladder.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-800 dark:text-zinc-200 truncate pr-2">
                      {ex?.name}
                    </span>
                    <span className="font-mono-tabular text-stone-500 dark:text-zinc-400 shrink-0">
                      {step + 1}/{ladder.exerciseIds.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-orange-600 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Workout History (Calendar & Chronological List with Edit / Delete) */}
      <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-zinc-50">
              Workout History
            </h3>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Inspect, edit, or delete logged sessions across your training calendar.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F1F0EC] dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-xl">
            <button
              type="button"
              onClick={() => setHistoryMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] ${
                historyMode === 'list'
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-50 shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] ${
                historyMode === 'calendar'
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-50 shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
          </div>
        </div>

        {historyMode === 'calendar' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1)
                  )
                }
                aria-label="Previous month"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-zinc-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-stone-900 dark:text-zinc-50">
                {calendarMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1)
                  )
                }
                aria-label="Next month"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-zinc-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-stone-500 dark:text-zinc-400">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
              {calendarDays.map((cell, i) => {
                if (!cell.dateStr) {
                  return <div key={`empty-${i}`} className="h-12" />;
                }
                const hasCompleted = cell.logs.some((l) => !l.skipped);
                const hasSkipped = cell.logs.some((l) => l.skipped);
                const selected = selectedCalendarDate === cell.dateStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() =>
                      setSelectedCalendarDate(
                        selected ? null : cell.dateStr
                      )
                    }
                    className={`h-12 rounded-xl border flex flex-col items-center justify-center font-mono-tabular text-xs transition-colors ${
                      selected
                        ? 'border-orange-600 bg-orange-50 dark:bg-orange-950/30 text-stone-900 dark:text-zinc-50'
                        : hasCompleted
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold'
                          : hasSkipped
                            ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300'
                            : 'border-stone-100 dark:border-zinc-800 text-stone-700 dark:text-zinc-300'
                    }`}
                  >
                    <span>{cell.dayNum}</span>
                    {cell.logs.length > 0 && (
                      <span className="text-[9px] font-normal">
                        {hasCompleted ? 'Done' : 'Skip'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filtered or Full Chronological List */}
        <div className="divide-y divide-stone-100 dark:divide-zinc-800">
          {sortedLogs
            .filter((l) =>
              historyMode === 'calendar' && selectedCalendarDate
                ? l.date === selectedCalendarDate
                : true
            )
            .map((log) => (
              <div
                key={log.id}
                className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
                    <span className="font-mono-tabular font-semibold text-stone-700 dark:text-zinc-300">
                      {log.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    {log.skipped ? (
                      <span className="font-semibold text-amber-600">Skipped Session</span>
                    ) : (
                      <>
                        <span className="font-mono-tabular">{log.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Avg RPE {log.averageRpe}</span>
                        {log.wasDeload && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700 dark:text-amber-400 font-medium">
                              Deload
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </div>

                  <h4 className="text-base font-bold text-stone-900 dark:text-zinc-50">
                    {log.title}
                  </h4>

                  {!log.skipped && log.exercises.length > 0 && (
                    <div className="text-xs text-stone-600 dark:text-zinc-400 space-y-0.5 pt-1">
                      {log.exercises.map((ex, i) => {
                        const completedSets = ex.sets.filter((s) => s.completed);
                        const best = completedSets.reduce(
                          (m, s) => Math.max(m, s.repsOrSeconds),
                          0
                        );
                        const variationUsed = completedSets[0]?.variation ?? 'Standard';
                        return (
                          <div key={`${ex.exerciseId}-${i}`}>
                            <span className="font-medium text-stone-800 dark:text-zinc-200">
                              {ex.exerciseName}:
                            </span>{' '}
                            <span className="font-mono-tabular">
                              {completedSets.length} sets (best {best}
                              {completedSets[0]?.metricType === 'hold' ? 's' : ' reps'})
                            </span>
                            {variationUsed !== 'Standard' && ` · ${variationUsed}`}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {log.notes && (
                    <p className="text-xs italic text-stone-500 dark:text-zinc-400 pt-1">
                      “{log.notes}”
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!log.skipped && (
                    <button
                      type="button"
                      onClick={() => onEditLog(log)}
                      aria-label="Edit workout log"
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[40px]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    aria-label="Delete workout log"
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[40px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}

          {sortedLogs.length === 0 && (
            <div className="py-8 text-center text-sm text-stone-500 dark:text-zinc-400">
              No workouts logged yet. Start today’s session or log a past workout.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
