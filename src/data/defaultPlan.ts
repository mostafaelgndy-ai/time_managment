import { CategoryKey, CategoryMeta, DayIndex, TimeBlock } from '../types/planner';

export const GRID_START_HOUR = 6;
export const GRID_END_HOUR = 24;

export const DAYS: readonly string[] = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

export const DAYS_SHORT: readonly string[] = [
  'Sat',
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
];

export const CATEGORIES: Record<CategoryKey, CategoryMeta> = {
  college: {
    key: 'college',
    label: 'College',
    shortLabel: 'College',
    dotColor: '#2563EB',
    blockClasses:
      'bg-[#DCEBFA] text-[#143D66] border-[#B6D4F4] dark:bg-[#19324D] dark:text-[#CBE4FB] dark:border-[#284D73]',
    textAccent: 'text-[#1D4ED8] dark:text-[#93C5FD]',
  },
  course: {
    key: 'course',
    label: 'Courses',
    shortLabel: 'Course',
    dotColor: '#7C3AED',
    blockClasses:
      'bg-[#EAE1FA] text-[#422375] border-[#D2BEF5] dark:bg-[#2E2252] dark:text-[#DFD2FA] dark:border-[#46367A]',
    textAccent: 'text-[#6D28D9] dark:text-[#C4B5FD]',
  },
  skill: {
    key: 'skill',
    label: 'Skills (ML / Agent / Unreal)',
    shortLabel: 'Skills',
    dotColor: '#0D9488',
    blockClasses:
      'bg-[#D4EFE2] text-[#124B36] border-[#AEE0C9] dark:bg-[#143D2F] dark:text-[#BEEAD6] dark:border-[#225C48]',
    textAccent: 'text-[#0F766E] dark:text-[#5EEAD4]',
  },
  home: {
    key: 'home',
    label: 'Homework',
    shortLabel: 'Homework',
    dotColor: '#D97706',
    blockClasses:
      'bg-[#FDEBC8] text-[#6E4406] border-[#F6D38E] dark:bg-[#473411] dark:text-[#FBE2AE] dark:border-[#6A4E1A]',
    textAccent: 'text-[#B45309] dark:text-[#FCD34D]',
  },
  gym: {
    key: 'gym',
    label: 'Gym',
    shortLabel: 'Gym',
    dotColor: '#DC2626',
    blockClasses:
      'bg-[#FBD9D5] text-[#7D2016] border-[#F4B4AC] dark:bg-[#52221D] dark:text-[#FCD1CC] dark:border-[#78342C]',
    textAccent: 'text-[#B91C1C] dark:text-[#FCA5A5]',
  },
  life: {
    key: 'life',
    label: 'Routine & meals',
    shortLabel: 'Routine',
    dotColor: '#52605A',
    blockClasses:
      'bg-[#E7EBE8] text-[#33403A] border-[#CED5D1] dark:bg-[#232C28] dark:text-[#C8D3CD] dark:border-[#37443E]',
    textAccent: 'text-[#475550] dark:text-[#A3B3AC]',
  },
  free: {
    key: 'free',
    label: 'Free / review',
    shortLabel: 'Free',
    dotColor: '#CA8A04',
    blockClasses:
      'bg-[#FAF2C0] text-[#5C4E04] border-[#EAD97D] dark:bg-[#423C11] dark:text-[#F5EB9E] dark:border-[#645B1A]',
    textAccent: 'text-[#A16207] dark:text-[#FDE047]',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export function getTodayDayIndex(): DayIndex {
  const jsDay = new Date().getDay(); // 0=Sun ... 6=Sat
  return ((jsDay + 1) % 7) as DayIndex; // Sat=0 ... Fri=6
}

export function formatHour12(hourDecimal: number): string {
  const clamped = Math.max(0, Math.min(24, hourDecimal));
  const hh = Math.floor(clamped);
  let mm = Math.round((clamped - hh) * 60);
  let adjH = hh;
  if (mm === 60) {
    adjH += 1;
    mm = 0;
  }
  const ap = adjH >= 12 && adjH < 24 ? 'PM' : 'AM';
  const h12 = ((adjH + 11) % 12) + 1;
  return `${h12}${mm ? ':' + String(mm).padStart(2, '0') : ':00'} ${ap}`;
}

export function formatHourShort(hourDecimal: number): string {
  const clamped = Math.max(0, Math.min(24, hourDecimal));
  const hh = Math.floor(clamped);
  const mm = Math.round((clamped - hh) * 60);
  const ap = hh >= 12 && hh < 24 ? 'PM' : 'AM';
  const h12 = ((hh + 11) % 12) + 1;
  return `${h12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${ap}`;
}

export function formatDuration(hours: number): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function decimalToTimeInput(hourDecimal: number): string {
  const clamped = Math.max(0, Math.min(23.75, hourDecimal));
  const hh = Math.floor(clamped);
  const mm = Math.round((clamped - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function timeInputToDecimal(val: string): number {
  const [hStr, mStr] = val.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 9;
  return Math.round((h + m / 60) * 4) / 4;
}

export function snapQuarter(hour: number): number {
  return Math.round(hour * 4) / 4;
}

export const TIME_OPTIONS: { value: number; label: string }[] = Array.from(
  { length: (GRID_END_HOUR - GRID_START_HOUR) * 4 + 1 },
  (_, idx) => {
    const val = GRID_START_HOUR + idx * 0.25;
    return { value: val, label: formatHour12(val) };
  }
);

export function createInitialPlan(): TimeBlock[] {
  const plan: TimeBlock[] = [];
  let seq = 1;
  const add = (
    ds: DayIndex[],
    s: number,
    e: number,
    t: CategoryKey,
    title: string,
    sub = '',
    priority: 'normal' | 'high' = 'normal'
  ) => {
    ds.forEach((day) => {
      plan.push({
        id: `blk-${seq++}`,
        day,
        start: s,
        end: e,
        type: t,
        title,
        sub,
        done: false,
        priority,
      });
    });
  };

  const all: DayIndex[] = [0, 1, 2, 3, 4, 5, 6];
  const college: DayIndex[] = [1, 2, 3, 4]; // Sun, Mon, Tue, Wed
  const noCollege: DayIndex[] = [0, 5, 6]; // Sat, Thu, Fri

  // Daily
  add(all, 7, 7.75, 'life', 'Wake up & breakfast');
  add(all, 17, 17.5, 'home', 'Feed the birds', 'Homework');
  add(all, 18, 19.25, 'gym', 'Gym', '', 'high');
  add(all, 19.5, 20.25, 'life', 'Dinner');
  add([0, 1, 2, 4, 5, 6], 22.5, 23, 'life', 'Wind down & sleep prep');

  // College days
  add(college, 8, 14, 'college', 'College', '', 'high');
  add(college, 14.25, 15, 'life', 'Lunch');

  // Courses
  add([1], 21, 22, 'course', 'Course', '', 'high'); // Sunday 9 PM
  add([0], 21, 22, 'course', 'Course', '', 'high'); // Saturday 9 PM
  add([4], 21, 22, 'course', 'Course', '', 'high'); // Wednesday 9 PM
  add([5], 21, 22, 'course', 'Course', '', 'high'); // Thursday 9 PM
  add([2], 22, 23, 'course', 'Course', '', 'high'); // Monday 10 PM

  // Skills after college
  add([1], 15.25, 17, 'skill', 'Machine Learning', 'Theory + notes', 'high');
  add([2], 15.25, 17, 'skill', 'AI Agents', 'Build / read docs', 'high');
  add([3], 15.25, 17, 'skill', 'Unreal Engine', 'Practice scene', 'high');
  add([4], 15.25, 17, 'free', 'Homework & review', 'College tasks');

  // Free-day deep work (Sat, Thu, Fri)
  add([0], 10, 12, 'skill', 'Machine Learning', 'Deep study', 'high');
  add([0], 14.5, 16.5, 'skill', 'Unreal Engine', 'Project work', 'high');
  add([5], 10, 12, 'skill', 'AI Agents', 'Deep work', 'high');
  add([5], 14.5, 16.5, 'skill', 'Unreal Engine', 'Project work', 'high');
  add([6], 10, 12, 'skill', 'Machine Learning', 'Practice / notebooks', 'high');
  add([6], 14.5, 16.5, 'skill', 'AI Agents', 'Mini project', 'high');
  add(noCollege, 13, 14, 'life', 'Lunch');
  add([6], 20, 21, 'free', 'Weekly review', 'Plan next week');

  // Light evening slots on college days
  add([1, 2, 4], 20.5, 21, 'free', 'Free time');
  add([3], 20.5, 22.5, 'free', 'Free / catch up', 'Rest or extra practice');

  return plan;
}

/**
 * Returns Set of block IDs that overlap with another block on the same day.
 */
export function detectConflicts(blocks: TimeBlock[]): Set<string> {
  const conflictIds = new Set<string>();
  const byDay = new Map<DayIndex, TimeBlock[]>();

  for (const b of blocks) {
    const list = byDay.get(b.day) || [];
    list.push(b);
    byDay.set(b.day, list);
  }

  for (const dayBlocks of byDay.values()) {
    const sorted = [...dayBlocks].sort((a, b) => a.start - b.start || a.end - b.end);
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (sorted[j].start < sorted[i].end - 0.001) {
          conflictIds.add(sorted[i].id);
          conflictIds.add(sorted[j].id);
        } else {
          break;
        }
      }
    }
  }
  return conflictIds;
}

export interface PositionedBlock {
  block: TimeBlock;
  colIndex: number;
  colCount: number;
}

/**
 * Computes side-by-side column lanes for overlapping blocks in a single day.
 */
export function computeDayLayout(dayBlocks: TimeBlock[]): PositionedBlock[] {
  const sorted = [...dayBlocks].sort((a, b) => a.start - b.start || a.end - b.end);
  const result: PositionedBlock[] = [];

  let group: TimeBlock[] = [];
  let groupEnd = -1;

  const flushGroup = (items: TimeBlock[]) => {
    if (items.length === 0) return;
    const laneEnds: number[] = [];
    const assigned: { block: TimeBlock; lane: number }[] = [];

    for (const item of items) {
      let lane = laneEnds.findIndex((end) => end <= item.start + 0.001);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(item.end);
      } else {
        laneEnds[lane] = item.end;
      }
      assigned.push({ block: item, lane });
    }

    const totalCols = laneEnds.length;
    for (const a of assigned) {
      result.push({ block: a.block, colIndex: a.lane, colCount: totalCols });
    }
  };

  for (const b of sorted) {
    if (group.length === 0 || b.start < groupEnd - 0.001) {
      group.push(b);
      groupEnd = Math.max(groupEnd, b.end);
    } else {
      flushGroup(group);
      group = [b];
      groupEnd = b.end;
    }
  }
  flushGroup(group);

  return result;
}

export function blocksToCsv(blocks: TimeBlock[]): string {
  const header = ['ID', 'Day', 'Start', 'End', 'Duration (hrs)', 'Category', 'Title', 'Notes', 'Priority', 'Done'];
  const rows = [...blocks]
    .sort((a, b) => a.day - b.day || a.start - b.start)
    .map((b) => [
      b.id,
      DAYS[b.day],
      formatHour12(b.start),
      formatHour12(b.end),
      (b.end - b.start).toFixed(2),
      CATEGORIES[b.type].label,
      `"${b.title.replace(/"/g, '""')}"`,
      `"${(b.sub || '').replace(/"/g, '""')}"`,
      b.priority || 'normal',
      b.done ? 'Yes' : 'No',
    ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
