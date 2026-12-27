import { getTodayIso, shiftIsoDate } from './dates';
import type {
  AppState,
  BodyMetric,
  DailyLog,
  DeletedTombstones,
  FavoriteMeal,
  RytmusSnapshot,
  UserProfile,
  WorkoutEntry,
  WorkoutTemplate,
} from './types';

const DB_NAME = 'rytmus-idb';
const DB_VERSION = 1;
const SNAPSHOT_STORE = 'snapshots';
const SNAPSHOT_KEY = 'state';

let memoryFallback: AppState | null = null;
let idbAvailable: boolean | null = null;

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyTombstones(): DeletedTombstones {
  return {
    meals: {},
    favoriteMeals: {},
    workouts: {},
    workoutTemplates: {},
    bodyMetrics: {},
  };
}

export function createDefaultProfile(): UserProfile {
  return {
    id: 'default',
    displayName: 'Sportovec',
    goalMode: 'maintain',
    kcalTarget: 2450,
    kcalBandPct: 12,
    proteinTargetG: 140,
    carbsTargetG: 275,
    fatTargetG: 80,
    waterTargetMl: 2600,
    stepsTarget: 9000,
    sleepTargetHours: 7.5,
    caffeineCutoffHour: 15,
    habits: [
      { id: 'h_vitd', label: 'Vitamín D & omega-3', category: 'doplnky', active: true },
      { id: 'h_creatine', label: 'Kreatin (5 g)', category: 'doplnky', active: true },
      { id: 'h_stretch', label: '10 min mobilita nebo protažení', category: 'pohyb', active: true },
      { id: 'h_veg', label: 'Zelenina nebo ovoce ke 2 jídlům', category: 'regenerace', active: true },
      { id: 'h_walk', label: 'Krátká procházka na světle', category: 'pohyb', active: true },
      { id: 'h_noscreen', label: 'Bez mobilu 30 min před spaním', category: 'mysl', active: true },
    ],
    favoriteSports: ['Hokej', 'Volejbal', 'Běh', 'Kolo', 'Fotbal', 'Plavání', 'Tenis'],
    visibleWidgets: ['quickMeal', 'nutrition', 'hydration', 'movement', 'habits', 'recovery', 'coach'],
    updatedAt: new Date().toISOString(),
  };
}

export function createStarterFavorites(): FavoriteMeal[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'fav_eggs',
      title: '3 vejce, 2 krajíce chleba, šunka',
      defaultSlot: 'snidane',
      kcal: 585,
      proteinG: 37,
      carbsG: 54,
      fatG: 24,
      fiberG: 6,
      usageCount: 4,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'fav_oats',
      title: 'Ovesná kaše s banánem a proteinem',
      defaultSlot: 'snidane',
      kcal: 495,
      proteinG: 36,
      carbsG: 66,
      fatG: 9,
      fiberG: 8,
      usageCount: 3,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'fav_chicken_rice',
      title: 'Kuřecí prsa (180 g), rýže, okurka',
      defaultSlot: 'obed',
      kcal: 465,
      proteinG: 49,
      carbsG: 54,
      fatG: 5,
      fiberG: 2,
      usageCount: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'fav_tvaroh',
      title: 'Tvaroh s borůvkami a mandlemi',
      defaultSlot: 'svacina',
      kcal: 380,
      proteinG: 31,
      carbsG: 24,
      fatG: 18,
      fiberG: 5,
      usageCount: 3,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createStarterTemplates(): WorkoutTemplate[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'tpl_fullbody',
      title: 'Celé tělo — Posilovna',
      type: 'strength',
      defaultDurationMin: 60,
      exercises: [
        { name: 'Dřep s velkou činkou', targetSets: 3, targetReps: 8, defaultWeightKg: 70 },
        { name: 'Bench press', targetSets: 3, targetReps: 8, defaultWeightKg: 65 },
        { name: 'Přítahy v předklonu', targetSets: 3, targetReps: 10, defaultWeightKg: 55 },
        { name: 'Tlaky na ramena', targetSets: 3, targetReps: 10, defaultWeightKg: 35 },
        { name: 'Výpady / RDL', targetSets: 3, targetReps: 10, defaultWeightKg: 50 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_upper',
      title: 'Upper Body (Tlak / Tah)',
      type: 'strength',
      defaultDurationMin: 55,
      exercises: [
        { name: 'Bench press', targetSets: 4, targetReps: 6, defaultWeightKg: 70 },
        { name: 'Shyby / stahování kladky', targetSets: 3, targetReps: 8, defaultWeightKg: 60 },
        { name: 'Tlaky na šikmé lavici', targetSets: 3, targetReps: 10, defaultWeightKg: 24 },
        { name: 'Face pulls', targetSets: 3, targetReps: 15, defaultWeightKg: 20 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_hockey',
      title: 'Hokej / Volejbal zápas',
      type: 'sport',
      sportName: 'Hokej',
      defaultDurationMin: 75,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_mobility',
      title: 'Domácí mobilita a core',
      type: 'mobility',
      defaultDurationMin: 15,
      exercises: [
        { name: 'Kyčle + hrudní páteř', targetSets: 2, targetReps: 10, defaultWeightKg: 0 },
        { name: 'Kliky', targetSets: 3, targetReps: 15, defaultWeightKg: 0 },
        { name: 'Plank (s)', targetSets: 3, targetReps: 45, defaultWeightKg: 0 },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    waterMl: 0,
    caffeineCups: 0,
    steps: 0,
    completedHabitIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createInitialState(): AppState {
  return {
    profile: createDefaultProfile(),
    dailyLogs: [],
    meals: [],
    favoriteMeals: createStarterFavorites(),
    workouts: [],
    workoutTemplates: createStarterTemplates(),
    bodyMetrics: [],
    aiInsights: [],
    deletedIds: emptyTombstones(),
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
        db.createObjectStore(SNAPSHOT_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function isPersistentStorageAvailable(): Promise<boolean> {
  if (idbAvailable !== null) return idbAvailable;
  try {
    const db = await openDb();
    db.close();
    idbAvailable = true;
    return true;
  } catch {
    idbAvailable = false;
    return false;
  }
}

export async function loadAppState(): Promise<AppState> {
  try {
    const db = await openDb();
    const state = await new Promise<AppState | undefined>((resolve, reject) => {
      const tx = db.transaction(SNAPSHOT_STORE, 'readonly');
      const store = tx.objectStore(SNAPSHOT_STORE);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve(req.result as AppState | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    idbAvailable = true;
    if (state && state.profile) {
      return {
        ...createInitialState(),
        ...state,
        deletedIds: { ...emptyTombstones(), ...(state.deletedIds ?? {}) },
      };
    }
    const fresh = createInitialState();
    await saveAppState(fresh);
    return fresh;
  } catch {
    idbAvailable = false;
    if (!memoryFallback) memoryFallback = createInitialState();
    return memoryFallback;
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  memoryFallback = state;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SNAPSHOT_STORE, 'readwrite');
      const store = tx.objectStore(SNAPSHOT_STORE);
      const req = store.put(state, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
    idbAvailable = true;
  } catch {
    idbAvailable = false;
  }
}

export function toSnapshot(state: AppState): RytmusSnapshot {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    ...state,
  };
}

export function mergeStates(local: AppState, remote: RytmusSnapshot): AppState {
  const mergedTombstones: DeletedTombstones = {
    meals: { ...local.deletedIds.meals, ...(remote.deletedIds?.meals ?? {}) },
    favoriteMeals: { ...local.deletedIds.favoriteMeals, ...(remote.deletedIds?.favoriteMeals ?? {}) },
    workouts: { ...local.deletedIds.workouts, ...(remote.deletedIds?.workouts ?? {}) },
    workoutTemplates: {
      ...local.deletedIds.workoutTemplates,
      ...(remote.deletedIds?.workoutTemplates ?? {}),
    },
    bodyMetrics: { ...local.deletedIds.bodyMetrics, ...(remote.deletedIds?.bodyMetrics ?? {}) },
  };

  function mergeByKey<T extends { updatedAt?: string; createdAt?: string }>(
    a: T[],
    b: T[],
    keyFn: (item: T) => string,
    tombstones?: Record<string, string>
  ): T[] {
    const map = new Map<string, T>();
    const tsOf = (x: T) => x.updatedAt || x.createdAt || '';
    for (const item of [...a, ...b]) {
      const k = keyFn(item);
      const deletedAt = tombstones?.[k];
      if (deletedAt && deletedAt >= tsOf(item)) continue;
      const existing = map.get(k);
      if (!existing || tsOf(item) >= tsOf(existing)) {
        map.set(k, item);
      }
    }
    return Array.from(map.values());
  }

  const profile =
    (remote.profile?.updatedAt ?? '') > (local.profile?.updatedAt ?? '')
      ? remote.profile
      : local.profile;

  return {
    profile,
    dailyLogs: mergeByKey(local.dailyLogs, remote.dailyLogs ?? [], (x) => x.date),
    meals: mergeByKey(local.meals, remote.meals ?? [], (x) => x.id, mergedTombstones.meals),
    favoriteMeals: mergeByKey(
      local.favoriteMeals,
      remote.favoriteMeals ?? [],
      (x) => x.id,
      mergedTombstones.favoriteMeals
    ),
    workouts: mergeByKey(
      local.workouts,
      remote.workouts ?? [],
      (x) => x.id,
      mergedTombstones.workouts
    ),
    workoutTemplates: mergeByKey(
      local.workoutTemplates,
      remote.workoutTemplates ?? [],
      (x) => x.id,
      mergedTombstones.workoutTemplates
    ),
    bodyMetrics: mergeByKey(
      local.bodyMetrics,
      remote.bodyMetrics ?? [],
      (x) => x.date,
      mergedTombstones.bodyMetrics
    ),
    aiInsights: mergeByKey(local.aiInsights, remote.aiInsights ?? [], (x) => x.date),
    deletedIds: mergedTombstones,
  };
}

export function generateDemo14Days(base: AppState): AppState {
  const today = getTodayIso();
  const now = new Date().toISOString();
  const nextDailyLogs: DailyLog[] = [...base.dailyLogs.filter((l) => l.date < shiftIsoDate(today, -13))];
  const nextMeals = [...base.meals.filter((m) => m.date < shiftIsoDate(today, -13))];
  const nextWorkouts: WorkoutEntry[] = [...base.workouts.filter((w) => w.date < shiftIsoDate(today, -13))];
  const nextMetrics: BodyMetric[] = [...base.bodyMetrics.filter((b) => b.date < shiftIsoDate(today, -13))];

  const sampleBreakfasts = [
    { title: '3 vejce, 2 krajíce chleba, šunka', kcal: 560, p: 36, c: 52, f: 22 },
    { title: 'Ovesná kaše s banánem a proteinem', kcal: 490, p: 34, c: 65, f: 9 },
    { title: 'Řecký jogurt, granola, borůvky', kcal: 460, p: 24, c: 55, f: 15 },
  ];
  const sampleLunches = [
    { title: 'Kuřecí prsa (180 g), rýže, okurka', kcal: 590, p: 52, c: 70, f: 9 },
    { title: 'Hovězí guláš, 4 knedlíky', kcal: 740, p: 38, c: 82, f: 27 },
    { title: 'Losos, vařené brambory, brokolice', kcal: 640, p: 39, c: 50, f: 29 },
    { title: 'Špagety Bolognese', kcal: 620, p: 34, c: 68, f: 22 },
  ];
  const sampleDinners = [
    { title: 'Cottage, kváskový chléb, rajčata', kcal: 510, p: 31, c: 54, f: 17 },
    { title: 'Krůtí prsa, batáty, zeleninový salát', kcal: 540, p: 44, c: 52, f: 15 },
    { title: 'Vaječná omeleta se šunkou a sýrem', kcal: 570, p: 38, c: 18, f: 37 },
  ];
  const weights = [81.6, 81.9, 81.3, 81.5, 81.1, 81.4, 81.0, 81.2, 80.9, 81.0, 80.7, 80.9, 80.6, 80.8];

  for (let i = 13; i >= 0; i -= 1) {
    const date = shiftIsoDate(today, -i);
    const idx = 13 - i;
    const isGym = idx % 3 === 0;
    const isHockey = idx === 2 || idx === 9;
    const isVolley = idx === 5 || idx === 12;
    const isRun = idx === 4 || idx === 11;

    const activeHabitIds = base.profile.habits.filter((h) => h.active).map((h) => h.id);
    const completedHabitIds = activeHabitIds.filter((_, hIdx) => (idx + hIdx) % 4 !== 0);

    nextDailyLogs.push({
      date,
      waterMl: 2100 + ((idx * 250) % 1000),
      caffeineCups: (idx % 3) + 1,
      lastCaffeineTime: idx % 4 === 0 ? '16:15' : '13:30',
      steps: isRun ? 12400 : isHockey ? 9800 : 7200 + ((idx * 650) % 4200),
      sleepHours: Math.round((6.6 + ((idx * 0.35) % 1.8)) * 2) / 2,
      sleepQuality: ((idx + 2) % 3) + 3,
      energy: ((idx + 1) % 3) + 3,
      mood: ((idx + 3) % 2) + 4,
      completedHabitIds,
      updatedAt: now,
    });

    const b = sampleBreakfasts[idx % sampleBreakfasts.length];
    const l = sampleLunches[idx % sampleLunches.length];
    const d = sampleDinners[idx % sampleDinners.length];
    nextMeals.push(
      {
        id: makeId('meal'),
        date,
        slot: 'snidane',
        title: b.title,
        kcal: b.kcal,
        proteinG: b.p,
        carbsG: b.c,
        fatG: b.f,
        source: 'czech-db',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: makeId('meal'),
        date,
        slot: 'obed',
        title: l.title,
        kcal: l.kcal,
        proteinG: l.p,
        carbsG: l.c,
        fatG: l.f,
        source: 'czech-db',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: makeId('meal'),
        date,
        slot: 'svacina',
        title: 'Tvaroh s banánem a mandlemi',
        kcal: 420,
        proteinG: 30,
        carbsG: 40,
        fatG: 15,
        source: 'favorite',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: makeId('meal'),
        date,
        slot: 'vecere',
        title: d.title,
        kcal: d.kcal,
        proteinG: d.p,
        carbsG: d.c,
        fatG: d.f,
        source: 'czech-db',
        createdAt: now,
        updatedAt: now,
      }
    );

    if (isGym) {
      const prog = Math.floor(idx / 3);
      nextWorkouts.push({
        id: makeId('wrk'),
        date,
        type: 'strength',
        title: 'Celé tělo — Posilovna',
        durationMin: 60,
        intensity: 4,
        estimatedKcal: 380,
        exercises: [
          {
            name: 'Dřep s velkou činkou',
            sets: [
              { reps: 8, weightKg: 70 + prog * 2.5, done: true },
              { reps: 8, weightKg: 70 + prog * 2.5, done: true },
              { reps: 8, weightKg: 70 + prog * 2.5, done: true },
            ],
          },
          {
            name: 'Bench press',
            sets: [
              { reps: 8, weightKg: 62.5 + prog * 2.5, done: true },
              { reps: 8, weightKg: 62.5 + prog * 2.5, done: true },
              { reps: 7, weightKg: 62.5 + prog * 2.5, done: true },
            ],
          },
          {
            name: 'Přítahy v předklonu',
            sets: [
              { reps: 10, weightKg: 55 + prog * 2.5, done: true },
              { reps: 10, weightKg: 55 + prog * 2.5, done: true },
            ],
          },
        ],
        createdAt: now,
        updatedAt: now,
      });
    } else if (isHockey) {
      nextWorkouts.push({
        id: makeId('wrk'),
        date,
        type: 'sport',
        title: 'Hokej s partou',
        sportName: 'Hokej',
        durationMin: 75,
        intensity: 5,
        estimatedKcal: 920,
        notes: 'Rychlé tempo, dobrá kondice.',
        createdAt: now,
        updatedAt: now,
      });
    } else if (isVolley) {
      nextWorkouts.push({
        id: makeId('wrk'),
        date,
        type: 'sport',
        title: 'Volejbal',
        sportName: 'Volejbal',
        durationMin: 90,
        intensity: 3,
        estimatedKcal: 620,
        createdAt: now,
        updatedAt: now,
      });
    } else if (isRun) {
      nextWorkouts.push({
        id: makeId('wrk'),
        date,
        type: 'cardio',
        title: 'Lehký běh venku',
        durationMin: 38,
        distanceKm: 6.5,
        intensity: 3,
        estimatedKcal: 360,
        createdAt: now,
        updatedAt: now,
      });
    } else if (idx % 2 === 1) {
      nextWorkouts.push({
        id: makeId('wrk'),
        date,
        type: 'mobility',
        title: 'Domácí mobilita a core',
        durationMin: 15,
        intensity: 2,
        estimatedKcal: 60,
        createdAt: now,
        updatedAt: now,
      });
    }

    nextMetrics.push({
      date,
      weightKg: weights[idx] ?? 81.0,
      waistCm: idx % 7 === 0 ? 84.5 - Math.floor(idx / 7) * 0.4 : undefined,
      updatedAt: now,
    });
  }

  return {
    ...base,
    dailyLogs: nextDailyLogs,
    meals: nextMeals,
    workouts: nextWorkouts,
    bodyMetrics: nextMetrics,
  };
}
