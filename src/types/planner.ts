export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type CategoryKey =
  | 'college'
  | 'course'
  | 'skill'
  | 'home'
  | 'gym'
  | 'life'
  | 'free';

export interface TimeBlock {
  id: string;
  day: DayIndex;
  start: number; // Hour in 24h decimal (e.g. 7.75 = 7:45 AM)
  end: number;   // Hour in 24h decimal
  type: CategoryKey;
  title: string;
  sub: string;
  done: boolean;
  priority?: 'normal' | 'high';
}

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  shortLabel: string;
  dotColor: string;
  blockClasses: string;
  textAccent: string;
}

export type ActiveTab = 'grid' | 'today' | 'table' | 'insights';

export interface FocusState {
  blockId: string | null;
  running: boolean;
  secondsRemaining: number;
  totalSeconds: number;
  completedMinutesToday: number;
}
