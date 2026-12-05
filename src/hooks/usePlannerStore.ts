import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialPlan,
  detectConflicts,
  GRID_END_HOUR,
  GRID_START_HOUR,
  snapQuarter,
} from '../data/defaultPlan';
import { CategoryKey, DayIndex, FocusState, TimeBlock } from '../types/planner';

const STORAGE_KEY = 'cadence-weekly-planner-v2';
const FOCUS_LOG_KEY = 'cadence-focus-minutes-v1';
const THEME_KEY = 'cadence-theme-v1';

interface HistorySnapshot {
  blocks: TimeBlock[];
}

export function usePlannerStore() {
  const [blocks, setBlocks] = useState<TimeBlock[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default plan
    }
    return createInitialPlan();
  });

  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [focus, setFocus] = useState<FocusState>(() => {
    let logged = 0;
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(FOCUS_LOG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === todayKey) logged = parsed.minutes || 0;
      }
    } catch {
      // ignore
    }
    return {
      blockId: null,
      running: false,
      secondsRemaining: 25 * 60,
      totalSeconds: 25 * 60,
      completedMinutesToday: logged,
    };
  });

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(blocks));
    } catch {
      // ignore quota errors
    }
  }, [blocks]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Focus timer tick
  useEffect(() => {
    if (!focus.running) return;
    const id = window.setInterval(() => {
      setFocus((prev) => {
        if (!prev.running) return prev;
        if (prev.secondsRemaining <= 1) {
          const addedMins = Math.max(1, Math.round(prev.totalSeconds / 60));
          const nextLogged = prev.completedMinutesToday + addedMins;
          try {
            const todayKey = new Date().toISOString().slice(0, 10);
            localStorage.setItem(
              FOCUS_LOG_KEY,
              JSON.stringify({ date: todayKey, minutes: nextLogged })
            );
          } catch {
            // ignore
          }
          notify(`Focus session complete (+${addedMins}m logged)`);
          return {
            ...prev,
            running: false,
            secondsRemaining: 0,
            completedMinutesToday: nextLogged,
          };
        }
        return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focus.running, notify]);

  const commit = useCallback((updater: (prev: TimeBlock[]) => TimeBlock[]) => {
    setBlocks((prev) => {
      const next = updater(prev);
      setPast((p) => [...p.slice(-29), { blocks: prev }]);
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setBlocks((curr) => {
        setFuture((f) => [{ blocks: curr }, ...f.slice(0, 29)]);
        return previous.blocks;
      });
      notify('Undid last change');
      return prevPast.slice(0, -1);
    });
  }, [notify]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const [nextSnap, ...rest] = prevFuture;
      setBlocks((curr) => {
        setPast((p) => [...p.slice(-29), { blocks: curr }]);
        return nextSnap.blocks;
      });
      notify('Redid change');
      return rest;
    });
  }, [notify]);

  const toggleDone = useCallback(
    (id: string) => {
      commit((prev) =>
        prev.map((b) => (b.id === id ? { ...b, done: !b.done } : b))
      );
    },
    [commit]
  );

  const updateBlock = useCallback(
    (id: string, patch: Partial<Omit<TimeBlock, 'id'>>) => {
      commit((prev) =>
        prev.map((b) => {
          if (b.id !== id) return b;
          const updated = { ...b, ...patch };
          const start = Math.max(GRID_START_HOUR, Math.min(GRID_END_HOUR - 0.25, snapQuarter(updated.start)));
          const end = Math.max(start + 0.25, Math.min(GRID_END_HOUR, snapQuarter(updated.end)));
          return { ...updated, start, end };
        })
      );
    },
    [commit]
  );

  const addBlocks = useCallback(
    (
      days: DayIndex[],
      data: {
        start: number;
        end: number;
        type: CategoryKey;
        title: string;
        sub?: string;
        priority?: 'normal' | 'high';
      }
    ) => {
      const start = Math.max(GRID_START_HOUR, Math.min(GRID_END_HOUR - 0.25, snapQuarter(data.start)));
      const end = Math.max(start + 0.25, Math.min(GRID_END_HOUR, snapQuarter(data.end)));
      const created: TimeBlock[] = days.map((day, idx) => ({
        id: `blk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        day,
        start,
        end,
        type: data.type,
        title: data.title.trim() || 'Untitled block',
        sub: (data.sub || '').trim(),
        done: false,
        priority: data.priority || 'normal',
      }));
      commit((prev) => [...prev, ...created]);
      notify(
        days.length > 1
          ? `Added "${data.title.trim() || 'Untitled'}" to ${days.length} days`
          : `Added "${data.title.trim() || 'Untitled'}"`
      );
    },
    [commit, notify]
  );

  const deleteBlocks = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      commit((prev) => prev.filter((b) => !idSet.has(b.id)));
      notify(`Deleted ${ids.length} ${ids.length === 1 ? 'block' : 'blocks'}`);
    },
    [commit, notify]
  );

  const duplicateBlocksToDays = useCallback(
    (sourceIds: string[], targetDays: DayIndex[]) => {
      commit((prev) => {
        const sources = prev.filter((b) => sourceIds.includes(b.id));
        const clones: TimeBlock[] = [];
        sources.forEach((src) => {
          targetDays.forEach((day, i) => {
            if (day === src.day) return;
            clones.push({
              ...src,
              id: `blk-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
              day,
              done: false,
            });
          });
        });
        return [...prev, ...clones];
      });
      notify('Duplicated blocks to selected days');
    },
    [commit, notify]
  );

  const bulkUpdate = useCallback(
    (ids: string[], patch: Partial<Omit<TimeBlock, 'id'>>) => {
      const idSet = new Set(ids);
      commit((prev) =>
        prev.map((b) => (idSet.has(b.id) ? { ...b, ...patch } : b))
      );
      notify(`Updated ${ids.length} ${ids.length === 1 ? 'block' : 'blocks'}`);
    },
    [commit, notify]
  );

  const bulkShiftTime = useCallback(
    (ids: string[], deltaHours: number) => {
      const idSet = new Set(ids);
      commit((prev) =>
        prev.map((b) => {
          if (!idSet.has(b.id)) return b;
          const dur = b.end - b.start;
          const nextStart = Math.max(
            GRID_START_HOUR,
            Math.min(GRID_END_HOUR - dur, snapQuarter(b.start + deltaHours))
          );
          return { ...b, start: nextStart, end: nextStart + dur };
        })
      );
      notify(`Shifted ${ids.length} blocks by ${deltaHours > 0 ? '+' : ''}${deltaHours * 60}m`);
    },
    [commit, notify]
  );

  const clearChecks = useCallback(() => {
    commit((prev) => prev.map((b) => ({ ...b, done: false })));
    notify('Cleared all completion checks');
  }, [commit, notify]);

  const resetToDefault = useCallback(() => {
    commit(() => createInitialPlan());
    notify('Restored default Saturday–Friday schedule');
  }, [commit, notify]);

  const importBlocks = useCallback(
    (incoming: TimeBlock[]) => {
      commit(() => incoming);
      notify(`Imported ${incoming.length} schedule blocks`);
    },
    [commit, notify]
  );

  // Focus timer controls
  const startFocusForBlock = useCallback(
    (block: TimeBlock, customMinutes?: number) => {
      const mins = customMinutes ?? Math.max(5, Math.round((block.end - block.start) * 60));
      setFocus((prev) => ({
        ...prev,
        blockId: block.id,
        running: true,
        secondsRemaining: mins * 60,
        totalSeconds: mins * 60,
      }));
      notify(`Focus started: ${block.title}`);
    },
    [notify]
  );

  const toggleFocusRunning = useCallback(() => {
    setFocus((prev) => ({ ...prev, running: !prev.running }));
  }, []);

  const stopFocus = useCallback(() => {
    setFocus((prev) => ({ ...prev, blockId: null, running: false }));
  }, []);

  const setFocusPresetMinutes = useCallback((mins: number) => {
    setFocus((prev) => ({
      ...prev,
      running: false,
      secondsRemaining: mins * 60,
      totalSeconds: mins * 60,
    }));
  }, []);

  const conflictIds = useMemo(() => detectConflicts(blocks), [blocks]);

  return {
    blocks,
    conflictIds,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    toggleDone,
    updateBlock,
    addBlocks,
    deleteBlocks,
    duplicateBlocksToDays,
    bulkUpdate,
    bulkShiftTime,
    clearChecks,
    resetToDefault,
    importBlocks,
    darkMode,
    setDarkMode,
    focus,
    startFocusForBlock,
    toggleFocusRunning,
    stopFocus,
    setFocusPresetMinutes,
    toastMessage,
    notify,
  };
}
