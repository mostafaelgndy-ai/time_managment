import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Moon,
  Pause,
  Play,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Sun,
  Table2,
  Undo2,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BlockEditorModal } from './components/BlockEditorModal';
import { EditableTable } from './components/EditableTable';
import { InsightsView } from './components/InsightsView';
import { TodayAgenda } from './components/TodayAgenda';
import { WeeklyGrid } from './components/WeeklyGrid';
import { formatDuration, getTodayDayIndex } from './data/defaultPlan';
import { usePlannerStore } from './hooks/usePlannerStore';
import { ActiveTab, DayIndex, TimeBlock } from './types/planner';

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'grid', label: 'Weekly Grid', shortLabel: 'Grid', icon: CalendarDays },
  { id: 'today', label: 'Today & Focus', shortLabel: 'Today', icon: Clock },
  { id: 'table', label: 'Editable Table', shortLabel: 'Table', icon: Table2 },
  { id: 'insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
];

export default function App() {
  const store = usePlannerStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('grid');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [modalDefaultDay, setModalDefaultDay] = useState<DayIndex>(() => getTodayDayIndex());
  const [modalDefaultStart, setModalDefaultStart] = useState<number>(9);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const weeklyStats = useMemo(() => {
    const total = store.blocks.length;
    const done = store.blocks.filter((b) => b.done).length;
    const hours = store.blocks.reduce((sum, b) => sum + (b.end - b.start), 0);
    return { total, done, hours };
  }, [store.blocks]);

  // Global keyboard shortcuts (Undo / Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (inInput) return;
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (inInput) return;
        e.preventDefault();
        store.redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);

  const openCreateModal = (day?: DayIndex, startHour?: number) => {
    setEditingBlock(null);
    setModalDefaultDay(day ?? getTodayDayIndex());
    setModalDefaultStart(startHour ?? 9);
    setEditorOpen(true);
  };

  const openEditModal = (block: TimeBlock) => {
    setEditingBlock(block);
    setEditorOpen(true);
  };

  const handleExportJson = () => {
    const data = JSON.stringify(store.blocks, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cadence-weekly-schedule.json';
    a.click();
    URL.revokeObjectURL(url);
    store.notify('Exported schedule backup (.json)');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (b) =>
              b &&
              typeof b.day === 'number' &&
              typeof b.start === 'number' &&
              typeof b.end === 'number' &&
              typeof b.title === 'string'
          );
          if (valid.length > 0) {
            store.importBlocks(valid);
          } else {
            store.notify('No valid blocks found in JSON file');
          }
        }
      } catch {
        store.notify('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeFocusBlock = useMemo(
    () =>
      store.focus.blockId
        ? store.blocks.find((b) => b.id === store.focus.blockId) || null
        : null,
    [store.blocks, store.focus.blockId]
  );

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen flex bg-[#F6F7F5] dark:bg-[#0D1210] text-[#17201C] dark:text-[#E8EFEA]">
      {/* Desktop Left Sidebar Rail */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E1E5E0] dark:border-[#28332E] bg-white dark:bg-[#131916] sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center justify-between border-b border-[#E1E5E0] dark:border-[#28332E]">
          <span className="text-lg font-bold tracking-tight font-display whitespace-nowrap">
            Cadence
          </span>
          <button
            type="button"
            onClick={() => store.setDarkMode(!store.darkMode)}
            aria-label={store.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={store.darkMode ? 'Light mode' : 'Dark mode'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#52605A] dark:text-[#9AA9A2] hover:bg-[#EFF2EE] dark:hover:bg-[#1E2722] transition-colors"
          >
            {store.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'text-[#4A5751] dark:text-[#A3B3AC] hover:bg-[#F2F4F1] dark:hover:bg-[#1D2622]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-5 pb-2 px-2">
            <div className="text-xs font-medium text-[#64746E] dark:text-[#8E9E97]">
              Weekly Summary
            </div>
            <div className="mt-2 space-y-1 text-xs font-mono-tabular text-[#17201C] dark:text-[#E8EFEA]">
              <div className="flex justify-between">
                <span className="text-[#64746E] dark:text-[#8E9E97]">Completed</span>
                <span>
                  {weeklyStats.done}/{weeklyStats.total}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64746E] dark:text-[#8E9E97]">Scheduled</span>
                <span>{formatDuration(weeklyStats.hours)}</span>
              </div>
              {store.conflictIds.size > 0 && (
                <div className="flex justify-between text-rose-600 dark:text-rose-400">
                  <span>Conflicts</span>
                  <span>{store.conflictIds.size}</span>
                </div>
              )}
            </div>
          </div>

          {activeFocusBlock && (
            <div className="mx-1 mt-3 p-3 rounded-xl bg-[#F4F6F4] dark:bg-[#1B231F] border border-[#E1E5E0] dark:border-[#28332E] space-y-2">
              <div className="text-[11px] font-medium text-teal-700 dark:text-teal-400 truncate">
                Focusing: {activeFocusBlock.title}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base font-bold font-mono-tabular">
                  {formatTimer(store.focus.secondsRemaining)}
                </span>
                <button
                  type="button"
                  onClick={store.toggleFocusRunning}
                  aria-label={store.focus.running ? 'Pause timer' : 'Resume timer'}
                  className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center"
                >
                  {store.focus.running ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          )}
        </nav>

        {/* Sidebar Bottom Utilities */}
        <div className="p-3 border-t border-[#E1E5E0] dark:border-[#28332E] space-y-1">
          <button
            type="button"
            onClick={store.clearChecks}
            className="w-full min-h-[38px] px-3 rounded-xl text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] hover:bg-[#F2F4F1] dark:hover:bg-[#1D2622] flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Clear Completion Checks
          </button>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] hover:bg-[#F2F4F1] dark:hover:bg-[#1D2622] flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-[#52605A] dark:text-[#9AA9A2] hover:bg-[#F2F4F1] dark:hover:bg-[#1D2622] flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (confirmReset) {
                store.resetToDefault();
                setConfirmReset(false);
              } else {
                setConfirmReset(true);
                window.setTimeout(() => setConfirmReset(false), 3500);
              }
            }}
            className={`w-full min-h-[36px] px-3 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors ${
              confirmReset
                ? 'bg-rose-600 text-white'
                : 'text-[#64746E] dark:text-[#8E9E97] hover:bg-[#F2F4F1] dark:hover:bg-[#1D2622]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {confirmReset ? 'Click Again to Confirm Reset' : 'Reset to Default Plan'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-6">
        {/* Top Bar (Clean 3-Zone Contract on Desktop, Compact 52px on Mobile) */}
        <header className="no-print sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-6 bg-[#F6F7F5]/90 dark:bg-[#0D1210]/90 backdrop-blur-md border-b border-[#E1E5E0] dark:border-[#28332E] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-base font-bold tracking-tight font-display whitespace-nowrap shrink-0">
              Cadence
            </span>
            <h1 className="hidden lg:block text-lg font-bold tracking-tight text-[#17201C] dark:text-[#E8EFEA] whitespace-nowrap shrink-0">
              {activeNavMeta.label}
            </h1>
            <span className="hidden xl:inline text-xs text-[#64746E] dark:text-[#8E9E97] whitespace-nowrap">
              Saturday – Friday · {weeklyStats.done}/{weeklyStats.total} done
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              disabled={!store.canUndo}
              onClick={store.undo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-[#D7DDD8] dark:border-[#28332E] bg-white dark:bg-[#161D1A] flex items-center justify-center text-[#4A5751] dark:text-[#A3B3AC] disabled:opacity-35 hover:bg-[#EFF2EE] dark:hover:bg-[#1F2824] transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!store.canRedo}
              onClick={store.redo}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
              className="hidden sm:flex min-h-[40px] min-w-[40px] rounded-xl border border-[#D7DDD8] dark:border-[#28332E] bg-white dark:bg-[#161D1A] items-center justify-center text-[#4A5751] dark:text-[#A3B3AC] disabled:opacity-35 hover:bg-[#EFF2EE] dark:hover:bg-[#1F2824] transition-colors"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => store.setDarkMode(!store.darkMode)}
              aria-label="Toggle theme"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl border border-[#D7DDD8] dark:border-[#28332E] bg-white dark:bg-[#161D1A] flex items-center justify-center text-[#4A5751] dark:text-[#A3B3AC]"
            >
              {store.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print weekly planner"
              aria-label="Print weekly planner"
              className="hidden sm:flex min-h-[40px] px-3 rounded-xl border border-[#D7DDD8] dark:border-[#28332E] bg-white dark:bg-[#161D1A] items-center gap-1.5 text-xs font-medium text-[#4A5751] dark:text-[#A3B3AC] hover:bg-[#EFF2EE] dark:hover:bg-[#1F2824] transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>

            <button
              type="button"
              onClick={() => openCreateModal()}
              className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Block</span>
            </button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-3 sm:px-5 lg:px-6 pt-4">
          {activeTab === 'grid' && (
            <WeeklyGrid
              blocks={store.blocks}
              conflictIds={store.conflictIds}
              onToggleDone={store.toggleDone}
              onEditBlock={openEditModal}
              onCreateAtSlot={(day, startHour) => openCreateModal(day, startHour)}
              onMoveOrResizeBlock={(id, patch) => store.updateBlock(id, patch)}
              onStartFocus={(block) => {
                store.startFocusForBlock(block);
                setActiveTab('today');
              }}
            />
          )}

          {activeTab === 'today' && (
            <TodayAgenda
              blocks={store.blocks}
              conflictIds={store.conflictIds}
              focus={store.focus}
              onToggleDone={store.toggleDone}
              onEditBlock={openEditModal}
              onCreateBlock={(day) => openCreateModal(day, 15)}
              onStartFocus={(block, mins) => store.startFocusForBlock(block, mins)}
              onToggleFocusRunning={store.toggleFocusRunning}
              onStopFocus={store.stopFocus}
              onSetFocusPreset={store.setFocusPresetMinutes}
            />
          )}

          {activeTab === 'table' && (
            <EditableTable
              blocks={store.blocks}
              conflictIds={store.conflictIds}
              onToggleDone={store.toggleDone}
              onUpdateBlock={store.updateBlock}
              onAddBlocks={store.addBlocks}
              onDeleteBlocks={store.deleteBlocks}
              onBulkUpdate={store.bulkUpdate}
              onBulkShiftTime={store.bulkShiftTime}
              onOpenFullEditor={openEditModal}
              onStartFocus={(block) => {
                store.startFocusForBlock(block);
                setActiveTab('today');
              }}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView
              blocks={store.blocks}
              conflictIds={store.conflictIds}
              focusMinutesToday={store.focus.completedMinutesToday}
              onJumpToTableConflicts={() => setActiveTab('table')}
              onEditBlock={openEditModal}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Reachable Native App Navigation) */}
      <nav
        aria-label="Primary navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#131916]/95 backdrop-blur-md border-t border-[#E1E5E0] dark:border-[#28332E] grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-400 font-semibold'
                  : 'text-[#64746E] dark:text-[#8E9E97]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Hidden File Input for JSON Restore */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        onChange={handleImportJson}
        className="hidden"
      />

      {/* Create / Edit Bottom Sheet / Modal */}
      <BlockEditorModal
        open={editorOpen}
        editingBlock={editingBlock}
        defaultDay={modalDefaultDay}
        defaultStart={modalDefaultStart}
        onClose={() => setEditorOpen(false)}
        onSaveEdit={store.updateBlock}
        onCreate={store.addBlocks}
        onDelete={store.deleteBlocks}
        onDuplicateToDays={(srcId, targetDays) => store.duplicateBlocksToDays([srcId], targetDays)}
        onStartFocus={(block) => {
          store.startFocusForBlock(block);
          setActiveTab('today');
        }}
      />

      {/* Toast Feedback */}
      <AnimatePresence>
        {store.toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            role="status"
            className="no-print fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 px-4 py-2.5 rounded-xl bg-[#17201C] dark:bg-[#232F29] text-white text-xs font-medium shadow-lg border border-white/10"
          >
            {store.toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
