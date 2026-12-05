import React, { useEffect, useState } from 'react';
import { Check, Copy, Play, Trash2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CATEGORY_LIST,
  DAYS,
  DAYS_SHORT,
  formatDuration,
  formatHour12,
  TIME_OPTIONS,
} from '../data/defaultPlan';
import { CategoryKey, DayIndex, TimeBlock } from '../types/planner';

interface BlockEditorModalProps {
  open: boolean;
  editingBlock: TimeBlock | null;
  defaultDay?: DayIndex;
  defaultStart?: number;
  onClose: () => void;
  onSaveEdit: (id: string, patch: Partial<Omit<TimeBlock, 'id'>>) => void;
  onCreate: (
    days: DayIndex[],
    data: {
      start: number;
      end: number;
      type: CategoryKey;
      title: string;
      sub?: string;
      priority?: 'normal' | 'high';
    }
  ) => void;
  onDelete: (ids: string[]) => void;
  onDuplicateToDays: (sourceId: string, targetDays: DayIndex[]) => void;
  onStartFocus: (block: TimeBlock) => void;
}

export const BlockEditorModal: React.FC<BlockEditorModalProps> = ({
  open,
  editingBlock,
  defaultDay = 0,
  defaultStart = 9,
  onClose,
  onSaveEdit,
  onCreate,
  onDelete,
  onDuplicateToDays,
  onStartFocus,
}) => {
  const [title, setTitle] = useState('');
  const [sub, setSub] = useState('');
  const [type, setType] = useState<CategoryKey>('skill');
  const [day, setDay] = useState<DayIndex>(defaultDay);
  const [selectedDays, setSelectedDays] = useState<DayIndex[]>([defaultDay]);
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(Math.min(24, defaultStart + 1));
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');
  const [done, setDone] = useState(false);
  const [showDuplicate, setShowDuplicate] = useState(false);
  const [dupDays, setDupDays] = useState<DayIndex[]>([]);

  useEffect(() => {
    if (!open) return;
    setShowDuplicate(false);
    setDupDays([]);
    if (editingBlock) {
      setTitle(editingBlock.title);
      setSub(editingBlock.sub);
      setType(editingBlock.type);
      setDay(editingBlock.day);
      setSelectedDays([editingBlock.day]);
      setStart(editingBlock.start);
      setEnd(editingBlock.end);
      setPriority(editingBlock.priority || 'normal');
      setDone(editingBlock.done);
    } else {
      setTitle('');
      setSub('');
      setType('skill');
      setDay(defaultDay);
      setSelectedDays([defaultDay]);
      setStart(defaultStart);
      setEnd(Math.min(24, defaultStart + 1));
      setPriority('normal');
      setDone(false);
    }
  }, [open, editingBlock, defaultDay, defaultStart]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const toggleDayInList = (d: DayIndex, list: DayIndex[], setter: (v: DayIndex[]) => void) => {
    if (list.includes(d)) {
      if (list.length === 1 && !editingBlock) return; // keep at least 1 day when creating
      setter(list.filter((x) => x !== d));
    } else {
      setter([...list, d].sort((a, b) => a - b));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeEnd = end <= start ? Math.min(24, start + 0.5) : end;
    if (editingBlock) {
      onSaveEdit(editingBlock.id, {
        day,
        start,
        end: safeEnd,
        type,
        title: title.trim() || 'Untitled block',
        sub: sub.trim(),
        priority,
        done,
      });
    } else {
      onCreate(selectedDays.length ? selectedDays : [day], {
        start,
        end: safeEnd,
        type,
        title: title.trim() || 'Untitled block',
        sub: sub.trim(),
        priority,
      });
    }
    onClose();
  };

  const durationHours = Math.max(0.25, end - start);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="block-editor-title"
            className="relative z-10 w-full max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] shadow-2xl overflow-hidden"
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#CBD3CE] dark:bg-[#36443D]" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E1E5E0] dark:border-[#28332E] shrink-0">
              <div>
                <h2
                  id="block-editor-title"
                  className="text-base font-semibold text-[#17201C] dark:text-[#E8EFEA]"
                >
                  {editingBlock ? 'Edit Time Block' : 'Add Time Block'}
                </h2>
                <p className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular">
                  {editingBlock ? DAYS[day] : `${selectedDays.length} ${selectedDays.length === 1 ? 'day' : 'days'}`} ·{' '}
                  {formatHour12(start)} – {formatHour12(end > start ? end : start + 0.5)} ({formatDuration(durationHours)})
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#64746E] hover:text-[#17201C] dark:text-[#8E9E97] dark:hover:text-white hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] mb-1.5">
                  Block Title
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Machine Learning, College, Gym..."
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm text-[#17201C] dark:text-[#E8EFEA] focus:outline-none focus:ring-2 focus:ring-teal-600/40 focus:border-teal-600"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] mb-1.5">
                  Notes / Focus Detail
                </label>
                <input
                  type="text"
                  value={sub}
                  onChange={(e) => setSub(e.target.value)}
                  placeholder="Optional topic, room, or deliverable"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm text-[#17201C] dark:text-[#E8EFEA] focus:outline-none focus:ring-2 focus:ring-teal-600/40 focus:border-teal-600"
                />
              </div>

              {/* Day(s) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#52605A] dark:text-[#9AA9A2]">
                    {editingBlock ? 'Day' : 'Days'}
                  </label>
                  {!editingBlock && (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedDays([0, 1, 2, 3, 4, 5, 6])}
                        className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                      >
                        All
                      </button>
                      <span className="text-[#CBD3CE] dark:text-[#36443D]">·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedDays([1, 2, 3, 4])}
                        className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                      >
                        College
                      </button>
                      <span className="text-[#CBD3CE] dark:text-[#36443D]">·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedDays([0, 5, 6])}
                        className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                      >
                        Free
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {DAYS_SHORT.map((label, idx) => {
                    const dIdx = idx as DayIndex;
                    const active = editingBlock ? day === dIdx : selectedDays.includes(dIdx);
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() =>
                          editingBlock
                            ? setDay(dIdx)
                            : toggleDayInList(dIdx, selectedDays, setSelectedDays)
                        }
                        className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors border ${
                          active
                            ? 'bg-teal-700 text-white border-teal-700 dark:bg-teal-600 dark:border-teal-600'
                            : 'bg-[#F4F6F4] dark:bg-[#1D2622] text-[#4A5751] dark:text-[#A3B3AC] border-[#E1E5E0] dark:border-[#28332E] hover:border-teal-600/50'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Start & End Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] mb-1.5">
                    Start Time
                  </label>
                  <select
                    value={start}
                    onChange={(e) => {
                      const nextStart = Number(e.target.value);
                      const dur = Math.max(0.25, end - start);
                      setStart(nextStart);
                      setEnd(Math.min(24, nextStart + dur));
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm font-mono-tabular text-[#17201C] dark:text-[#E8EFEA] focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                  >
                    {TIME_OPTIONS.slice(0, -1).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] mb-1.5">
                    End Time
                  </label>
                  <select
                    value={end}
                    onChange={(e) => setEnd(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm font-mono-tabular text-[#17201C] dark:text-[#E8EFEA] focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                  >
                    {TIME_OPTIONS.filter((opt) => opt.value > start).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] mb-1.5">
                  Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CATEGORY_LIST.map((cat) => {
                    const active = type === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setType(cat.key)}
                        className={`min-h-[40px] px-3 py-2 rounded-xl border text-left flex items-center gap-2 text-xs font-medium transition-all ${
                          active
                            ? `${cat.blockClasses} ring-2 ring-teal-600/40`
                            : 'bg-[#FAFBF9] dark:bg-[#101614] border-[#E1E5E0] dark:border-[#28332E] text-[#4A5751] dark:text-[#A3B3AC] hover:bg-[#EFF2EE] dark:hover:bg-[#1D2622]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: cat.dotColor }}
                        />
                        <span className="truncate">{cat.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Priority & Done state (when editing) */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFF2EE] dark:bg-[#101614] border border-[#E1E5E0] dark:border-[#28332E]">
                  <button
                    type="button"
                    onClick={() => setPriority('normal')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      priority === 'normal'
                        ? 'bg-white dark:bg-[#1D2622] text-[#17201C] dark:text-white shadow-xs'
                        : 'text-[#64746E] dark:text-[#8E9E97]'
                    }`}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('high')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      priority === 'high'
                        ? 'bg-white dark:bg-[#1D2622] text-amber-700 dark:text-amber-300 shadow-xs'
                        : 'text-[#64746E] dark:text-[#8E9E97]'
                    }`}
                  >
                    Key Priority
                  </button>
                </div>

                {editingBlock && (
                  <button
                    type="button"
                    onClick={() => setDone((d) => !d)}
                    className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                      done
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-[#FAFBF9] dark:bg-[#101614] border-[#D7DDD8] dark:border-[#2E3A34] text-[#4A5751] dark:text-[#A3B3AC]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {done ? 'Completed' : 'Mark Done'}
                  </button>
                )}
              </div>

              {/* Duplicate to other days section */}
              {editingBlock && showDuplicate && (
                <div className="p-3.5 rounded-xl bg-[#F4F6F4] dark:bg-[#101614] border border-[#E1E5E0] dark:border-[#28332E] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#17201C] dark:text-[#E8EFEA]">
                      Copy this block to other days
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDuplicate(false)}
                      className="text-xs text-[#64746E] hover:text-[#17201C] dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {DAYS_SHORT.map((label, idx) => {
                      const dIdx = idx as DayIndex;
                      const isSelf = dIdx === editingBlock.day;
                      const active = dupDays.includes(dIdx);
                      return (
                        <button
                          key={label}
                          type="button"
                          disabled={isSelf}
                          onClick={() => toggleDayInList(dIdx, dupDays, setDupDays)}
                          className={`min-h-[36px] rounded-lg text-xs font-medium border ${
                            isSelf
                              ? 'opacity-35 cursor-not-allowed border-[#E1E5E0] dark:border-[#28332E]'
                              : active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white dark:bg-[#1D2622] border-[#D7DDD8] dark:border-[#2E3A34] text-[#4A5751] dark:text-[#A3B3AC]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={dupDays.length === 0}
                    onClick={() => {
                      onDuplicateToDays(editingBlock.id, dupDays);
                      onClose();
                    }}
                    className="w-full h-9 rounded-lg bg-teal-700 text-white text-xs font-medium disabled:opacity-40 hover:bg-teal-800 transition-colors"
                  >
                    Copy to {dupDays.length} {dupDays.length === 1 ? 'Day' : 'Days'}
                  </button>
                </div>
              )}

              {/* Footer Actions */}
              <div className="pt-2 border-t border-[#E1E5E0] dark:border-[#28332E] flex flex-wrap items-center justify-between gap-2">
                {editingBlock ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete([editingBlock.id]);
                        onClose();
                      }}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDuplicate((v) => !v)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#4A5751] dark:text-[#A3B3AC] hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] flex items-center gap-1.5 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onStartFocus(editingBlock);
                        onClose();
                      }}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 flex items-center gap-1.5 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Focus
                    </button>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-[#52605A] dark:text-[#A3B3AC] hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
                  >
                    {editingBlock ? 'Save Changes' : 'Add to Schedule'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
