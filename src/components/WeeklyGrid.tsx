import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Play,
  Plus,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_LIST,
  computeDayLayout,
  DAYS,
  DAYS_SHORT,
  formatHourShort,
  getTodayDayIndex,
  GRID_END_HOUR,
  GRID_START_HOUR,
  snapQuarter,
} from '../data/defaultPlan';
import { CategoryKey, DayIndex, TimeBlock } from '../types/planner';

type DayViewMode = 'all' | DayIndex;

interface WeeklyGridProps {
  blocks: TimeBlock[];
  conflictIds: Set<string>;
  onToggleDone: (id: string) => void;
  onEditBlock: (block: TimeBlock) => void;
  onCreateAtSlot: (day: DayIndex, startHour: number) => void;
  onMoveOrResizeBlock: (id: string, patch: { day?: DayIndex; start: number; end: number }) => void;
  onStartFocus: (block: TimeBlock) => void;
}

type DragState = {
  mode: 'move' | 'resize';
  block: TimeBlock;
  startX: number;
  startY: number;
  origDay: DayIndex;
  origStart: number;
  origEnd: number;
  previewDay: DayIndex;
  previewStart: number;
  previewEnd: number;
  moved: boolean;
};

export const WeeklyGrid: React.FC<WeeklyGridProps> = ({
  blocks,
  conflictIds,
  onToggleDone,
  onEditBlock,
  onCreateAtSlot,
  onMoveOrResizeBlock,
  onStartFocus,
}) => {
  const [hourHeight, setHourHeight] = useState<number>(52);
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowHour, setNowHour] = useState(() => {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  });
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dayViewMode, setDayViewMode] = useState<DayViewMode>('all');
  const columnsContainerRef = useRef<HTMLDivElement | null>(null);

  const todayIdx = useMemo(() => getTodayDayIndex(), []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setNowHour(d.getHours() + d.getMinutes() / 60);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const filteredBlocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blocks.filter((b) => {
      if (selectedCategory !== 'all' && b.type !== selectedCategory) return false;
      if (statusFilter === 'pending' && b.done) return false;
      if (statusFilter === 'done' && !b.done) return false;
      if (q) {
        const hay = `${b.title} ${b.sub} ${DAYS[b.day]} ${CATEGORIES[b.type].label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [blocks, selectedCategory, statusFilter, searchQuery]);

  const displayDays = useMemo(() => {
    if (dayViewMode === 'all') {
      return [0, 1, 2, 3, 4, 5, 6] as DayIndex[];
    }
    return [dayViewMode];
  }, [dayViewMode]);

  // Pointer drag handling for move / resize
  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      const dy = e.clientY - drag.startY;
      const dx = e.clientX - drag.startX;
      const moved = drag.moved || Math.abs(dy) > 4 || Math.abs(dx) > 4;
      const deltaHours = snapQuarter(dy / hourHeight);

      if (drag.mode === 'move') {
        const dur = drag.origEnd - drag.origStart;
        const clampedStart = Math.max(
          GRID_START_HOUR,
          Math.min(GRID_END_HOUR - dur, drag.origStart + deltaHours)
        );
        let nextDay = drag.origDay;
        if (columnsContainerRef.current) {
          const rect = columnsContainerRef.current.getBoundingClientRect();
          const colWidth = rect.width / displayDays.length;
          const relX = e.clientX - rect.left;
          const hoveredCol = Math.max(0, Math.min(displayDays.length - 1, Math.floor(relX / colWidth)));
          nextDay = displayDays[hoveredCol];
        }
        setDrag((prev) =>
          prev
            ? {
                ...prev,
                moved,
                previewDay: nextDay,
                previewStart: clampedStart,
                previewEnd: clampedStart + dur,
              }
            : null
        );
      } else {
        const nextEnd = Math.max(
          drag.origStart + 0.25,
          Math.min(GRID_END_HOUR, drag.origEnd + deltaHours)
        );
        setDrag((prev) =>
          prev
            ? {
                ...prev,
                moved,
                previewEnd: nextEnd,
              }
            : null
        );
      }
    };

    const handleUp = () => {
      setDrag((current) => {
        if (current && current.moved) {
          if (
            current.previewDay !== current.origDay ||
            current.previewStart !== current.origStart ||
            current.previewEnd !== current.origEnd
          ) {
            onMoveOrResizeBlock(current.block.id, {
              day: current.previewDay,
              start: current.previewStart,
              end: current.previewEnd,
            });
          }
        }
        return null;
      });
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [drag, hourHeight, onMoveOrResizeBlock]);

  const totalBodyHeight = (GRID_END_HOUR - GRID_START_HOUR) * hourHeight;
  const hours = useMemo(
    () => Array.from({ length: GRID_END_HOUR - GRID_START_HOUR }, (_, i) => GRID_START_HOUR + i),
    []
  );

  return (
    <div className="space-y-3">
      {/* Toolbar: Search, Status Segmented Control, Density Zoom */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#64746E] dark:text-[#8E9E97] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blocks or notes..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#D7DDD8] dark:border-[#2E3A34] bg-[#FAFBF9] dark:bg-[#101614] text-sm text-[#17201C] dark:text-[#E8EFEA] focus:outline-none focus:ring-2 focus:ring-teal-600/35"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFF2EE] dark:bg-[#101614] border border-[#E1E5E0] dark:border-[#28332E]">
            {(['all', 'pending', 'done'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#1D2622] text-[#17201C] dark:text-white shadow-xs'
                    : 'text-[#64746E] dark:text-[#8E9E97] hover:text-[#17201C] dark:hover:text-white'
                }`}
              >
                {st === 'all' ? 'All' : st === 'pending' ? 'Remaining' : 'Done'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFF2EE] dark:bg-[#101614] border border-[#E1E5E0] dark:border-[#28332E]">
            <button
              type="button"
              onClick={() => setDayViewMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors ${
                dayViewMode === 'all'
                  ? 'bg-white dark:bg-[#1D2622] text-[#17201C] dark:text-white shadow-xs'
                  : 'text-[#64746E] dark:text-[#8E9E97] hover:text-[#17201C] dark:hover:text-white'
              }`}
            >
              Week
            </button>
            {DAYS.map((name, idx) => (
              <button
                key={name}
                type="button"
                onClick={() => setDayViewMode(idx as DayIndex)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors ${
                  dayViewMode === idx
                    ? 'bg-white dark:bg-[#1D2622] text-[#17201C] dark:text-white shadow-xs'
                    : 'text-[#64746E] dark:text-[#8E9E97] hover:text-[#17201C] dark:hover:text-white'
                }`}
              >
                {DAYS_SHORT[idx]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-2">
          <span className="text-xs text-[#64746E] dark:text-[#8E9E97] hidden sm:inline">
            Drag to move · Bottom edge to resize · Click empty slot to add
          </span>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFF2EE] dark:bg-[#101614] border border-[#E1E5E0] dark:border-[#28332E]">
            <button
              type="button"
              onClick={() => setHourHeight((h) => Math.max(38, h - 8))}
              title="Zoom out grid"
              aria-label="Zoom out grid"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#52605A] dark:text-[#A3B3AC] hover:bg-white dark:hover:bg-[#1D2622]"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono-tabular px-1.5 text-[#52605A] dark:text-[#A3B3AC]">
              {hourHeight}px
            </span>
            <button
              type="button"
              onClick={() => setHourHeight((h) => Math.min(76, h + 8))}
              title="Zoom in grid"
              aria-label="Zoom in grid"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#52605A] dark:text-[#A3B3AC] hover:bg-white dark:hover:bg-[#1D2622]"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Bar (Interactive filter buttons, zero-pill static clutter avoided) */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto pb-1 planner-scroll">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
            selectedCategory === 'all'
              ? 'bg-[#17201C] text-white border-[#17201C] dark:bg-teal-600 dark:border-teal-600'
              : 'bg-white dark:bg-[#161D1A] text-[#52605A] dark:text-[#A3B3AC] border-[#E1E5E0] dark:border-[#28332E] hover:border-[#9CA8A2]'
          }`}
        >
          All Categories ({blocks.length})
        </button>
        {CATEGORY_LIST.map((cat) => {
          const count = blocks.filter((b) => b.type === cat.key).length;
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(active ? 'all' : cat.key)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border flex items-center gap-2 transition-colors ${
                active
                  ? `${cat.blockClasses} ring-1 ring-current`
                  : 'bg-white dark:bg-[#161D1A] text-[#4A5751] dark:text-[#A3B3AC] border-[#E1E5E0] dark:border-[#28332E] hover:bg-[#F3F5F2] dark:hover:bg-[#1D2622]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: cat.dotColor }}
              />
              <span>{cat.label}</span>
              <span className="font-mono-tabular opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Main Weekly Grid */}
      <div className="print-only-full bg-white dark:bg-[#161D1A] border border-[#E1E5E0] dark:border-[#28332E] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto planner-scroll">
          <div className="min-w-[960px]">
            {/* Sticky Day Headers */}
            <div
              className="border-b border-[#E1E5E0] dark:border-[#28332E] bg-[#FAFBF9] dark:bg-[#141A17]"
              style={{
                display: 'grid',
                gridTemplateColumns: displayDays.length === 1
                  ? '60px 1fr'
                  : `60px repeat(${displayDays.length}, minmax(128px, 1fr))`,
              }}
            >
              <div className="py-3 px-2 text-right text-[11px] font-medium text-[#64746E] dark:text-[#8E9E97]">
                Time
              </div>
              {displayDays.map((dayIdx) => {
                const name = DAYS[dayIdx];
                const isToday = dayIdx === todayIdx;
                const dayBlocks = filteredBlocks.filter((b) => b.day === dayIdx);
                const doneCount = dayBlocks.filter((b) => b.done).length;
                const isSingleDay = displayDays.length === 1;
                return (
                  <div
                    key={name}
                    className={`py-2.5 px-2 border-l border-[#E1E5E0] dark:border-[#28332E] flex items-center gap-1 ${
                      isToday ? 'bg-rose-50/70 dark:bg-rose-950/20' : ''
                    } ${isSingleDay ? 'justify-center' : 'justify-between'}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-sm font-semibold truncate ${
                          isToday
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[#17201C] dark:text-[#E8EFEA]'
                        }`}
                      >
                        <span className="hidden xl:inline">{name}</span>
                        <span className="xl:hidden">{DAYS_SHORT[dayIdx]}</span>
                      </span>
                      {isToday && (
                        <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          · Today
                        </span>
                      )}
                    </div>
                    {!isSingleDay && (
                      <span className="text-[11px] font-mono-tabular text-[#64746E] dark:text-[#8E9E97]">
                        {doneCount}/{dayBlocks.length}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Body: Time Axis + Day Columns */}
            <div
              className="relative"
              style={{
                display: 'grid',
                gridTemplateColumns: '60px 1fr',
              }}
            >
              {/* Time Labels */}
              <div
                className="relative border-r border-[#E1E5E0] dark:border-[#28332E] bg-[#FAFBF9] dark:bg-[#141A17]"
                style={{ height: totalBodyHeight }}
              >
                {hours.map((h) => (
                  <div
                    key={h}
                    className="absolute right-2 -translate-y-1/2 text-[11px] font-mono-tabular text-[#64746E] dark:text-[#8E9E97] select-none"
                    style={{ top: (h - GRID_START_HOUR) * hourHeight }}
                  >
                    {h === GRID_START_HOUR ? '' : formatHourShort(h)}
                  </div>
                ))}
              </div>

              {/* Day Columns */}
              <div
                ref={columnsContainerRef}
                className="relative w-full mx-auto"
                style={{
                  height: totalBodyHeight,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${displayDays.length}, minmax(0, 1fr))`,
                  maxWidth: displayDays.length === 1 ? 480 : undefined,
                }}
              >
                {displayDays.map((dayIdx) => {
                  const name = DAYS[dayIdx];
                  const isToday = dayIdx === todayIdx;
                  const dayBlocks = filteredBlocks.filter((b) => b.day === dayIdx);
                  const positioned = computeDayLayout(dayBlocks);

                  return (
                    <div
                      key={name}
                      onClick={(e) => {
                        if (drag) return;
                        const target = e.target as HTMLElement;
                        if (target.closest('[data-block-card="true"]')) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const relY = e.clientY - rect.top;
                        const clickedHour = snapQuarter(GRID_START_HOUR + relY / hourHeight);
                        onCreateAtSlot(
                          dayIdx,
                          Math.max(GRID_START_HOUR, Math.min(GRID_END_HOUR - 0.5, clickedHour))
                        );
                      }}
                      className={`relative border-l first:border-l-0 border-[#E1E5E0] dark:border-[#28332E] cursor-crosshair group/col ${
                        isToday ? 'bg-rose-50/35 dark:bg-rose-950/10' : ''
                      }`}
                      style={{
                        backgroundImage:
                          'linear-gradient(to bottom, rgba(120,135,128,0.16) 1px, transparent 1px)',
                        backgroundSize: `100% ${hourHeight}px`,
                      }}
                    >
                      {/* Half-hour subtle guides */}
                      {hours.map((h) => (
                        <div
                          key={h}
                          className="absolute left-0 right-0 border-t border-dashed border-[#E1E5E0]/55 dark:border-[#28332E]/55 pointer-events-none"
                          style={{ top: (h - GRID_START_HOUR + 0.5) * hourHeight }}
                        />
                      ))}

                      {/* Rendered Time Blocks */}
                      {positioned.map(({ block, colIndex, colCount }) => {
                        const isDraggingThis = drag?.block.id === block.id;
                        const displayStart = isDraggingThis && drag.previewDay === dayIdx
                          ? drag.previewStart
                          : block.start;
                        const displayEnd = isDraggingThis && drag.previewDay === dayIdx
                          ? drag.previewEnd
                          : block.end;

                        if (isDraggingThis && drag.previewDay !== dayIdx) {
                          return null;
                        }

                        const topPx = (displayStart - GRID_START_HOUR) * hourHeight + 1;
                        const heightPx = Math.max(20, (displayEnd - displayStart) * hourHeight - 2);
                        const cat = CATEGORIES[block.type];
                        const isConflict = conflictIds.has(block.id);
                        const compact = heightPx < 36;
                        const widthPct = 100 / colCount;
                        const leftPct = colIndex * widthPct;

                        // In single day view, constrain block max width and center it
                        const isSingleDay = displayDays.length === 1;
                        const maxBlockWidth = isSingleDay ? 320 : undefined;
                        const blockLeft = isSingleDay && colCount === 1
                          ? `calc(50% - ${maxBlockWidth / 2}px)`
                          : `calc(${leftPct}% + 3px)`;
                        const blockWidth = isSingleDay && colCount === 1
                          ? `${maxBlockWidth}px`
                          : `calc(${widthPct}% - 6px)`;

                        return (
                          <div
                            key={block.id}
                            data-block-card="true"
                            onPointerDown={(e) => {
                              if ((e.target as HTMLElement).closest('button')) return;
                              if ((e.target as HTMLElement).dataset.resizeHandle === 'true') return;
                              e.stopPropagation();
                              setDrag({
                                mode: 'move',
                                block,
                                startX: e.clientX,
                                startY: e.clientY,
                                origDay: block.day,
                                origStart: block.start,
                                origEnd: block.end,
                                previewDay: block.day,
                                previewStart: block.start,
                                previewEnd: block.end,
                                moved: false,
                              });
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (drag?.moved) return;
                              onToggleDone(block.id);
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              onEditBlock(block);
                            }}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onToggleDone(block.id);
                              }
                            }}
                            style={{
                              top: topPx,
                              height: heightPx,
                              left: blockLeft,
                              width: blockWidth,
                            }}
                            title={`${block.title} (${formatHourShort(displayStart)} - ${formatHourShort(displayEnd)}) — Click to toggle done, double-click or press Edit to modify`}
                            className={`group absolute rounded-lg border px-2 py-1 select-none cursor-pointer transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                              cat.blockClasses
                            } ${block.done ? 'opacity-45' : 'hover:shadow-md'} ${
                              isDraggingThis ? 'z-30 shadow-lg ring-2 ring-teal-600' : 'z-10'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1 h-full overflow-hidden">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1 min-w-0">
                                  {isConflict && (
                                    <AlertTriangle
                                      className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0"
                                      aria-label="Schedule overlap conflict"
                                    />
                                  )}
                                  <span
                                    className={`text-xs font-semibold truncate ${
                                      block.done ? 'line-through' : ''
                                    }`}
                                  >
                                    {block.title}
                                  </span>
                                </div>
                                {!compact && (
                                  <div className="text-[10px] font-mono-tabular opacity-85 truncate">
                                    {formatHourShort(displayStart)} – {formatHourShort(displayEnd)}
                                  </div>
                                )}
                                {heightPx >= 54 && block.sub && (
                                  <div className="text-[11px] opacity-80 truncate mt-0.5">
                                    {block.sub}
                                  </div>
                                )}
                              </div>

                              {/* Quick Actions on hover/focus */}
                              <div className="no-print flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onStartFocus(block);
                                  }}
                                  aria-label={`Start focus timer for ${block.title}`}
                                  title="Start focus timer"
                                  className="w-6 h-6 rounded-md bg-white/75 dark:bg-black/30 hover:bg-white dark:hover:bg-black/50 flex items-center justify-center"
                                >
                                  <Play className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditBlock(block);
                                  }}
                                  aria-label={`Edit ${block.title}`}
                                  title="Edit block"
                                  className="w-6 h-6 rounded-md bg-white/75 dark:bg-black/30 hover:bg-white dark:hover:bg-black/50 flex items-center justify-center"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              </div>

                              {block.done && (
                                <Check className="w-3.5 h-3.5 shrink-0 opacity-80 group-hover:hidden" />
                              )}
                            </div>

                            {/* Bottom Resize Handle */}
                            <div
                              data-resize-handle="true"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setDrag({
                                  mode: 'resize',
                                  block,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origDay: block.day,
                                  origStart: block.start,
                                  origEnd: block.end,
                                  previewDay: block.day,
                                  previewStart: block.start,
                                  previewEnd: block.end,
                                  moved: false,
                                });
                              }}
                              title="Drag to resize duration"
                              className="no-print absolute bottom-0 left-1 right-1 h-2 cursor-ns-resize flex items-center justify-center opacity-0 group-hover:opacity-100"
                            >
                              <span className="w-6 h-0.5 rounded-full bg-current opacity-50" />
                            </div>
                          </div>
                        );
                      })}

                      {/* Ghost Preview when dragged from another column into this column */}
                      {drag && drag.moved && drag.previewDay === dayIdx && drag.origDay !== dayIdx && (
                        <div
                          style={{
                            top: (drag.previewStart - GRID_START_HOUR) * hourHeight + 1,
                            height: Math.max(20, (drag.previewEnd - drag.previewStart) * hourHeight - 2),
                          }}
                          className={`absolute left-1 right-1 rounded-lg border px-2 py-1 z-30 shadow-lg ring-2 ring-teal-600 pointer-events-none ${
                            CATEGORIES[drag.block.type].blockClasses
                          }`}
                        >
                          <div className="text-xs font-semibold truncate">{drag.block.title}</div>
                          <div className="text-[10px] font-mono-tabular">
                            {formatHourShort(drag.previewStart)} – {formatHourShort(drag.previewEnd)}
                          </div>
                        </div>
                      )}

                      {/* Live Current Time Line on Today */}
                      {isToday && nowHour >= GRID_START_HOUR && nowHour <= GRID_END_HOUR && (
                        <div
                          className="absolute left-0 right-0 h-[2px] bg-rose-600 dark:bg-rose-400 z-20 pointer-events-none"
                          style={{ top: (nowHour - GRID_START_HOUR) * hourHeight }}
                        >
                          <span className="absolute -left-1 -top-[3px] w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-400" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Quiet bottom helper bar */}
        <div className="no-print px-4 py-2.5 border-t border-[#E1E5E0] dark:border-[#28332E] bg-[#FAFBF9] dark:bg-[#141A17] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64746E] dark:text-[#8E9E97]">
          <span>Click any block to check it off · Double-click or use the Edit button to modify</span>
          <button
            type="button"
            onClick={() => onCreateAtSlot(todayIdx, 15)}
            className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-medium hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Quick Add Block
          </button>
        </div>
      </div>
    </div>
  );
};
