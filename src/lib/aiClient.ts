import {
  type CoachContext,
  type ParsedMealResult,
  generateLocalDailyCoach,
  parseCzechMealText,
} from './czechNutrition';
import type { AiInsight, MealSlot } from './types';

const SESSION_KEY_STORAGE = 'rytmus_gemini_key_session';
const LOCAL_KEY_STORAGE = 'rytmus_gemini_key_local';

export function getSavedGeminiKey(): { key: string; persist: boolean } {
  try {
    const local = localStorage.getItem(LOCAL_KEY_STORAGE);
    if (local) return { key: local, persist: true };
  } catch {
    // ignore storage errors
  }
  try {
    const sess = sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (sess) return { key: sess, persist: false };
  } catch {
    // ignore storage errors
  }
  return { key: '', persist: false };
}

export function saveGeminiKey(key: string, persist: boolean): void {
  const trimmed = key.trim();
  try {
    sessionStorage.removeItem(SESSION_KEY_STORAGE);
    localStorage.removeItem(LOCAL_KEY_STORAGE);
    if (!trimmed) return;
    if (persist) {
      localStorage.setItem(LOCAL_KEY_STORAGE, trimmed);
    } else {
      sessionStorage.setItem(SESSION_KEY_STORAGE, trimmed);
    }
  } catch {
    // ignore storage errors
  }
}

const MEAL_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Stručný český název jídla' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          portion: { type: 'string' },
          grams: { type: 'number' },
          kcal: { type: 'number' },
          proteinG: { type: 'number' },
          carbsG: { type: 'number' },
          fatG: { type: 'number' },
          fiberG: { type: 'number' },
        },
        required: ['name', 'portion', 'grams', 'kcal', 'proteinG', 'carbsG', 'fatG'],
      },
    },
    note: { type: 'string' },
  },
  required: ['title', 'items'],
};

const COACH_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    highlights: { type: 'array', items: { type: 'string' } },
    suggestions: { type: 'array', items: { type: 'string' } },
    balanceScore: { type: 'number' },
  },
  required: ['summary', 'highlights', 'suggestions', 'balanceScore'],
};

function clampNum(v: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export async function analyzeMealText(text: string, slot: MealSlot): Promise<ParsedMealResult> {
  const { key } = getSavedGeminiKey();
  if (!key) {
    return parseCzechMealText(text);
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: key });
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'Jsi přesný český nutriční asistent. Odhadni reálné porce, gramáže a makroživiny pro zadané jídlo. Pokud uživatel neuvede množství, použij běžnou českou porci. Rozuměj běžným českým opisům množství (např. „fakt málo“, „trošku“, „pár kousků“, „jen na chuť“, „velká porce“, „neznám gramáž“, „nevím kolik g vůbec“). Komentáře o nejistotě nebo gramáži NIKDY nepřidávej jako samostatnou položku jídla — použij je jen jako kontext pro velikost porce. Odpověz výhradně platným JSON podle zadaného schématu.',
      input: `Jídlo (${slot}): ${text}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MEAL_RESPONSE_SCHEMA,
      },
    });

    const rawJson = interaction.output_text;
    if (!rawJson) throw new Error('Prázdná odpověď AI');
    const parsed = JSON.parse(rawJson) as {
      title?: string;
      note?: string;
      items?: Array<Record<string, unknown>>;
    };

    const items = (parsed.items ?? []).slice(0, 12).map((it) => ({
      name: String(it.name ?? 'Položka').slice(0, 80),
      portion: String(it.portion ?? '1 porce').slice(0, 50),
      grams: Math.round(clampNum(it.grams, 1, 3000, 100)),
      kcal: Math.round(clampNum(it.kcal, 0, 4000, 0)),
      proteinG: Math.round(clampNum(it.proteinG, 0, 300, 0) * 10) / 10,
      carbsG: Math.round(clampNum(it.carbsG, 0, 500, 0) * 10) / 10,
      fatG: Math.round(clampNum(it.fatG, 0, 300, 0) * 10) / 10,
      fiberG: Math.round(clampNum(it.fiberG, 0, 100, 0) * 10) / 10,
      matched: true,
    }));

    if (items.length === 0) throw new Error('AI nevrátila žádné položky');

    const totals = items.reduce(
      (acc, i) => ({
        kcal: acc.kcal + i.kcal,
        p: acc.p + i.proteinG,
        c: acc.c + i.carbsG,
        f: acc.f + i.fatG,
        fi: acc.fi + i.fiberG,
      }),
      { kcal: 0, p: 0, c: 0, f: 0, fi: 0 }
    );

    return {
      title: String(parsed.title ?? text).slice(0, 100),
      kcal: Math.round(totals.kcal),
      proteinG: Math.round(totals.p),
      carbsG: Math.round(totals.c),
      fatG: Math.round(totals.f),
      fiberG: Math.round(totals.fi),
      items,
      unmatchedCount: 0,
      engine: 'gemini',
      note: parsed.note ? String(parsed.note).slice(0, 200) : undefined,
    };
  } catch (err) {
    const fallback = parseCzechMealText(text);
    return {
      ...fallback,
      note: `Nepodařilo se spojit s AI (${err instanceof Error ? err.message : 'chyba'}), použit vestavěný český odhad.`,
    };
  }
}

export interface PhotoMealResponse {
  ok: boolean;
  needsKey?: boolean;
  result?: ParsedMealResult;
  error?: string;
}

export async function analyzeMealPhoto(
  base64Data: string,
  mimeType: string,
  slot: MealSlot,
  userHint?: string
): Promise<PhotoMealResponse> {
  const { key } = getSavedGeminiKey();
  if (!key) {
    return { ok: false, needsKey: true };
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: key });
    const promptText = userHint?.trim()
      ? `Část dne: ${slot}. Poznámka uživatele: ${userHint.trim()}. Rozpoznej jídlo na fotce a odhadni gramáže, kcal a makra.`
      : `Část dne: ${slot}. Rozpoznej jídlo na fotce a odhadni gramáže, kcal a makra.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'Jsi přesný český nutriční asistent. Podívej se na fotku jídla a rozlož ji na jednotlivé viditelné složky s realistickými gramážemi, kaloriemi a makroživinami pro běžnou českou porci. Pokud uživatel přidal poznámku, zohledni ji. Odpověz výhradně platným JSON podle zadaného schématu.',
      input: [
        { type: 'text', text: promptText },
        { type: 'image', data: base64Data, mime_type: mimeType },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MEAL_RESPONSE_SCHEMA,
      },
    });

    const rawJson = interaction.output_text;
    if (!rawJson) {
      throw new Error('Prázdná odpověď AI');
    }
    const parsed = JSON.parse(rawJson) as {
      title?: string;
      note?: string;
      items?: Array<Record<string, unknown>>;
    };

    const items = (parsed.items ?? []).slice(0, 12).map((it) => ({
      name: String(it.name ?? 'Položka').slice(0, 80),
      portion: String(it.portion ?? '1 porce').slice(0, 50),
      grams: Math.round(clampNum(it.grams, 1, 3000, 100)),
      kcal: Math.round(clampNum(it.kcal, 0, 4000, 0)),
      proteinG: Math.round(clampNum(it.proteinG, 0, 300, 0) * 10) / 10,
      carbsG: Math.round(clampNum(it.carbsG, 0, 500, 0) * 10) / 10,
      fatG: Math.round(clampNum(it.fatG, 0, 300, 0) * 10) / 10,
      fiberG: Math.round(clampNum(it.fiberG, 0, 100, 0) * 10) / 10,
      matched: true,
    }));

    if (items.length === 0) {
      throw new Error('Na fotce se nepodařilo rozpoznat žádné jídlo.');
    }

    const totals = items.reduce(
      (acc, i) => ({
        kcal: acc.kcal + i.kcal,
        p: acc.p + i.proteinG,
        c: acc.c + i.carbsG,
        f: acc.f + i.fatG,
        fi: acc.fi + i.fiberG,
      }),
      { kcal: 0, p: 0, c: 0, f: 0, fi: 0 }
    );

    return {
      ok: true,
      result: {
        title: String(parsed.title ?? 'Jídlo z fotky').slice(0, 100),
        kcal: Math.round(totals.kcal),
        proteinG: Math.round(totals.p),
        carbsG: Math.round(totals.c),
        fatG: Math.round(totals.f),
        fiberG: Math.round(totals.fi),
        items,
        unmatchedCount: 0,
        engine: 'gemini',
        note: parsed.note ? String(parsed.note).slice(0, 220) : undefined,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: `Fotku se nepodařilo analyzovat (${err instanceof Error ? err.message : 'chyba'}). Zkontroluj API klíč nebo zkus dopsat jídlo ručně.`,
    };
  }
}

export async function generateDailyCoachInsight(ctx: CoachContext): Promise<AiInsight> {
  const { key } = getSavedGeminiKey();
  if (!key) {
    return generateLocalDailyCoach(ctx);
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: key });
    const kcal = ctx.todayMeals.reduce((s, m) => s + m.kcal, 0);
    const protein = ctx.todayMeals.reduce((s, m) => s + m.proteinG, 0);
    const carbs = ctx.todayMeals.reduce((s, m) => s + m.carbsG, 0);
    const fat = ctx.todayMeals.reduce((s, m) => s + m.fatG, 0);

    const payload = {
      datum: ctx.date,
      cilovy_rezim: ctx.profile.goalMode,
      cile: {
        kcal: ctx.profile.kcalTarget,
        pasmo_pct: ctx.profile.kcalBandPct,
        bilkoviny_g: ctx.profile.proteinTargetG,
        voda_ml: ctx.profile.waterTargetMl,
        kroky: ctx.profile.stepsTarget,
        spanek_h: ctx.profile.sleepTargetHours,
        kofein_limit_hodina: ctx.profile.caffeineCutoffHour,
      },
      dnes_strava: { kcal, protein, carbs, fat, pocet_jidel: ctx.todayMeals.length },
      dnes_pohyb: ctx.todayWorkouts.map((w) => ({
        typ: w.type,
        nazev: w.sportName || w.title,
        min: w.durationMin,
        intenzita: w.intensity,
      })),
      dnes_log: {
        voda_ml: ctx.todayLog.waterMl,
        kava: ctx.todayLog.caffeineCups,
        posledni_kava: ctx.todayLog.lastCaffeineTime,
        kroky: ctx.todayLog.steps,
        spanek_h: ctx.todayLog.sleepHours,
        kvalita_spanku: ctx.todayLog.sleepQuality,
        energie: ctx.todayLog.energy,
        nalada: ctx.todayLog.mood,
        splneno_navyku: `${ctx.todayLog.completedHabitIds.length}/${ctx.profile.habits.filter((h) => h.active).length}`,
      },
      tydenni_zmena_vahy_kg: ctx.weightDelta7d,
      prumer_spanku_7d: ctx.avgSleep7d,
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'Jsi přátelský a praktický český trenér životosprávy. Uživatel nechce stres, rigidní diety ani výčitky — chce udržovat kondici, chodí do posilovny, běhá a občas hraje hokej nebo volejbal. Napiš krátké, konkrétní, lidské shrnutí dne, 2–4 pozitiva/postřehy (highlights) a max 3 konkrétní malé tipy (suggestions). Vše česky a bez zbytečných klišé.',
      input: JSON.stringify(payload),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: COACH_RESPONSE_SCHEMA,
      },
    });

    const rawJson = interaction.output_text;
    if (!rawJson) throw new Error('Prázdná odpověď');
    const parsed = JSON.parse(rawJson) as {
      summary?: string;
      highlights?: string[];
      suggestions?: string[];
      balanceScore?: number;
    };

    return {
      date: ctx.date,
      summary: String(parsed.summary ?? '').slice(0, 320),
      highlights: (parsed.highlights ?? []).slice(0, 4).map((s) => String(s).slice(0, 220)),
      suggestions: (parsed.suggestions ?? []).slice(0, 3).map((s) => String(s).slice(0, 220)),
      balanceScore: Math.round(clampNum(parsed.balanceScore, 20, 100, 72)),
      engine: 'gemini',
      createdAt: new Date().toISOString(),
    };
  } catch {
    return generateLocalDailyCoach(ctx);
  }
}

export async function testGeminiKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  const trimmed = apiKey.trim();
  if (!trimmed) return { ok: false, message: 'Nejprve zadej API klíč.' };
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: trimmed });
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      input: 'Odpověz jedním slovem: OK',
    });
    if (interaction.output_text) {
      return { ok: true, message: 'Spojení s Gemini AI funguje.' };
    }
    return { ok: false, message: 'API vrátilo prázdnou odpověď.' };
  } catch (err) {
    return {
      ok: false,
      message: `Klíč neprošel: ${err instanceof Error ? err.message : 'neznámá chyba'}`,
    };
  }
}
