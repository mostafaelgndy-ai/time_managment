import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
} from 'lucide-react';
import {
  CATEGORIES,
  DAYS,
  DAYS_SHORT,
  formatDuration,
  formatHour12,
  getTodayDayIndex,
} from '../data/defaultPlan';
import { DayIndex, FocusState, TimeBlock } from '../types/planner';

interface TodayAgendaProps {
  blocks: TimeBlock[];
  conflictIds: Set<string>;
  focus: FocusState;
  onToggleDone: (id: string) => void;
  onEditBlock: (block: TimeBlock) => void;
  onCreateBlock: (day: DayIndex) => void;
  onStartFocus: (block: TimeBlock, customMins?: number) => void;
  onToggleFocusRunning: () => void;
  onStopFocus: () => void;
  onSetFocusPreset: (mins: number) => void;
}

export const TodayAgenda: React.FC<TodayAgendaProps> = ({
  blocks,
  conflictIds,
  focus,
  onToggleDone,
  onEditBlock,
  onCreateBlock,
  onStartFocus,
  onToggleFocusRunning,
  onStopFocus,
  onSetFocusPreset,
}) => {
  const todayIdx = useMemo(() => getTodayDayIndex(), []);
  const [selectedDay, setSelectedDay] = useState<DayIndex>(todayIdx);
  const [nowHour, setNowHour] = useState(() => {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setNowHour(d.getHours() + d.getMinutes() / 60);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const dayBlocks = useMemo(
    () =>
      blocks
        .filter((b) => b.day === selectedDay)
        .sort((a, b) => a.start - b.start || a.end - b.end),
    [blocks, selectedDay]
  );

  const stats = useMemo(() => {
    const totalHours = dayBlocks.reduce((s, b) => s + (b.end - b.start), 0);
    const doneBlocks = dayBlocks.filter((b) => b.done);
    const doneHours = doneBlocks.reduce((s, b) => s + (b.end - b.start), 0);
    const pct = dayBlocks.length ? Math.round((doneBlocks.length / dayBlocks.length) * 100) : 0;
    return {
      totalCount: dayBlocks.length,
      doneCount: doneBlocks.length,
      totalHours,
      doneHours,
      pct,
    };
  }, [dayBlocks]);

  const currentOrNext = useMemo(() => {
    if (selectedDay !== todayIdx) return null;
    const active = dayBlocks.find((b) => nowHour >= b.start && nowHour < b.end);
    if (active) return { kind: 'now' as const, block: active };
    const upcoming = dayBlocks.find((b) => b.start > nowHour && !b.done);
    if (upcoming) return { kind: 'next' as const, block: upcoming };
    return null;
  }, [dayBlocks, nowHour, selectedDay, todayIdx]);

  const focusedBlock = useMemo(
    () => (focus.blockId ? blocks.find((b) => b.id === focus.blockId) || null : null),
    [blocks, focus.blockId]
  );

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Progress ring math
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (stats.pct / 100) * circumference;

  return (
    <div className="space-y-4">
      {/* Horizontal Saturday–Friday Day Scroller */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 planner-scroll">
        {DAYS_SHORT.map((short, idx) => {
          const dIdx = idx as DayIndex;
          const isSelected = selectedDay === dIdx;
          const isToday = dIdx === todayIdx;
          const count = blocks.filter((b) => b.day === dIdx).length;
          return (
            <button
              key={short}
              type="button"
              onClick={() => setSelectedDay(dIdx)}
              className={`min-h-[48px] min-w-[74px] px-3.5 py-2 rounded-2xl border flex flex-col items-center justify-center transition-colors shrink-0 ${
                isSelected
                  ? 'bg-[#17201C] text-white border-[#17201C] dark:bg-teal-600 dark:border-teal-600'
                  : 'bg-white dark:bg-[#161D1A] text-[#4A5751] dark:text-[#A3B3AC] border-[#E1E5E0] dark:border-[#28332E] hover:border-teal-600/50'
              }`}
            >
              <span className="text-xs font-semibold">
                {short}
                {isToday ? ' · Now' : ''}
              </span>
              <span className="text-[11px] font-mono-tabular opacity-75">
                {count} blocks
              </span>
            </button>
          );
        })}
      </div>

      {/* Top Grid: Summary + Live Focus Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Daily Completion & Next Block Card */}
        <div className="lg:col-span-7 bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#64746E] dark:text-[#8E9E97]">
                {DAYS[selectedDay]} {selectedDay === todayIdx ? '· Today' : ''}
              </p>
              <h2 className="text-xl font-bold text-[#17201C] dark:text-[#E8EFEA] mt-0.5">
                {stats.doneCount} of {stats.totalCount} blocks completed
              </h2>
              <p className="text-xs font-mono-tabular text-[#64746E] dark:text-[#8E9E97] mt-1">
                {formatDuration(stats.doneHours)} done · {formatDuration(stats.totalHours)} scheduled
              </p>
            </div>

            <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 60 60">
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-[#E6EAE6] dark:text-[#26312C]"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="text-teal-700 dark:text-teal-400 transition-all duration-300"
                />
              </svg>
              <span className="absolute text-xs font-bold font-mono-tabular">
                {stats.pct}%
              </span>
            </div>
          </div>

          {currentOrNext ? (
            <div className="pt-3 border-t border-[#EEF1EE] dark:border-[#232D28] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  {currentOrNext.kind === 'now' ? 'Happening now' : 'Up next'}
                </span>
                <div className="text-sm font-semibold text-[#17201C] dark:text-[#E8EFEA] truncate">
                  {currentOrNext.block.title}
                </div>
                <div className="text-xs font-mono-tabular text-[#64746E] dark:text-[#8E9E97]">
                  {formatHour12(currentOrNext.block.start)} –{' '}
                  {formatHour12(currentOrNext.block.end)} ·{' '}
                  {CATEGORIES[currentOrNext.block.type].shortLabel}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartFocus(currentOrNext.block)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  Focus Now
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-3 border-t border-[#EEF1EE] dark:border-[#232D28] flex items-center justify-between gap-3 text-xs text-[#64746E] dark:text-[#8E9E97]">
              <span>
                {selectedDay === todayIdx
                  ? 'No active or upcoming blocks remaining for today.'
                  : `Previewing ${DAYS[selectedDay]}'s schedule.`}
              </span>
              <button
                type="button"
                onClick={() => onCreateBlock(selectedDay)}
                className="text-teal-700 dark:text-teal-400 font-medium inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Block
              </button>
            </div>
          )}
        </div>

        {/* Live Focus Timer Card */}
        <div className="lg:col-span-5 bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-[#64746E] dark:text-[#8E9E97]">
                Focus Timer · {focus.completedMinutesToday}m logged today
              </span>
              <h3 className="text-sm font-semibold text-[#17201C] dark:text-[#E8EFEA] truncate mt-0.5">
                {focusedBlock ? focusedBlock.title : 'Pick any block or preset'}
              </h3>
            </div>
            {focusedBlock && (
              <button
                type="button"
                onClick={onStopFocus}
                title="Clear focused block"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#64746E] hover:bg-[#EFF2EE] dark:hover:bg-[#222C27]"
              >
                <Square className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <div className="text-4xl font-bold font-mono-tabular tracking-tight text-[#17201C] dark:text-[#E8EFEA]">
              {formatTimer(focus.secondsRemaining)}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleFocusRunning}
                className="min-h-[44px] px-4 rounded-xl bg-[#17201C] dark:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                {focus.running ? (
                  <>
                    <Pause className="w-4 h-4" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" /> Start
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onSetFocusPreset(Math.round(focus.totalSeconds / 60))}
                aria-label="Reset timer"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] flex items-center justify-center text-[#52605A] dark:text-[#A3B3AC] hover:bg-[#EFF2EE] dark:hover:bg-[#222C27]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pt-1">
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onSetFocusPreset(m)}
                className={`flex-1 min-h-[34px] rounded-lg text-xs font-mono-tabular border transition-colors ${
                  Math.round(focus.totalSeconds / 60) === m
                    ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-600 text-teal-800 dark:text-teal-300 font-semibold'
                    : 'border-[#E1E5E0] dark:border-[#28332E] text-[#64746E] dark:text-[#8E9E97] hover:bg-[#F3F5F2] dark:hover:bg-[#1D2622]'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Native Tactile Agenda List */}
      <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E1E5E0] dark:border-[#28332E] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#17201C] dark:text-[#E8EFEA]">
            {DAYS[selectedDay]} Timeline
          </h3>
          <button
            type="button"
            onClick={() => onCreateBlock(selectedDay)}
            className="min-h-[38px] px-3 rounded-xl bg-[#EFF2EE] dark:bg-[#222C27] text-xs font-medium text-[#17201C] dark:text-[#E8EFEA] inline-flex items-center gap-1.5 hover:opacity-85"
          >
            <Plus className="w-3.5 h-3.5" />
            Add to {DAYS_SHORT[selectedDay]}
          </button>
        </div>

        {dayBlocks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#64746E] dark:text-[#8E9E97]">
              No blocks scheduled for {DAYS[selectedDay]}.
            </p>
            <button
              type="button"
              onClick={() => onCreateBlock(selectedDay)}
              className="min-h-[44px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Create First Block
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF1EE] dark:divide-[#232D28]">
            {dayBlocks.map((block) => {
              const cat = CATEGORIES[block.type];
              const isNow =
                selectedDay === todayIdx && nowHour >= block.start && nowHour < block.end;
              const isConflict = conflictIds.has(block.id);
              const isFocused = focus.blockId === block.id;

              return (
                <div
                  key={block.id}
                  className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    isNow ? 'bg-rose-50/50 dark:bg-rose-950/15' : 'hover:bg-[#FAFBF9] dark:hover:bg-[#1B231F]'
                  } ${block.done ? 'opacity-60' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleDone(block.id)}
                    className="min-h-[44px] flex items-center gap-3.5 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        block.done
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-[#CBD3CE] dark:border-[#36443D]'
                      }`}
                    >
                      {block.done && <Check className="w-3.5 h-3.5" />}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: cat.dotColor }}
                        />
                        <span
                          className={`text-sm font-semibold truncate ${
                            block.done ? 'line-through' : ''
                          }`}
                        >
                          {block.title}
                        </span>
                        {isNow && (
                          <span className="text-xs font-medium text-rose-600 dark:text-rose-400 shrink-0">
                            · Live
                          </span>
                        )}
                        {isFocused && (
                          <span className="text-xs font-medium text-teal-700 dark:text-teal-400 shrink-0">
                            · Focusing
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular mt-0.5 truncate">
                        {formatHour12(block.start)} – {formatHour12(block.end)} ·{' '}
                        {formatDuration(block.end - block.start)} · {cat.shortLabel}
                        {block.sub ? ` · ${block.sub}` : ''}
                      </div>
                      {isConflict && (
                        <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Time overlap with another block
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartFocus(block)}
                      aria-label={`Focus on ${block.title}`}
                      title="Start focus timer"
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#52605A] dark:text-[#A3B3AC] hover:text-teal-700 dark:hover:text-teal-300 hover:bg-[#EFF2EE] dark:hover:bg-[#222C27]"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBlock(block)}
                      aria-label={`Edit ${block.title}`}
                      title="Edit block"
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#52605A] dark:text-[#A3B3AC] hover:text-[#17201C] dark:hover:text-white hover:bg-[#EFF2EE] dark:hover:bg-[#222C27]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
