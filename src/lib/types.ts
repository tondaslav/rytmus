export type GoalMode = 'maintain' | 'cut' | 'bulk';

export type MealSlot = 'snidane' | 'obed' | 'vecere' | 'svacina';

export type WorkoutType = 'strength' | 'cardio' | 'sport' | 'mobility';

export type HabitCategory = 'doplnky' | 'pohyb' | 'regenerace' | 'mysl';

export type WidgetId =
  | 'quickMeal'
  | 'nutrition'
  | 'hydration'
  | 'movement'
  | 'habits'
  | 'recovery'
  | 'coach';

export type NavTab = 'today' | 'nutrition' | 'movement' | 'analytics' | 'settings';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface HabitDef {
  id: string;
  label: string;
  category: HabitCategory;
  active: boolean;
}

export interface UserProfile {
  id: 'default';
  displayName: string;
  goalMode: GoalMode;
  kcalTarget: number;
  kcalBandPct: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
  stepsTarget: number;
  sleepTargetHours: number;
  caffeineCutoffHour: number;
  habits: HabitDef[];
  favoriteSports: string[];
  visibleWidgets: WidgetId[];
  updatedAt: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD (Temporal.PlainDate)
  waterMl: number;
  caffeineCups: number;
  lastCaffeineTime?: string; // HH:MM
  steps: number;
  sleepHours?: number;
  sleepQuality?: number; // 1-5
  energy?: number; // 1-5
  mood?: number; // 1-5
  completedHabitIds: string[];
  note?: string;
  updatedAt: string;
}

export interface ParsedFoodItem {
  name: string;
  portion: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  matched: boolean;
}

export interface MealEntry {
  id: string;
  date: string;
  slot: MealSlot;
  title: string;
  rawInput?: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  items?: ParsedFoodItem[];
  photoThumb?: string;
  source: 'gemini' | 'czech-db' | 'favorite' | 'manual';
  createdAt: string;
  updatedAt: string;
}

export interface FavoriteMeal {
  id: string;
  title: string;
  defaultSlot: MealSlot;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseSet {
  reps: number;
  weightKg: number;
  done: boolean;
}

export interface LoggedExercise {
  name: string;
  sets: ExerciseSet[];
}

export interface WorkoutEntry {
  id: string;
  date: string;
  type: WorkoutType;
  title: string;
  sportName?: string;
  durationMin: number;
  distanceKm?: number;
  intensity: 1 | 2 | 3 | 4 | 5;
  estimatedKcal?: number;
  exercises?: LoggedExercise[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateExercise {
  name: string;
  targetSets: number;
  targetReps: number;
  defaultWeightKg: number;
}

export interface WorkoutTemplate {
  id: string;
  title: string;
  type: WorkoutType;
  sportName?: string;
  defaultDurationMin: number;
  exercises?: TemplateExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface BodyMetric {
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
  bodyFatPct?: number;
  note?: string;
  updatedAt: string;
}

export interface AiInsight {
  date: string; // YYYY-MM-DD
  summary: string;
  highlights: string[];
  suggestions: string[];
  balanceScore: number; // 0-100
  engine: 'gemini' | 'local-coach';
  createdAt: string;
}

export interface DeletedTombstones {
  meals: Record<string, string>;
  favoriteMeals: Record<string, string>;
  workouts: Record<string, string>;
  workoutTemplates: Record<string, string>;
  bodyMetrics: Record<string, string>;
}

export interface RytmusSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  profile: UserProfile;
  dailyLogs: DailyLog[];
  meals: MealEntry[];
  favoriteMeals: FavoriteMeal[];
  workouts: WorkoutEntry[];
  workoutTemplates: WorkoutTemplate[];
  bodyMetrics: BodyMetric[];
  aiInsights: AiInsight[];
  deletedIds: DeletedTombstones;
}

export interface AppState {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  meals: MealEntry[];
  favoriteMeals: FavoriteMeal[];
  workouts: WorkoutEntry[];
  workoutTemplates: WorkoutTemplate[];
  bodyMetrics: BodyMetric[];
  aiInsights: AiInsight[];
  deletedIds: DeletedTombstones;
}

export interface GistSyncConfig {
  token: string;
  gistId: string | null;
  lastSyncedAt: string | null;
  autoSync: boolean;
}

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  snidane: 'Snídaně',
  obed: 'Oběd',
  vecere: 'Večeře',
  svacina: 'Svačina',
};

export const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
  strength: 'Posilovna',
  sport: 'Sport',
  cardio: 'Kardio',
  mobility: 'Mobilita & Doma',
};

export const HABIT_CATEGORY_LABELS: Record<HabitCategory, string> = {
  doplnky: 'Doplňky',
  pohyb: 'Pohyb',
  regenerace: 'Regenerace',
  mysl: 'Mysl',
};

export const WIDGET_LABELS: Record<WidgetId, string> = {
  quickMeal: 'Rychlý zápis jídla',
  nutrition: 'Strava a kalorická zóna',
  hydration: 'Pitný režim a kofein',
  movement: 'Pohyb a kroky',
  habits: 'Denní návyky',
  recovery: 'Spánek, energie a váha',
  coach: 'Denní trenér',
};

export const GOAL_MODE_LABELS: Record<GoalMode, { title: string; desc: string }> = {
  maintain: {
    title: 'Udržování bez stresu',
    desc: 'Vyvážená energie v klidné zóně ±%, dostatek bílkovin a stabilní výkon.',
  },
  cut: {
    title: 'Lehký deficit',
    desc: 'Udržitelný mírný pokles hmotnosti bez hladu a bez ztráty síly.',
  },
  bulk: {
    title: 'Podpora výkonu a síly',
    desc: 'Lehký přebytek pro regeneraci po trénincích a růst svalové hmoty.',
  },
};
