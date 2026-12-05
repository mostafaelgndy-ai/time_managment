import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Download,
  Edit3,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  blocksToCsv,
  CATEGORIES,
  CATEGORY_LIST,
  DAYS,
  DAYS_SHORT,
  formatDuration,
  formatHour12,
  TIME_OPTIONS,
} from '../data/defaultPlan';
import { CategoryKey, DayIndex, TimeBlock } from '../types/planner';

interface EditableTableProps {
  blocks: TimeBlock[];
  conflictIds: Set<string>;
  onToggleDone: (id: string) => void;
  onUpdateBlock: (id: string, patch: Partial<Omit<TimeBlock, 'id'>>) => void;
  onAddBlocks: (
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
  onDeleteBlocks: (ids: string[]) => void;
  onBulkUpdate: (ids: string[], patch: Partial<Omit<TimeBlock, 'id'>>) => void;
  onBulkShiftTime: (ids: string[], deltaHours: number) => void;
  onOpenFullEditor: (block: TimeBlock) => void;
  onStartFocus: (block: TimeBlock) => void;
}

type SortKey = 'day' | 'start' | 'duration' | 'type' | 'title' | 'done';
type SortDir = 'asc' | 'desc';

export const EditableTable: React.FC<EditableTableProps> = ({
  blocks,
  conflictIds,
  onToggleDone,
  onUpdateBlock,
  onAddBlocks,
  onDeleteBlocks,
  onBulkUpdate,
  onBulkShiftTime,
  onOpenFullEditor,
  onStartFocus,
}) => {
  const [search, setSearch] = useState('');
  const [dayFilter, setDayFilter] = useState<DayIndex | 'all'>('all');
  const [catFilter, setCatFilter] = useState<CategoryKey | 'all'>('all');
  const [onlyConflicts, setOnlyConflicts] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('day');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Inline text editing state
  const [editingCell, setEditingCell] = useState<{
    id: string;
    field: 'title' | 'sub';
    value: string;
  } | null>(null);

  // Quick-add bar state
  const [newTitle, setNewTitle] = useState('');
  const [newSub, setNewSub] = useState('');
  const [newDays, setNewDays] = useState<DayIndex[]>([0]);
  const [newStart, setNewStart] = useState(15.25);
  const [newEnd, setNewEnd] = useState(16.5);
  const [newType, setNewType] = useState<CategoryKey>('skill');

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = blocks.filter((b) => {
      if (dayFilter !== 'all' && b.day !== dayFilter) return false;
      if (catFilter !== 'all' && b.type !== catFilter) return false;
      if (onlyConflicts && !conflictIds.has(b.id)) return false;
      if (q) {
        const hay = `${b.title} ${b.sub} ${DAYS[b.day]} ${CATEGORIES[b.type].label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'day':
          cmp = a.day - b.day || a.start - b.start;
          break;
        case 'start':
          cmp = a.start - b.start || a.day - b.day;
          break;
        case 'duration':
          cmp = a.end - a.start - (b.end - b.start);
          break;
        case 'type':
          cmp = CATEGORIES[a.type].label.localeCompare(CATEGORIES[b.type].label);
          break;
        case 'title':
          cmp = a.title.localeCompare(b.title);
          break;
        case 'done':
          cmp = Number(a.done) - Number(b.done);
          break;
      }
      return cmp * mult;
    });
  }, [blocks, search, dayFilter, catFilter, onlyConflicts, conflictIds, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    filteredAndSorted.length > 0 && filteredAndSorted.every((b) => selectedIds.has(b.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredAndSorted.map((b) => b.id)));
    }
  };

  const commitInlineText = () => {
    if (!editingCell) return;
    const trimmed = editingCell.value.trim();
    if (editingCell.field === 'title') {
      if (trimmed) {
        onUpdateBlock(editingCell.id, { title: trimmed });
      }
    } else {
      onUpdateBlock(editingCell.id, { sub: trimmed });
    }
    setEditingCell(null);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const safeEnd = newEnd <= newStart ? Math.min(24, newStart + 0.5) : newEnd;
    onAddBlocks(newDays.length ? newDays : [0], {
      start: newStart,
      end: safeEnd,
      type: newType,
      title: newTitle.trim(),
      sub: newSub.trim(),
    });
    setNewTitle('');
    setNewSub('');
  };

  const toggleQuickAddDay = (d: DayIndex) => {
    setNewDays((prev) => {
      if (prev.includes(d)) {
        return prev.length > 1 ? prev.filter((x) => x !== d) : prev;
      }
      return [...prev, d].sort((a, b) => a - b);
    });
  };

  const exportCsv = () => {
    const csv = blocksToCsv(filteredAndSorted);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'weekly-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
    );
  };

  const selectedArray = useMemo(
    () => Array.from(selectedIds).filter((id) => blocks.some((b) => b.id === id)),
    [selectedIds, blocks]
  );

  const totalFilteredHours = useMemo(
    () => filteredAndSorted.reduce((acc, b) => acc + (b.end - b.start), 0),
    [filteredAndSorted]
  );

  return (
    <div className="space-y-4">
      {/* Quick-Add Multi-Day Row Form */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#17201C] dark:text-[#E8EFEA]">
              Quick Add Schedule Rows
            </h2>
            <p className="text-xs text-[#64746E] dark:text-[#8E9E97]">
              Add a block across one or multiple days at once, or click any table cell below to edit directly.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setNewDays([0, 1, 2, 3, 4, 5, 6])}
              className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
            >
              All Days
            </button>
            <span className="text-[#CBD3CE] dark:text-[#36443D]">·</span>
            <button
              type="button"
              onClick={() => setNewDays([1, 2, 3, 4])}
              className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
            >
              College (Sun–Wed)
            </button>
            <span className="text-[#CBD3CE] dark:text-[#36443D]">·</span>
            <button
              type="button"
              onClick={() => setNewDays([0, 5, 6])}
              className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
            >
              Free (Sat, Thu, Fri)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-medium text-[#64746E] dark:text-[#8E9E97] mb-1">
              Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Deep Study"
              className="w-full h-10 px-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/35"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium text-[#64746E] dark:text-[#8E9E97] mb-1">
              Notes
            </label>
            <input
              type="text"
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              placeholder="Optional detail"
              className="w-full h-10 px-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/35"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium text-[#64746E] dark:text-[#8E9E97] mb-1">
              Category
            </label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as CategoryKey)}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm"
            >
              {CATEGORY_LIST.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:col-span-3">
            <div>
              <label className="block text-[11px] font-medium text-[#64746E] dark:text-[#8E9E97] mb-1">
                Start
              </label>
              <select
                value={newStart}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const dur = Math.max(0.25, newEnd - newStart);
                  setNewStart(val);
                  setNewEnd(Math.min(24, val + dur));
                }}
                className="w-full h-10 px-2 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-xs font-mono-tabular"
              >
                {TIME_OPTIONS.slice(0, -1).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64746E] dark:text-[#8E9E97] mb-1">
                End
              </label>
              <select
                value={newEnd}
                onChange={(e) => setNewEnd(Number(e.target.value))}
                className="w-full h-10 px-2 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-xs font-mono-tabular"
              >
                {TIME_OPTIONS.filter((o) => o.value > newStart).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add ({newDays.length} {newDays.length === 1 ? 'Day' : 'Days'})
            </button>
          </div>
        </div>

        {/* Multi-day selector row */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {DAYS_SHORT.map((lbl, idx) => {
            const dIdx = idx as DayIndex;
            const active = newDays.includes(dIdx);
            return (
              <button
                key={lbl}
                type="button"
                onClick={() => toggleQuickAddDay(dIdx)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700 dark:bg-teal-600 dark:border-teal-600'
                    : 'bg-[#FAFBF9] dark:bg-[#101614] text-[#52605A] dark:text-[#A3B3AC] border-[#E1E5E0] dark:border-[#28332E]'
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>
      </form>

      {/* Filter & Export Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-[#64746E] dark:text-[#8E9E97] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter table rows..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm"
            />
          </div>

          <select
            value={dayFilter}
            onChange={(e) =>
              setDayFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as DayIndex))
            }
            aria-label="Filter by day"
            className="h-10 px-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-xs font-medium"
          >
            <option value="all">All Days</option>
            {DAYS.map((d, idx) => (
              <option key={d} value={idx}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as CategoryKey | 'all')}
            aria-label="Filter by category"
            className="h-10 px-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-xs font-medium"
          >
            <option value="all">All Categories</option>
            {CATEGORY_LIST.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          {conflictIds.size > 0 && (
            <button
              type="button"
              onClick={() => setOnlyConflicts((v) => !v)}
              className={`h-10 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                onlyConflicts
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {conflictIds.size} Conflicts
            </button>
          )}
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <span className="text-xs font-mono-tabular text-[#64746E] dark:text-[#8E9E97]">
            {filteredAndSorted.length} rows · {formatDuration(totalFilteredHours)}
          </span>
          <button
            type="button"
            onClick={exportCsv}
            className="h-10 px-3.5 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] hover:bg-[#EFF2EE] dark:hover:bg-[#1D2622] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Bulk Action Bar (appears when rows are checked) */}
      {selectedArray.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#17201C] dark:bg-[#1F2B26] text-white rounded-2xl px-4 py-2.5 border border-[#2C3A33]">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold font-mono-tabular">
              {selectedArray.length} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs text-white/70 hover:text-white underline"
            >
              Clear selection
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onBulkUpdate(selectedArray, { done: true })}
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
            >
              Mark Done
            </button>
            <button
              type="button"
              onClick={() => onBulkUpdate(selectedArray, { done: false })}
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
            >
              Mark Pending
            </button>
            <button
              type="button"
              onClick={() => onBulkShiftTime(selectedArray, -0.5)}
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono-tabular"
            >
              -30m
            </button>
            <button
              type="button"
              onClick={() => onBulkShiftTime(selectedArray, 0.5)}
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono-tabular"
            >
              +30m
            </button>
            <select
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                onBulkUpdate(selectedArray, { type: e.target.value as CategoryKey });
                e.target.value = '';
              }}
              aria-label="Bulk change category"
              className="h-8 px-2 rounded-lg bg-white/10 text-white text-xs border border-white/15"
            >
              <option value="" disabled className="text-black">
                Set Category...
              </option>
              {CATEGORY_LIST.map((c) => (
                <option key={c.key} value={c.key} className="text-black">
                  {c.shortLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                onDeleteBlocks(selectedArray);
                setSelectedIds(new Set());
              }}
              className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Desktop Spreadsheet Editable Table */}
      <div className="hidden md:block bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto planner-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E5E0] dark:border-[#28332E] bg-[#FAFBF9] dark:bg-[#141A17] text-xs font-semibold text-[#52605A] dark:text-[#9AA9A2]">
                <th className="w-10 py-3 px-3 text-center">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all visible rows"
                    className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
                  />
                </th>
                <th className="w-16 py-3 px-2">
                  <button
                    type="button"
                    onClick={() => handleSort('done')}
                    className="inline-flex items-center gap-1 hover:text-[#17201C] dark:hover:text-white"
                  >
                    Done {renderSortIcon('done')}
                  </button>
                </th>
                <th className="w-32 py-3 px-2">
                  <button
                    type="button"
                    onClick={() => handleSort('day')}
                    className="inline-flex items-center gap-1 hover:text-[#17201C] dark:hover:text-white"
                  >
                    Day {renderSortIcon('day')}
                  </button>
                </th>
                <th className="w-32 py-3 px-2">
                  <button
                    type="button"
                    onClick={() => handleSort('start')}
                    className="inline-flex items-center gap-1 hover:text-[#17201C] dark:hover:text-white"
                  >
                    Start {renderSortIcon('start')}
                  </button>
                </th>
                <th className="w-32 py-3 px-2">End</th>
                <th className="w-24 py-3 px-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('duration')}
                    className="inline-flex items-center gap-1 hover:text-[#17201C] dark:hover:text-white ml-auto"
                  >
                    Dur {renderSortIcon('duration')}
                  </button>
                </th>
                <th className="w-36 py-3 px-2">
                  <button
                    type="button"
                    onClick={() => handleSort('type')}
                    className="inline-flex items-center gap-1 hover:text-[#17201C] dark:hover:text-white"
                  >
                    Category {renderSortIcon('type')}
                  </button>
                </th>
                <th className="min-w-[180px] py-3 px-2">
                  <button
                    type="button"
                    onClick={() => handleSort('title')}
                    className="inline-flex items-center gap-1 hover:text-[#17201C] dark:hover:text-white"
                  >
                    Title {renderSortIcon('title')}
                  </button>
                </th>
                <th className="min-w-[160px] py-3 px-2">Notes</th>
                <th className="w-28 py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1EE] dark:divide-[#232D28] text-sm">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-sm text-[#64746E] dark:text-[#8E9E97]">
                    No schedule blocks match the current filters.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((block) => {
                  const isSelected = selectedIds.has(block.id);
                  const isConflict = conflictIds.has(block.id);
                  const cat = CATEGORIES[block.type];
                  const isEditingTitle =
                    editingCell?.id === block.id && editingCell.field === 'title';
                  const isEditingSub =
                    editingCell?.id === block.id && editingCell.field === 'sub';

                  return (
                    <tr
                      key={block.id}
                      className={`h-11 transition-colors ${
                        isSelected
                          ? 'bg-teal-50/70 dark:bg-teal-950/25'
                          : 'hover:bg-[#F7F9F7] dark:hover:bg-[#1B231F]'
                      } ${block.done ? 'opacity-65' : ''}`}
                    >
                      <td className="px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(block.id)}
                          aria-label={`Select ${block.title}`}
                          className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
                        />
                      </td>

                      <td className="px-2">
                        <button
                          type="button"
                          onClick={() => onToggleDone(block.id)}
                          aria-label={block.done ? 'Mark as pending' : 'Mark as done'}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                            block.done
                              ? 'bg-teal-700 border-teal-700 text-white'
                              : 'border-[#CBD3CE] dark:border-[#36443D] hover:border-teal-600'
                          }`}
                        >
                          {block.done && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </td>

                      <td className="px-2">
                        <select
                          value={block.day}
                          onChange={(e) =>
                            onUpdateBlock(block.id, { day: Number(e.target.value) as DayIndex })
                          }
                          aria-label="Day"
                          className="w-full h-8 px-1.5 rounded-lg bg-transparent hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                        >
                          {DAYS.map((d, idx) => (
                            <option key={d} value={idx} className="bg-white dark:bg-[#161D1A]">
                              {d}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-2">
                        <select
                          value={block.start}
                          onChange={(e) => {
                            const nextStart = Number(e.target.value);
                            const dur = Math.max(0.25, block.end - block.start);
                            onUpdateBlock(block.id, {
                              start: nextStart,
                              end: Math.min(24, nextStart + dur),
                            });
                          }}
                          aria-label="Start time"
                          className="w-full h-8 px-1.5 rounded-lg bg-transparent hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                        >
                          {TIME_OPTIONS.slice(0, -1).map((o) => (
                            <option key={o.value} value={o.value} className="bg-white dark:bg-[#161D1A]">
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-2">
                        <select
                          value={block.end}
                          onChange={(e) =>
                            onUpdateBlock(block.id, { end: Number(e.target.value) })
                          }
                          aria-label="End time"
                          className="w-full h-8 px-1.5 rounded-lg bg-transparent hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                        >
                          {TIME_OPTIONS.filter((o) => o.value > block.start).map((o) => (
                            <option key={o.value} value={o.value} className="bg-white dark:bg-[#161D1A]">
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-2 text-right font-mono-tabular text-xs text-[#52605A] dark:text-[#9AA9A2]">
                        <div className="inline-flex items-center justify-end gap-1">
                          {isConflict && (
                            <span
                              title="Overlaps with another block on the same day"
                              className="text-rose-600 dark:text-rose-400 inline-flex items-center gap-0.5 font-sans font-medium"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                            </span>
                          )}
                          <span>{formatDuration(block.end - block.start)}</span>
                        </div>
                      </td>

                      <td className="px-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: cat.dotColor }}
                          />
                          <select
                            value={block.type}
                            onChange={(e) =>
                              onUpdateBlock(block.id, { type: e.target.value as CategoryKey })
                            }
                            aria-label="Category"
                            className="w-full h-8 px-1 rounded-lg bg-transparent hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                          >
                            {CATEGORY_LIST.map((c) => (
                              <option key={c.key} value={c.key} className="bg-white dark:bg-[#161D1A]">
                                {c.shortLabel}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td className="px-2">
                        {isEditingTitle ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingCell.value}
                            onChange={(e) =>
                              setEditingCell({ ...editingCell, value: e.target.value })
                            }
                            onBlur={commitInlineText}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitInlineText();
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-full h-8 px-2 rounded-lg border border-teal-600 bg-white dark:bg-[#101614] text-xs font-medium focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingCell({ id: block.id, field: 'title', value: block.title })
                            }
                            className={`w-full text-left px-2 py-1 rounded-lg hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] text-xs font-semibold truncate ${
                              block.done ? 'line-through' : ''
                            }`}
                          >
                            {block.title}
                          </button>
                        )}
                      </td>

                      <td className="px-2">
                        {isEditingSub ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingCell.value}
                            onChange={(e) =>
                              setEditingCell({ ...editingCell, value: e.target.value })
                            }
                            onBlur={commitInlineText}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitInlineText();
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-full h-8 px-2 rounded-lg border border-teal-600 bg-white dark:bg-[#101614] text-xs focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingCell({ id: block.id, field: 'sub', value: block.sub || '' })
                            }
                            className="w-full text-left px-2 py-1 rounded-lg hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] text-xs text-[#64746E] dark:text-[#8E9E97] truncate"
                          >
                            {block.sub || <span className="opacity-45">Add note...</span>}
                          </button>
                        )}
                      </td>

                      <td className="px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onStartFocus(block)}
                            title="Start focus timer"
                            aria-label={`Start focus timer for ${block.title}`}
                            className="w-7 h-7 rounded-lg text-[#52605A] dark:text-[#9AA9A2] hover:text-teal-700 dark:hover:text-teal-300 hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] flex items-center justify-center"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenFullEditor(block)}
                            title="Open full editor"
                            aria-label={`Edit ${block.title}`}
                            className="w-7 h-7 rounded-lg text-[#52605A] dark:text-[#9AA9A2] hover:text-[#17201C] dark:hover:text-white hover:bg-[#EFF2EE] dark:hover:bg-[#222C27] flex items-center justify-center"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteBlocks([block.id])}
                            title="Delete block"
                            aria-label={`Delete ${block.title}`}
                            className="w-7 h-7 rounded-lg text-[#52605A] dark:text-[#9AA9A2] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Touch-Friendly Editable List Rows (< md) */}
      <div className="md:hidden space-y-2.5">
        {filteredAndSorted.length === 0 ? (
          <div className="bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-8 text-center text-sm text-[#64746E]">
            No schedule blocks match the current filters.
          </div>
        ) : (
          filteredAndSorted.map((block) => {
            const cat = CATEGORIES[block.type];
            const isConflict = conflictIds.has(block.id);
            return (
              <div
                key={block.id}
                className={`bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-3.5 space-y-2.5 ${
                  block.done ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleDone(block.id)}
                    className="min-h-[44px] flex items-center gap-3 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                        block.done
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-[#CBD3CE] dark:border-[#36443D]'
                      }`}
                    >
                      {block.done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold truncate ${
                          block.done ? 'line-through' : ''
                        }`}
                      >
                        {block.title}
                      </div>
                      <div className="text-xs text-[#64746E] dark:text-[#8E9E97] font-mono-tabular">
                        {DAYS_SHORT[block.day]} · {formatHour12(block.start)} –{' '}
                        {formatHour12(block.end)} · {cat.shortLabel}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenFullEditor(block)}
                      aria-label={`Edit ${block.title}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#52605A] dark:text-[#9AA9A2] hover:bg-[#EFF2EE] dark:hover:bg-[#222C27]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {isConflict && (
                  <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Overlaps another block on {DAYS[block.day]}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
