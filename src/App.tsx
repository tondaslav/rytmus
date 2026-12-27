import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Home,
  Settings,
  Utensils,
} from 'lucide-react';
import { FitnessImportModal } from './components/FitnessImportModal';
import { PhotoMealModal } from './components/PhotoMealModal';
import {
  formatCzechFullDate,
  getTodayIso,
  isTodayIso,
  shiftIsoDate,
  suggestMealSlotNow,
} from './lib/dates';
import { loadGistConfig, saveGistConfig, syncWithGitHubGist } from './lib/gistSync';
import {
  createEmptyDailyLog,
  createInitialState,
  generateDemo14Days,
  isPersistentStorageAvailable,
  loadAppState,
  makeId,
  mergeStates,
  saveAppState,
  toSnapshot,
} from './lib/storage';
import type {
  AiInsight,
  AppState,
  BodyMetric,
  DailyLog,
  FavoriteMeal,
  GistSyncConfig,
  MealEntry,
  MealSlot,
  NavTab,
  RytmusSnapshot,
  ThemePreference,
  UserProfile,
  WorkoutEntry,
  WorkoutTemplate,
  WorkoutType,
} from './lib/types';
import { AnalyticsView } from './views/AnalyticsView';
import { MovementView } from './views/MovementView';
import { NutritionView } from './views/NutritionView';
import { RoutineSettingsView } from './views/RoutineSettingsView';
import { TodayView } from './views/TodayView';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
  { id: 'today', label: 'Dnes', icon: Home },
  { id: 'nutrition', label: 'Strava', icon: Utensils },
  { id: 'movement', label: 'Pohyb', icon: Activity },
  { id: 'analytics', label: 'Přehledy', icon: BarChart3 },
  { id: 'settings', label: 'Režim', icon: Settings },
];

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  today: { title: 'Dnes', subtitle: 'Denní přehled a rychlý zápis' },
  nutrition: { title: 'Strava', subtitle: 'Vyváženě bez počítání každého zrnka' },
  movement: { title: 'Pohyb', subtitle: 'Posilovna, sporty, kardio i domácí mobilita' },
  analytics: { title: 'Přehledy', subtitle: 'Trendy, které dávají smysl v čase' },
  settings: { title: 'Můj režim', subtitle: 'Přizpůsobení přesně na tvůj den' },
};

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 192 192" aria-hidden="true">
      <rect width="192" height="192" rx="44" fill="#2A6F4E" />
      <path
        d="M28 106h28l18-42 26 72 22-48 14 18h28"
        fill="none"
        stroke="#F7F6F2"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="144" cy="54" r="10" fill="#E59A6E" />
    </svg>
  );
}

function readStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem('color-scheme');
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function applyThemeMeta(pref: ThemePreference) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', pref === 'system' ? 'light dark' : pref);
  }
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [idbOk, setIdbOk] = useState(true);
  const [tab, setTab] = useState<NavTab>('today');
  const [movementInitialMode, setMovementInitialMode] = useState<WorkoutType>('strength');
  const [date, setDate] = useState<string>(() => getTodayIso());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [themePref, setThemePref] = useState<ThemePreference>(readStoredTheme);
  const [systemIsDark, setSystemIsDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const [gistConfig, setGistConfig] = useState<GistSyncConfig | null>(() => loadGistConfig());
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoModalSlot, setPhotoModalSlot] = useState<MealSlot>(suggestMealSlotNow);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const autoSyncTimer = useRef<number | null>(null);
  const latestStateRef = useRef<AppState | null>(null);

  const openPhotoMeal = useCallback((slot: MealSlot) => {
    setPhotoModalSlot(slot);
    setPhotoModalOpen(true);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Load persisted IndexedDB state on startup
  useEffect(() => {
    let active = true;
    void (async () => {
      const loaded = await loadAppState();
      const ok = await isPersistentStorageAvailable();
      if (!active) return;
      latestStateRef.current = loaded;
      setState(loaded);
      setIdbOk(ok);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Keep system color scheme and cross-tab theme override synchronized
  useEffect(() => {
    applyThemeMeta(themePref);
  }, [themePref]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMqChange = (e: MediaQueryListEvent) => setSystemIsDark(e.matches);
    mq.addEventListener('change', onMqChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next: ThemePreference = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setThemePref(next);
        applyThemeMeta(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleChangeTheme = useCallback((pref: ThemePreference) => {
    setThemePref(pref);
    applyThemeMeta(pref);
    try {
      if (pref === 'system') {
        localStorage.removeItem('color-scheme');
      } else {
        localStorage.setItem('color-scheme', pref);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const runSync = useCallback(
    async (configOverride?: GistSyncConfig, silent = false) => {
      const cfg = configOverride ?? gistConfig;
      const current = latestStateRef.current;
      if (!cfg || !current) return;
      setSyncBusy(true);
      setSyncError(null);
      try {
        const res = await syncWithGitHubGist(current, cfg);
        latestStateRef.current = res.mergedState;
        setState(res.mergedState);
        setGistConfig(res.config);
        await saveAppState(res.mergedState);
        if (!silent) notify('Synchronizace s GitHub Gist hotová.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Chyba synchronizace';
        setSyncError(msg);
        if (!silent) notify(msg);
      } finally {
        setSyncBusy(false);
      }
    },
    [gistConfig, notify]
  );

  const commitState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        latestStateRef.current = next;
        void saveAppState(next);

        if (gistConfig?.autoSync && gistConfig.token) {
          if (autoSyncTimer.current) window.clearTimeout(autoSyncTimer.current);
          autoSyncTimer.current = window.setTimeout(() => {
            void runSync(undefined, true);
          }, 3000);
        }
        return next;
      });
    },
    [gistConfig, runSync]
  );

  // Domain mutators
  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      commitState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch, updatedAt: new Date().toISOString() },
      }));
    },
    [commitState]
  );

  const updateDailyLog = useCallback(
    (targetDate: string, patch: Partial<DailyLog>) => {
      commitState((prev) => {
        const existing = prev.dailyLogs.find((l) => l.date === targetDate) ?? createEmptyDailyLog(targetDate);
        const updated: DailyLog = { ...existing, ...patch, date: targetDate, updatedAt: new Date().toISOString() };
        const others = prev.dailyLogs.filter((l) => l.date !== targetDate);
        return { ...prev, dailyLogs: [...others, updated] };
      });
    },
    [commitState]
  );

  const addMeal = useCallback(
    (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const entry: MealEntry = { ...meal, id: makeId('meal'), createdAt: now, updatedAt: now };
      commitState((prev) => ({ ...prev, meals: [...prev.meals, entry] }));
    },
    [commitState]
  );

  const updateMeal = useCallback(
    (meal: MealEntry) => {
      commitState((prev) => ({
        ...prev,
        meals: prev.meals.map((m) => (m.id === meal.id ? meal : m)),
      }));
    },
    [commitState]
  );

  const deleteMeal = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        meals: prev.meals.filter((m) => m.id !== id),
        deletedIds: { ...prev.deletedIds, meals: { ...prev.deletedIds.meals, [id]: now } },
      }));
      notify('Jídlo smazáno.');
    },
    [commitState, notify]
  );

  const addFavorite = useCallback(
    (fav: Omit<FavoriteMeal, 'id' | 'usageCount' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const entry: FavoriteMeal = {
        ...fav,
        id: makeId('fav'),
        usageCount: 1,
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({ ...prev, favoriteMeals: [entry, ...prev.favoriteMeals] }));
    },
    [commitState]
  );

  const logFavorite = useCallback(
    (fav: FavoriteMeal, slot: MealSlot) => {
      const now = new Date().toISOString();
      const meal: MealEntry = {
        id: makeId('meal'),
        date,
        slot,
        title: fav.title,
        kcal: fav.kcal,
        proteinG: fav.proteinG,
        carbsG: fav.carbsG,
        fatG: fav.fatG,
        fiberG: fav.fiberG,
        source: 'favorite',
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({
        ...prev,
        meals: [...prev.meals, meal],
        favoriteMeals: prev.favoriteMeals.map((f) =>
          f.id === fav.id ? { ...f, usageCount: f.usageCount + 1, updatedAt: now } : f
        ),
      }));
      notify(`Přidáno: ${fav.title}`);
    },
    [commitState, date, notify]
  );

  const deleteFavorite = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        favoriteMeals: prev.favoriteMeals.filter((f) => f.id !== id),
        deletedIds: {
          ...prev.deletedIds,
          favoriteMeals: { ...prev.deletedIds.favoriteMeals, [id]: now },
        },
      }));
    },
    [commitState]
  );

  const addWorkout = useCallback(
    (w: Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const entry: WorkoutEntry = { ...w, id: makeId('wrk'), createdAt: now, updatedAt: now };
      commitState((prev) => ({ ...prev, workouts: [...prev.workouts, entry] }));
    },
    [commitState]
  );

  const deleteWorkout = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        workouts: prev.workouts.filter((w) => w.id !== id),
        deletedIds: { ...prev.deletedIds, workouts: { ...prev.deletedIds.workouts, [id]: now } },
      }));
      notify('Aktivita smazána.');
    },
    [commitState, notify]
  );

  const addTemplate = useCallback(
    (t: Omit<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const entry: WorkoutTemplate = { ...t, id: makeId('tpl'), createdAt: now, updatedAt: now };
      commitState((prev) => ({ ...prev, workoutTemplates: [...prev.workoutTemplates, entry] }));
    },
    [commitState]
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        workoutTemplates: prev.workoutTemplates.filter((t) => t.id !== id),
        deletedIds: {
          ...prev.deletedIds,
          workoutTemplates: { ...prev.deletedIds.workoutTemplates, [id]: now },
        },
      }));
    },
    [commitState]
  );

  const saveBodyMetric = useCallback(
    (metric: Omit<BodyMetric, 'updatedAt'>) => {
      const updated: BodyMetric = { ...metric, updatedAt: new Date().toISOString() };
      commitState((prev) => ({
        ...prev,
        bodyMetrics: [...prev.bodyMetrics.filter((b) => b.date !== metric.date), updated],
      }));
    },
    [commitState]
  );

  const deleteBodyMetric = useCallback(
    (targetDate: string) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        bodyMetrics: prev.bodyMetrics.filter((b) => b.date !== targetDate),
        deletedIds: {
          ...prev.deletedIds,
          bodyMetrics: { ...prev.deletedIds.bodyMetrics, [targetDate]: now },
        },
      }));
    },
    [commitState]
  );

  const saveInsight = useCallback(
    (insight: AiInsight) => {
      commitState((prev) => ({
        ...prev,
        aiInsights: [...prev.aiInsights.filter((i) => i.date !== insight.date), insight],
      }));
    },
    [commitState]
  );

  const handleNavigate = useCallback((nextTab: NavTab, workoutMode?: WorkoutType) => {
    if (workoutMode) setMovementInitialMode(workoutMode);
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExportJson = useCallback(() => {
    if (!state) return;
    const blob = new Blob([JSON.stringify(toSnapshot(state), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rytmus-zaloha-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Záloha stažena.');
  }, [state, notify]);

  const handleImportJson = useCallback(
    async (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as RytmusSnapshot;
        if (!parsed || !parsed.profile || !Array.isArray(parsed.meals)) {
          throw new Error('Neplatný formát souboru.');
        }
        commitState((prev) => mergeStates(prev, parsed));
        notify('Záloha úspěšně sloučena a obnovena.');
      } catch (err) {
        notify(`Nepodařilo se načíst zálohu: ${err instanceof Error ? err.message : 'chyba'}`);
      }
    },
    [commitState, notify]
  );

  const handleConnectGist = useCallback(
    async (token: string) => {
      const cfg: GistSyncConfig = { token, gistId: null, lastSyncedAt: null, autoSync: true };
      saveGistConfig(cfg);
      setGistConfig(cfg);
      await runSync(cfg, false);
    },
    [runSync]
  );

  const handleDisconnectGist = useCallback(() => {
    saveGistConfig(null);
    setGistConfig(null);
    setSyncError(null);
    notify('Synchronizace odpojena.');
  }, [notify]);

  const todayLog = useMemo(
    () => state?.dailyLogs.find((l) => l.date === date) ?? createEmptyDailyLog(date),
    [state, date]
  );
  const todayMeals = useMemo(
    () => state?.meals.filter((m) => m.date === date) ?? [],
    [state, date]
  );
  const todayWorkouts = useMemo(
    () => state?.workouts.filter((w) => w.date === date) ?? [],
    [state, date]
  );
  const todayInsight = useMemo(
    () => state?.aiInsights.find((i) => i.date === date),
    [state, date]
  );

  if (!state) {
    return (
      <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
        Načítám Rytmus…
      </div>
    );
  }

  const dateHeader = formatCzechFullDate(date);
  const syncLabel = syncBusy
    ? 'Synchronizuji…'
    : syncError
      ? 'Chyba syncu'
      : gistConfig
        ? 'Synchronizováno'
        : idbOk
          ? 'Uloženo v zařízení'
          : 'Dočasná paměť';
  const syncClass = syncError ? 'error' : !idbOk ? 'warn' : gistConfig ? 'ok' : '';

  return (
    <div className="app-shell">
      <aside className="side-rail" aria-label="Hlavní navigace">
        <div>
          <div className="brand-lockup">
            <BrandMark />
            <span>Rytmus</span>
          </div>
          <nav className="rail-nav">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => handleNavigate(id)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="rail-footer">
          <span className={`sync-indicator ${syncClass}`}>{syncLabel}</span>
          <span className="subtle" style={{ fontSize: '0.75rem', paddingInline: '0.2rem' }}>
            {state.profile.goalMode === 'maintain'
              ? 'Klidný režim · 0 Kč'
              : state.profile.goalMode === 'cut'
                ? 'Lehký deficit · 0 Kč'
                : 'Výkon a síla · 0 Kč'}
          </span>
        </div>
      </aside>

      <main className="main-area">
        <div className="mobile-topbar">
          <div className="brand-lockup">
            <BrandMark />
            <span>Rytmus</span>
          </div>
          <span className={`sync-indicator ${syncClass}`}>{syncLabel}</span>
        </div>

        <header className="page-header">
          <div className="page-header-copy">
            <h1>{tab === 'today' ? dateHeader.label : TAB_TITLES[tab].title}</h1>
            <p className="muted" style={{ fontSize: '0.9rem' }}>
              {tab === 'today' ? dateHeader.subtitle : TAB_TITLES[tab].subtitle}
            </p>
          </div>

          {tab !== 'settings' && (
            <div className="date-switcher" aria-label="Přepínání dne">
              <button
                type="button"
                aria-label="Předchozí den"
                onClick={() => setDate((d) => shiftIsoDate(d, -1))}
              >
                <ChevronLeft size={18} />
              </button>
              <span className="date-switcher-label">
                {isTodayIso(date) ? 'Dnes' : dateHeader.label.replace(/^[^,]+,\s*/, '')}
              </span>
              <button
                type="button"
                aria-label="Následující den"
                onClick={() => setDate((d) => shiftIsoDate(d, 1))}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </header>

        {!idbOk && (
          <div className="notice amber" style={{ marginBlockEnd: '1rem' }}>
            Tento prohlížeč omezuje lokální úložiště — pro trvalé ukládání doporučujeme otevřít aplikaci napřímo nebo používat zálohu (.json).
          </div>
        )}

        {tab === 'today' && (
          <TodayView
            date={date}
            profile={state.profile}
            todayLog={todayLog}
            todayMeals={todayMeals}
            todayWorkouts={todayWorkouts}
            allDailyLogs={state.dailyLogs}
            favoriteMeals={state.favoriteMeals}
            bodyMetrics={state.bodyMetrics}
            insight={todayInsight}
            onUpdateLog={(patch) => updateDailyLog(date, patch)}
            onAddMeal={addMeal}
            onLogFavorite={logFavorite}
            onSaveWeight={(w) => {
              const existing = state.bodyMetrics.find((m) => m.date === date);
              saveBodyMetric({ ...existing, date, weightKg: w });
              notify(`Váha uložena: ${w} kg`);
            }}
            onSaveInsight={saveInsight}
            onNavigate={handleNavigate}
            onOpenPhotoMeal={openPhotoMeal}
            onNotify={notify}
          />
        )}

        {tab === 'nutrition' && (
          <NutritionView
            date={date}
            profile={state.profile}
            meals={todayMeals}
            favoriteMeals={state.favoriteMeals}
            onAddMeal={addMeal}
            onUpdateMeal={updateMeal}
            onDeleteMeal={deleteMeal}
            onAddFavorite={addFavorite}
            onLogFavorite={logFavorite}
            onDeleteFavorite={deleteFavorite}
            onOpenPhotoMeal={openPhotoMeal}
            onNotify={notify}
          />
        )}

        {tab === 'movement' && (
          <MovementView
            key={movementInitialMode}
            date={date}
            initialMode={movementInitialMode}
            profile={state.profile}
            workouts={state.workouts}
            templates={state.workoutTemplates}
            onAddWorkout={addWorkout}
            onDeleteWorkout={deleteWorkout}
            onAddTemplate={addTemplate}
            onAddSportToProfile={(sport) => {
              if (!state.profile.favoriteSports.includes(sport)) {
                updateProfile({ favoriteSports: [...state.profile.favoriteSports, sport] });
              }
            }}
            onOpenFitnessImport={() => setImportModalOpen(true)}
            onNotify={notify}
          />
        )}

        {tab === 'analytics' && (
          <AnalyticsView
            date={date}
            profile={state.profile}
            dailyLogs={state.dailyLogs}
            meals={state.meals}
            workouts={state.workouts}
            bodyMetrics={state.bodyMetrics}
            onSaveMetric={saveBodyMetric}
            onDeleteMetric={deleteBodyMetric}
            onNotify={notify}
          />
        )}

        {tab === 'settings' && (
          <RoutineSettingsView
            profile={state.profile}
            templates={state.workoutTemplates}
            themePref={themePref}
            systemIsDark={systemIsDark}
            gistConfig={gistConfig}
            syncBusy={syncBusy}
            onUpdateProfile={updateProfile}
            onDeleteTemplate={deleteTemplate}
            onChangeTheme={handleChangeTheme}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onConnectGist={handleConnectGist}
            onSyncGistNow={() => runSync(undefined, false)}
            onDisconnectGist={handleDisconnectGist}
            onOpenFitnessImport={() => setImportModalOpen(true)}
            onLoadDemo={() => {
              commitState((prev) => generateDemo14Days(prev));
              notify('Načteno 14 dní ukázkových dat.');
            }}
            onResetAll={() => {
              const fresh = createInitialState();
              latestStateRef.current = fresh;
              setState(fresh);
              void saveAppState(fresh);
              notify('Všechna data byla smazána.');
            }}
            onNotify={notify}
          />
        )}
      </main>

      <PhotoMealModal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        date={date}
        defaultSlot={photoModalSlot}
        onSaveMeal={addMeal}
        onSaveFavorite={addFavorite}
        onNotify={notify}
      />

      <FitnessImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        state={state}
        onApplyImport={(nextState, summaryMsg) => {
          commitState(() => nextState);
          notify(summaryMsg);
        }}
      />

      <nav className="bottom-nav" aria-label="Spodní navigace">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => handleNavigate(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
