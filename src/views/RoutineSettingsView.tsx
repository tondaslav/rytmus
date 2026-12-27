import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  ExternalLink,
  FileUp,
  HeartPulse,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ModalDialog } from '../components/ModalDialog';
import { getSavedGeminiKey, saveGeminiKey, testGeminiKey } from '../lib/aiClient';
import type { HealthConnectAvailability } from '../lib/healthConnect';
import type {
  GistSyncConfig,
  GoalMode,
  HabitCategory,
  ThemePreference,
  UserProfile,
  WidgetId,
  WorkoutTemplate,
} from '../lib/types';
import {
  GOAL_MODE_LABELS,
  HABIT_CATEGORY_LABELS,
  WIDGET_LABELS,
} from '../lib/types';

interface RoutineSettingsViewProps {
  profile: UserProfile;
  templates: WorkoutTemplate[];
  themePref: ThemePreference;
  systemIsDark: boolean;
  gistConfig: GistSyncConfig | null;
  syncBusy: boolean;
  hcNative: boolean;
  hcAvailability: HealthConnectAvailability | null;
  hcGranted: boolean;
  hcBusy: boolean;
  hcLastSync: string | null;
  hcAutoSync: boolean;
  onToggleHcAutoSync: (enabled: boolean) => void;
  onConnectHealthConnect: () => void;
  onSyncHealthConnect: () => void;
  onOpenHealthConnectSettings: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onDeleteTemplate: (id: string) => void;
  onChangeTheme: (pref: ThemePreference) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => Promise<void>;
  onConnectGist: (token: string) => Promise<void>;
  onSyncGistNow: () => Promise<void>;
  onDisconnectGist: () => void;
  onOpenFitnessImport: () => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
  onNotify: (msg: string) => void;
}

const ALL_WIDGETS: WidgetId[] = [
  'quickMeal',
  'nutrition',
  'hydration',
  'movement',
  'habits',
  'recovery',
  'coach',
];

export function RoutineSettingsView({
  profile,
  templates,
  themePref,
  systemIsDark,
  gistConfig,
  syncBusy,
  hcNative,
  hcAvailability,
  hcGranted,
  hcBusy,
  hcLastSync,
  hcAutoSync,
  onToggleHcAutoSync,
  onConnectHealthConnect,
  onSyncHealthConnect,
  onOpenHealthConnectSettings,
  onUpdateProfile,
  onDeleteTemplate,
  onChangeTheme,
  onExportJson,
  onImportJson,
  onConnectGist,
  onSyncGistNow,
  onDisconnectGist,
  onOpenFitnessImport,
  onLoadDemo,
  onResetAll,
  onNotify,
}: RoutineSettingsViewProps) {
  const [newHabitLabel, setNewHabitLabel] = useState('');
  const [newHabitCat, setNewHabitCat] = useState<HabitCategory>('doplnky');
  const [newSport, setNewSport] = useState('');

  const initialKey = getSavedGeminiKey();
  const [geminiKey, setGeminiKey] = useState(initialKey.key);
  const [persistGeminiKey, setPersistGeminiKey] = useState(initialKey.persist);
  const [geminiStatus, setGeminiStatus] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState(false);

  const [gistTokenInput, setGistTokenInput] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function addHabit(e: FormEvent) {
    e.preventDefault();
    const label = newHabitLabel.trim();
    if (!label) return;
    onUpdateProfile({
      habits: [
        ...profile.habits,
        { id: `h_${Date.now().toString(36)}`, label, category: newHabitCat, active: true },
      ],
    });
    setNewHabitLabel('');
    onNotify('Návyk přidán.');
  }

  function addSport(e: FormEvent) {
    e.preventDefault();
    const s = newSport.trim();
    if (!s || profile.favoriteSports.includes(s)) return;
    onUpdateProfile({ favoriteSports: [...profile.favoriteSports, s] });
    setNewSport('');
    onNotify(`Sport „${s}“ přidán.`);
  }

  const orderedWidgets = [
    ...profile.visibleWidgets,
    ...ALL_WIDGETS.filter((w) => !profile.visibleWidgets.includes(w)),
  ];

  function toggleWidget(id: WidgetId) {
    const visible = profile.visibleWidgets.includes(id);
    if (visible) {
      if (profile.visibleWidgets.length <= 1) return;
      onUpdateProfile({ visibleWidgets: profile.visibleWidgets.filter((w) => w !== id) });
    } else {
      onUpdateProfile({ visibleWidgets: [...profile.visibleWidgets, id] });
    }
  }

  function moveWidget(id: WidgetId, dir: -1 | 1) {
    const list = [...profile.visibleWidgets];
    const idx = list.indexOf(id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    onUpdateProfile({ visibleWidgets: list });
  }

  async function handleSaveGemini() {
    saveGeminiKey(geminiKey, persistGeminiKey);
    if (!geminiKey.trim()) {
      setGeminiStatus('Klíč odstraněn — používá se vestavěná česká databáze 175+ potravin.');
      return;
    }
    setTestingKey(true);
    const res = await testGeminiKey(geminiKey);
    setTestingKey(false);
    setGeminiStatus(res.message);
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportJson(text);
    } finally {
      e.target.value = '';
    }
  }

  async function handleConnectGistForm(e: FormEvent) {
    e.preventDefault();
    if (!gistTokenInput.trim()) return;
    await onConnectGist(gistTokenInput.trim());
    setGistTokenInput('');
  }

  return (
    <div className="settings-grid">
      {/* Zero-cost banner */}
      <div className="notice accent">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong>Provoz 0 Kč navždy.</strong> Všechna tvoje data se ukládají bezpečně přímo v tomto zařízení. Žádná platební karta ani skryté poplatky.
        </div>
      </div>

      {/* Health Connect (Android native or Web APK promo) */}
      <section className="card">
        <div className="card-head" style={{ flexWrap: 'wrap' }}>
          <div className="card-head-title">
            <span className="card-icon activity">
              {hcNative ? <HeartPulse size={16} /> : <Smartphone size={16} />}
            </span>
            <div>
              <h2>Health Connect (Google Fit / Google Health)</h2>
              <p className="muted" style={{ fontSize: '0.8rem' }}>
                {hcNative
                  ? hcAvailability?.status === 'available'
                    ? hcGranted
                      ? 'Přímé čtení z telefonu je aktivní (kroky, váha, spánek, tréninky).'
                      : 'Stačí jednou povolit přístup k datům z Health Connectu.'
                    : hcAvailability?.status === 'update_required'
                      ? 'Health Connect vyžaduje aktualizaci z Obchodu Play.'
                      : 'Health Connect v tomto telefonu není dostupný.'
                  : 'Přímá automatická synchronizace z Google Fit / Google Health funguje v naší Android aplikaci (.apk).'}
              </p>
            </div>
          </div>
          {hcNative && (
            <span className={`tag ${hcGranted ? 'accent' : ''}`}>
              {hcGranted ? 'Připojeno' : 'Nepřipojeno'}
            </span>
          )}
        </div>

        {hcNative ? (
          <>
            {hcLastSync && (
              <p className="muted" style={{ fontSize: '0.82rem' }}>
                Poslední synchronizace: {new Date(hcLastSync).toLocaleString('cs-CZ')}
              </p>
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={hcAutoSync}
                onChange={(e) => onToggleHcAutoSync(e.target.checked)}
              />
              Synchronizovat automaticky při otevření aplikace
            </label>
            <div className="btn-row">
              {!hcGranted ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={hcBusy || hcAvailability?.status !== 'available'}
                  onClick={onConnectHealthConnect}
                >
                  <HeartPulse size={14} />
                  {hcBusy ? 'Připojuji…' : 'Propojit a povolit přístup'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={hcBusy}
                  onClick={onSyncHealthConnect}
                >
                  <RefreshCw size={14} />
                  {hcBusy ? 'Synchronizuji…' : 'Synchronizovat posledních 14 dní'}
                </button>
              )}
              <button type="button" className="btn btn-sm" onClick={onOpenHealthConnectSettings}>
                Otevřít nastavení Health Connect
              </button>
            </div>
            <p className="muted" style={{ fontSize: '0.78rem' }}>
              Tip: v aplikaci <strong>Google Health</strong> nebo <strong>Google Fit</strong> měj zapnuté propojení s <strong>Health Connect</strong>, aby se kroky, spánek i tréninky přenášely automaticky.
            </p>
          </>
        ) : (
          <div className="btn-row">
            <a
              href="https://github.com/tondaslav/rytmus/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              <ExternalLink size={14} /> Stáhnout Android aplikaci (.apk)
            </a>
            <button type="button" className="btn btn-sm" onClick={onOpenFitnessImport}>
              <FileUp size={14} /> Nebo importovat CSV / TCX / GPX
            </button>
          </div>
        )}
      </section>

      {/* Goals */}
      <section className="card">
        <h2>Cíle a klidná zóna</h2>
        <fieldset className="radio-group">
          <legend>Hlavní směr</legend>
          <div className="radio-row">
            {(Object.keys(GOAL_MODE_LABELS) as GoalMode[]).map((mode) => (
              <label key={mode} className="radio-chip">
                <input
                  type="radio"
                  name="goalMode"
                  checked={profile.goalMode === mode}
                  onChange={() => onUpdateProfile({ goalMode: mode })}
                />
                <span>{GOAL_MODE_LABELS[mode].title}</span>
              </label>
            ))}
          </div>
          <p className="muted" style={{ fontSize: '0.8rem' }}>
            {GOAL_MODE_LABELS[profile.goalMode].desc}
          </p>
        </fieldset>

        <div className="form-grid-4">
          <div className="field">
            <label htmlFor="s-kcal">Denní energie (kcal)</label>
            <input
              id="s-kcal"
              type="number"
              min={1200}
              max={6000}
              step={50}
              value={profile.kcalTarget}
              onChange={(e) => onUpdateProfile({ kcalTarget: Number(e.target.value) || 2400 })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-band">Klidná tolerance (±%)</label>
            <input
              id="s-band"
              type="number"
              min={5}
              max={25}
              value={profile.kcalBandPct}
              onChange={(e) => onUpdateProfile({ kcalBandPct: Number(e.target.value) || 12 })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-prot">Bílkoviny (g)</label>
            <input
              id="s-prot"
              type="number"
              min={40}
              max={350}
              value={profile.proteinTargetG}
              onChange={(e) => onUpdateProfile({ proteinTargetG: Number(e.target.value) || 140 })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-carbs">Sacharidy (g)</label>
            <input
              id="s-carbs"
              type="number"
              min={40}
              max={800}
              value={profile.carbsTargetG}
              onChange={(e) => onUpdateProfile({ carbsTargetG: Number(e.target.value) || 275 })}
            />
          </div>
        </div>

        <div className="form-grid-4">
          <div className="field">
            <label htmlFor="s-fat">Tuky (g)</label>
            <input
              id="s-fat"
              type="number"
              min={20}
              max={250}
              value={profile.fatTargetG}
              onChange={(e) => onUpdateProfile({ fatTargetG: Number(e.target.value) || 80 })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-water">Voda (ml)</label>
            <input
              id="s-water"
              type="number"
              min={500}
              max={6000}
              step={100}
              value={profile.waterTargetMl}
              onChange={(e) => onUpdateProfile({ waterTargetMl: Number(e.target.value) || 2500 })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-steps">Kroky</label>
            <input
              id="s-steps"
              type="number"
              min={1000}
              max={40000}
              step={500}
              value={profile.stepsTarget}
              onChange={(e) => onUpdateProfile({ stepsTarget: Number(e.target.value) || 9000 })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-caf">Kofein do (hodina)</label>
            <input
              id="s-caf"
              type="number"
              min={10}
              max={22}
              value={profile.caffeineCutoffHour}
              onChange={(e) => onUpdateProfile({ caffeineCutoffHour: Number(e.target.value) || 15 })}
            />
          </div>
        </div>
      </section>

      {/* Habits */}
      <section className="card">
        <h2>Vlastní denní návyky</h2>
        <div className="stack" style={{ gap: '0.45rem' }}>
          {profile.habits.map((h) => (
            <div className="widget-order-row" key={h.id}>
              <label>
                <input
                  type="checkbox"
                  checked={h.active}
                  onChange={() =>
                    onUpdateProfile({
                      habits: profile.habits.map((item) =>
                        item.id === h.id ? { ...item, active: !item.active } : item
                      ),
                    })
                  }
                />
                <span>{h.label}</span>
              </label>
              <div className="btn-row" style={{ gap: '0.3rem' }}>
                <span className="tag">{HABIT_CATEGORY_LABELS[h.category]}</span>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Smazat návyk ${h.label}`}
                  onClick={() =>
                    onUpdateProfile({ habits: profile.habits.filter((item) => item.id !== h.id) })
                  }
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={addHabit} className="form-grid-3" style={{ alignItems: 'end' }}>
          <div className="field">
            <label htmlFor="nh-label">Nový návyk</label>
            <input id="nh-label" type="text" placeholder="Např. Studená sprcha, Hořčík večer…" value={newHabitLabel} onChange={(e) => setNewHabitLabel(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="nh-cat">Kategorie</label>
            <select id="nh-cat" value={newHabitCat} onChange={(e) => setNewHabitCat(e.target.value as HabitCategory)}>
              {(Object.keys(HABIT_CATEGORY_LABELS) as HabitCategory[]).map((c) => (
                <option key={c} value={c}>
                  {HABIT_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ minHeight: '48px' }}>
            Přidat návyk
          </button>
        </form>
      </section>

      {/* Sports & Templates */}
      <section className="card">
        <h2>Oblíbené sporty a šablony</h2>
        <div className="chip-row">
          {profile.favoriteSports.map((sp) => (
            <span className="quick-chip" key={sp} style={{ cursor: 'default' }}>
              {sp}
              <button
                type="button"
                aria-label={`Odebrat sport ${sp}`}
                style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: '0 0.1rem', color: 'var(--text-subtle)' }}
                onClick={() =>
                  onUpdateProfile({
                    favoriteSports: profile.favoriteSports.filter((item) => item !== sp),
                  })
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={addSport} style={{ display: 'flex', gap: '0.5rem' }}>
          <input type="text" placeholder="Přidat sport (např. Florbal, Squash, Lezení…)" value={newSport} onChange={(e) => setNewSport(e.target.value)} />
          <button type="submit" className="btn">
            Přidat
          </button>
        </form>

        {templates.length > 0 && (
          <>
            <div className="divider" />
            <h3>Tréninkové šablony</h3>
            <div className="list-clean">
              {templates.map((t) => (
                <div className="list-row" key={t.id} style={{ paddingBlock: '0.5rem' }}>
                  <div className="list-row-main">
                    <span className="list-row-title">{t.title}</span>
                    <span className="list-row-meta">
                      {t.defaultDurationMin} min
                      {t.exercises?.length
                        ? ` · ${t.exercises.length} ${t.exercises.length === 1 ? 'cvik' : t.exercises.length <= 4 ? 'cviky' : 'cviků'}`
                        : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Smazat šablonu ${t.title}`}
                    onClick={() => onDeleteTemplate(t.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Today Widgets Layout */}
      <section className="card">
        <h2>Přizpůsobení obrazovky Dnes</h2>
        <div className="stack" style={{ gap: '0.45rem' }}>
          {orderedWidgets.map((wId) => {
            const visible = profile.visibleWidgets.includes(wId);
            const idx = profile.visibleWidgets.indexOf(wId);
            return (
              <div className="widget-order-row" key={wId}>
                <label>
                  <input type="checkbox" checked={visible} onChange={() => toggleWidget(wId)} />
                  <span>{WIDGET_LABELS[wId]}</span>
                </label>
                {visible && (
                  <div className="btn-row" style={{ gap: '0.2rem' }}>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Posunout ${WIDGET_LABELS[wId]} výš`}
                      disabled={idx <= 0}
                      onClick={() => moveWidget(wId, -1)}
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Posunout ${WIDGET_LABELS[wId]} níž`}
                      disabled={idx === profile.visibleWidgets.length - 1}
                      onClick={() => moveWidget(wId, 1)}
                    >
                      <ArrowDown size={15} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Appearance (3-state control per Modern Web Guidance dark-mode-toggle) */}
      <section className="card">
        <h2>Vzhled aplikace</h2>
        <fieldset className="radio-group">
          <legend>Barevný režim</legend>
          <div className="radio-row">
            <label className="radio-chip">
              <input
                type="radio"
                name="themePref"
                checked={themePref === 'system'}
                onChange={() => onChangeTheme('system')}
              />
              <span>Systém (aktuálně {systemIsDark ? 'tmavý' : 'světlý'})</span>
            </label>
            <label className="radio-chip">
              <input
                type="radio"
                name="themePref"
                checked={themePref === 'light'}
                onChange={() => onChangeTheme('light')}
              />
              <span>Světlý</span>
            </label>
            <label className="radio-chip">
              <input
                type="radio"
                name="themePref"
                checked={themePref === 'dark'}
                onChange={() => onChangeTheme('dark')}
              />
              <span>Tmavý</span>
            </label>
          </div>
        </fieldset>
      </section>

      {/* Optional Gemini AI */}
      <section className="card">
        <div className="card-head">
          <div className="card-head-title">
            <span className="card-icon">
              <Sparkles size={16} />
            </span>
            <div>
              <h2>Chytrý AI odhad jídel a trenér</h2>
              <p className="muted" style={{ fontSize: '0.8rem' }}>
                {geminiKey.trim()
                  ? 'Aktivní: živé Gemini AI (s automatickou zálohou na českou databázi)'
                  : 'Aktivní: vestavěná offline česká databáze 175+ potravin (zdarma)'}
              </p>
            </div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="ai-key">Volitelný vlastní Gemini API klíč (bezplatný tarif z Google AI Studio)</label>
          <input
            id="ai-key"
            type="password"
            placeholder="AIza…"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            autoComplete="off"
          />
          <span className="hint">
            Klíč zůstává jen v tomto prohlížeči a neposílá se do žádné databáze. Bez klíče funguje celá aplikace okamžitě offline.
          </span>
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={persistGeminiKey}
            onChange={(e) => setPersistGeminiKey(e.target.checked)}
          />
          Zapamatovat klíč v tomto zařízení i po zavření prohlížeče
        </label>
        <div className="btn-row">
          <button type="button" className="btn btn-primary btn-sm" disabled={testingKey} onClick={() => void handleSaveGemini()}>
            {testingKey ? 'Ověřuji…' : 'Uložit a vyzkoušet'}
          </button>
          {geminiKey.trim() && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setGeminiKey('');
                saveGeminiKey('', false);
                setGeminiStatus('Klíč smazán.');
              }}
            >
              Odebrat klíč
            </button>
          )}
        </div>
        {geminiStatus && <div className="notice">{geminiStatus}</div>}
      </section>

      {/* Free Sync & Backup */}
      <section className="card">
        <h2>Synchronizace (mobil ↔ PC zdarma) a záloha</h2>
        <p className="muted" style={{ fontSize: '0.86rem' }}>
          Data jsou uložena lokálně v prohlížeči. Pro synchronizaci mezi mobilem a počítačem zdarma použij buď souborovou zálohu, nebo svůj soukromý GitHub Gist.
        </p>

        <div className="btn-row">
          <button type="button" className="btn" onClick={onExportJson}>
            <Download size={16} /> Stáhnout zálohu (.json)
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Obnovit ze souboru
          </button>
          <button type="button" className="btn" onClick={onOpenFitnessImport}>
            <FileUp size={16} /> Import z Google Fit / hodinek
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void handleImportFile(e)} />
        </div>
        <p className="muted" style={{ fontSize: '0.78rem' }}>
          Google postupně vypíná staré webové Google Fit API ve prospěch Android Health Connectu, proto je nejstabilnější bezplatnou cestou import přes Google Takeout CSV nebo .tcx / .gpx z hodinek.
        </p>

        <div className="divider" />

        {gistConfig ? (
          <div className="stack" style={{ gap: '0.6rem' }}>
            <div className="notice accent">
              Soukromý GitHub Gist je připojen.
              {gistConfig.lastSyncedAt
                ? ` Poslední synchronizace: ${new Date(gistConfig.lastSyncedAt).toLocaleString('cs-CZ')}.`
                : ''}
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-primary btn-sm" disabled={syncBusy} onClick={() => void onSyncGistNow()}>
                <RefreshCw size={14} />
                {syncBusy ? 'Synchronizuji…' : 'Synchronizovat teď'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onDisconnectGist}>
                Odpojit
              </button>
            </div>
          </div>
        ) : (
          <form className="stack" style={{ gap: '0.65rem' }} onSubmit={(e) => void handleConnectGistForm(e)}>
            <div className="field">
              <label htmlFor="gist-token">GitHub Personal Access Token (pouze oprávnění „gist“)</label>
              <input
                id="gist-token"
                type="password"
                placeholder="ghp_… nebo github_pat_…"
                value={gistTokenInput}
                onChange={(e) => setGistTokenInput(e.target.value)}
                autoComplete="off"
              />
              <span className="hint">
                Na GitHubu si zdarma vytvoříš token s jediným oprávněním Gist (čtení/zápis). Aplikace pak automaticky udržuje jeden tvůj soukromý Gist mezi mobilem a PC.
              </span>
            </div>
            <div>
              <button type="submit" className="btn btn-sm" disabled={syncBusy || !gistTokenInput.trim()}>
                {syncBusy ? 'Připojuji…' : 'Připojit a synchronizovat'}
              </button>
            </div>
          </form>
        )}

        <div className="divider" />

        <div className="btn-row" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn btn-sm" onClick={onLoadDemo}>
            Načíst 14 dní ukázkových dat
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmResetOpen(true)}>
            <Trash2 size={14} /> Smazat všechna data
          </button>
        </div>
      </section>

      <ModalDialog open={confirmResetOpen} onClose={() => setConfirmResetOpen(false)} title="Smazat všechna data?">
        <p className="muted">
          Tímto smažeš všechna zapsaná jídla, tréninky, návyky i vážení v tomto prohlížeči. Pokud je chceš zachovat, stáhni si nejdříve zálohu (.json).
        </p>
        <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn"
            autoFocus
            onClick={() => setConfirmResetOpen(false)}
          >
            Zrušit
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              setConfirmResetOpen(false);
              onResetAll();
            }}
          >
            Ano, smazat vše
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
