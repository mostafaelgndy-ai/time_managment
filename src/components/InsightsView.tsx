import React, { useMemo } from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_LIST,
  DAYS,
  DAYS_SHORT,
  formatDuration,
  formatHour12,
} from '../data/defaultPlan';
import { TimeBlock } from '../types/planner';

interface InsightsViewProps {
  blocks: TimeBlock[];
  conflictIds: Set<string>;
  focusMinutesToday: number;
  onJumpToTableConflicts: () => void;
  onEditBlock: (block: TimeBlock) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  blocks,
  conflictIds,
  focusMinutesToday,
  onJumpToTableConflicts,
  onEditBlock,
}) => {
  const summary = useMemo(() => {
    const totalHours = blocks.reduce((acc, b) => acc + (b.end - b.start), 0);
    const doneBlocks = blocks.filter((b) => b.done);
    const doneHours = doneBlocks.reduce((acc, b) => acc + (b.end - b.start), 0);
    const skillHours = blocks
      .filter((b) => b.type === 'skill')
      .reduce((acc, b) => acc + (b.end - b.start), 0);
    const gymHours = blocks
      .filter((b) => b.type === 'gym')
      .reduce((acc, b) => acc + (b.end - b.start), 0);

    const byCategory = CATEGORY_LIST.map((cat) => {
      const items = blocks.filter((b) => b.type === cat.key);
      const hours = items.reduce((a, b) => a + (b.end - b.start), 0);
      const completed = items.filter((b) => b.done).length;
      const pct = totalHours > 0 ? Math.round((hours / totalHours) * 100) : 0;
      return { cat, count: items.length, completed, hours, pct };
    }).sort((a, b) => b.hours - a.hours);

    const byDay = DAYS.map((name, idx) => {
      const items = blocks.filter((b) => b.day === idx);
      const hours = items.reduce((a, b) => a + (b.end - b.start), 0);
      const done = items.filter((b) => b.done).length;
      return { name, short: DAYS_SHORT[idx], count: items.length, done, hours };
    });

    const maxDayHours = Math.max(1, ...byDay.map((d) => d.hours));

    return {
      totalHours,
      doneHours,
      doneCount: doneBlocks.length,
      totalCount: blocks.length,
      skillHours,
      gymHours,
      byCategory,
      byDay,
      maxDayHours,
    };
  }, [blocks]);

  const conflictBlocks = useMemo(
    () =>
      blocks
        .filter((b) => conflictIds.has(b.id))
        .sort((a, b) => a.day - b.day || a.start - b.start),
    [blocks, conflictIds]
  );

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-4">
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97]">Weekly Planned</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1 text-[#17201C] dark:text-[#E8EFEA]">
            {formatDuration(summary.totalHours)}
          </div>
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular mt-1">
            {summary.totalCount} total blocks
          </div>
        </div>

        <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-4">
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97]">Completed This Week</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1 text-teal-700 dark:text-teal-400">
            {summary.totalCount ? Math.round((summary.doneCount / summary.totalCount) * 100) : 0}%
          </div>
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular mt-1">
            {summary.doneCount}/{summary.totalCount} blocks · {formatDuration(summary.doneHours)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-4">
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97]">Deep Skills Focus</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1 text-[#17201C] dark:text-[#E8EFEA]">
            {formatDuration(summary.skillHours)}
          </div>
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97] mt-1">
            ML, AI Agents, Unreal Engine
          </div>
        </div>

        <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-4">
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97]">Gym & Focus Log</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1 text-[#17201C] dark:text-[#E8EFEA]">
            {formatDuration(summary.gymHours)}
          </div>
          <div className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular mt-1">
            {focusMinutesToday}m timer focus today
          </div>
        </div>
      </div>

      {/* Category Breakdown + Daily Load */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Category Time Allocation */}
        <div className="lg:col-span-7 bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#17201C] dark:text-[#E8EFEA]">
              Time Allocation by Category
            </h3>
            <p className="text-xs text-[#64746E] dark:text-[#8E9E97]">
              Weekly hours and block completion across all 7 schedule categories.
            </p>
          </div>

          <div className="space-y-3">
            {summary.byCategory.map(({ cat, count, completed, hours, pct }) => (
              <div key={cat.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: cat.dotColor }}
                    />
                    <span className="font-medium text-[#17201C] dark:text-[#E8EFEA] truncate">
                      {cat.label}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-[#52605A] dark:text-[#9AA9A2] shrink-0">
                    {formatDuration(hours)} · {pct}% · {completed}/{count} done
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[#EFF2EE] dark:bg-[#222C27] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: cat.dotColor,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Daily Workload Sat–Fri */}
        <div className="lg:col-span-5 bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#17201C] dark:text-[#E8EFEA]">
              Daily Schedule Load
            </h3>
            <p className="text-xs text-[#64746E] dark:text-[#8E9E97]">
              Total scheduled hours per day from Saturday to Friday.
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {summary.byDay.map((d) => {
              const heightPct = Math.round((d.hours / summary.maxDayHours) * 100);
              return (
                <div key={d.name} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-mono-tabular text-[#52605A] dark:text-[#9AA9A2]">
                    {d.hours.toFixed(1)}h
                  </span>
                  <div className="w-full max-w-[34px] flex-1 bg-[#EFF2EE] dark:bg-[#222C27] rounded-xl flex items-end overflow-hidden">
                    <div
                      className="w-full bg-teal-700 dark:bg-teal-500 rounded-xl transition-all duration-300"
                      style={{ height: `${Math.max(8, heightPct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-[#17201C] dark:text-[#E8EFEA]">
                    {d.short}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Overlap / Conflict Audit */}
      <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-base font-semibold text-[#17201C] dark:text-[#E8EFEA] flex items-center gap-2">
              {conflictBlocks.length > 0 && (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              )}
              Schedule Overlap Check
            </h3>
            <p className="text-xs text-[#64746E] dark:text-[#8E9E97]">
              {conflictBlocks.length === 0
                ? 'Zero overlapping blocks detected across your entire week.'
                : `${conflictBlocks.length} blocks overlap with another block on the same day.`}
            </p>
          </div>
          {conflictBlocks.length > 0 && (
            <button
              type="button"
              onClick={onJumpToTableConflicts}
              className="min-h-[38px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              Fix in Editable Table
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {conflictBlocks.length > 0 && (
          <div className="divide-y divide-[#EEF1EE] dark:divide-[#232D28]">
            {conflictBlocks.map((b) => (
              <div
                key={b.id}
                className="py-2.5 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[#17201C] dark:text-[#E8EFEA]">
                    {b.title}
                  </span>
                  <span className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular ml-2">
                    {DAYS[b.day]} · {formatHour12(b.start)} – {formatHour12(b.end)} ·{' '}
                    {CATEGORIES[b.type].shortLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onEditBlock(b)}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline shrink-0"
                >
                  Reschedule
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
