import { estimateWorkoutKcal, stripDiacritics } from './czechNutrition';
import { createEmptyDailyLog, makeId } from './storage';
import type { AppState, BodyMetric, DailyLog, WorkoutEntry, WorkoutType } from './types';

export interface ImportedDayPatch {
  date: string;
  steps?: number;
  sleepHours?: number;
  weightKg?: number;
}

export interface FitnessImportResult {
  dayPatches: ImportedDayPatch[];
  workouts: Array<Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>>;
  filesProcessed: number;
  warnings: string[];
}

export interface FitnessImportSummary {
  stepsUpdated: number;
  weightsUpdated: number;
  sleepUpdated: number;
  workoutsAdded: number;
  workoutsSkipped: number;
}

function normalizeDateString(raw: string): string | null {
  const s = raw.trim().replace(/^"|"$/g, '');
  if (!s) return null;

  // ISO date or ISO datetime
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // Czech DD.MM.YYYY
  const csMatch = s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  if (csMatch) {
    return `${csMatch[3]}-${csMatch[2].padStart(2, '0')}-${csMatch[1].padStart(2, '0')}`;
  }

  // US M/D/YYYY
  const slashMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[1].padStart(2, '0')}-${slashMatch[2].padStart(2, '0')}`;
  }

  return null;
}

function parseLocalizedNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^"|"$/g, '').replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells;
}

function mapSportToRytmus(rawSport: string): { type: WorkoutType; title: string; sportName?: string } {
  const norm = stripDiacritics(rawSport.trim());
  if (norm.includes('running') || norm.includes('beh') || norm === 'run') {
    return { type: 'cardio', title: 'Běh' };
  }
  if (norm.includes('biking') || norm.includes('cycling') || norm.includes('bike') || norm.includes('kolo') || norm.includes('cyklo')) {
    return { type: 'cardio', title: 'Kolo' };
  }
  if (norm.includes('walking') || norm.includes('hiking') || norm.includes('chuze') || norm.includes('turistik')) {
    return { type: 'cardio', title: 'Chůze svižná' };
  }
  if (norm.includes('rowing') || norm.includes('veslo')) {
    return { type: 'cardio', title: 'Veslovací trenažér' };
  }
  if (norm.includes('hockey') || norm.includes('hokej')) {
    return { type: 'sport', title: 'Hokej', sportName: 'Hokej' };
  }
  if (norm.includes('volleyball') || norm.includes('volejbal')) {
    return { type: 'sport', title: 'Volejbal', sportName: 'Volejbal' };
  }
  if (norm.includes('soccer') || norm.includes('football') || norm.includes('fotbal')) {
    return { type: 'sport', title: 'Fotbal', sportName: 'Fotbal' };
  }
  if (norm.includes('tennis') || norm.includes('tenis')) {
    return { type: 'sport', title: 'Tenis', sportName: 'Tenis' };
  }
  if (norm.includes('swimming') || norm.includes('plav')) {
    return { type: 'sport', title: 'Plavání', sportName: 'Plavání' };
  }
  if (norm.includes('strength') || norm.includes('weight') || norm.includes('posilov') || norm.includes('gym')) {
    return { type: 'strength', title: 'Posilovna' };
  }
  if (norm.includes('yoga') || norm.includes('jog') || norm.includes('stretch') || norm.includes('mobilit') || norm.includes('protah')) {
    return { type: 'mobility', title: 'Mobilita & protažení' };
  }
  const clean = rawSport.trim() || 'Sport';
  return { type: 'sport', title: clean, sportName: clean };
}

export function parseGoogleFitCsv(csvText: string): { dayPatches: ImportedDayPatch[]; warnings: string[] } {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { dayPatches: [], warnings: ['CSV soubor neobsahuje dostatek řádků.'] };
  }

  const headerLine = lines[0];
  const commaCount = (headerLine.match(/,/g) ?? []).length;
  const semiCount = (headerLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const headers = splitCsvLine(headerLine, delimiter).map((h) => stripDiacritics(h.trim()));
  const dateIdx = headers.findIndex((h) => h === 'date' || h === 'datum' || h.includes('date') || h.includes('datum'));
  const stepsIdx = headers.findIndex(
    (h) => h.includes('step count') || h.includes('steps') || h.includes('pocet kroku') || h === 'kroky'
  );
  const weightIdx = headers.findIndex(
    (h) =>
      h.includes('average weight') ||
      h.includes('prumerna hmotnost') ||
      h.includes('max weight') ||
      h.includes('weight') ||
      h.includes('hmotnost') ||
      h.includes('vaha')
  );
  const sleepIdx = headers.findIndex(
    (h) => h.includes('sleep duration') || h.includes('doba spanku') || h.includes('sleep') || h.includes('spanek')
  );

  if (dateIdx < 0) {
    return { dayPatches: [], warnings: ['V CSV nebyl nalezen sloupec s datem (Date / Datum).'] };
  }

  const warnings: string[] = [];
  if (stepsIdx < 0 && weightIdx < 0 && sleepIdx < 0) {
    warnings.push('V CSV nebyly rozpoznány sloupce pro kroky, váhu ani spánek.');
    return { dayPatches: [], warnings };
  }

  const byDate = new Map<string, ImportedDayPatch>();
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i], delimiter);
    const date = normalizeDateString(cols[dateIdx] ?? '');
    if (!date) continue;

    const patch: ImportedDayPatch = byDate.get(date) ?? { date };

    if (stepsIdx >= 0) {
      const steps = parseLocalizedNumber(cols[stepsIdx]);
      if (steps !== null && steps > 0) {
        patch.steps = Math.max(patch.steps ?? 0, Math.round(steps));
      }
    }

    if (weightIdx >= 0) {
      const w = parseLocalizedNumber(cols[weightIdx]);
      if (w !== null && w >= 30 && w <= 250) {
        patch.weightKg = Math.round(w * 10) / 10;
      }
    }

    if (sleepIdx >= 0) {
      const rawSleep = parseLocalizedNumber(cols[sleepIdx]);
      if (rawSleep !== null && rawSleep > 0) {
        // Google Fit Takeout exports sleep duration in milliseconds
        let hours = rawSleep;
        if (rawSleep > 100000) hours = rawSleep / 3_600_000;
        else if (rawSleep > 24) hours = rawSleep / 60;
        if (hours >= 0.5 && hours <= 16) {
          patch.sleepHours = Math.round(hours * 10) / 10;
        }
      }
    }

    if (patch.steps !== undefined || patch.weightKg !== undefined || patch.sleepHours !== undefined) {
      byDate.set(date, patch);
    }
  }

  return { dayPatches: Array.from(byDate.values()), warnings };
}

function extractTagText(block: string, tagName: string): string | null {
  const re = new RegExp(`<(?:[\\w-]+:)?${tagName}[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${tagName}>`, 'i');
  const m = block.match(re);
  return m ? m[1].trim() : null;
}

function extractAllTagTexts(block: string, tagName: string): string[] {
  const re = new RegExp(`<(?:[\\w-]+:)?${tagName}[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${tagName}>`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) {
    out.push(m[1].trim());
  }
  return out;
}

export function parseTcxActivity(
  xmlText: string,
  fileName?: string
): Array<Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>> {
  const workouts: Array<Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>> = [];
  const activityRe = /<(?:[\w-]+:)?Activity\b([^>]*)>([\s\S]*?)<\/(?:[\w-]+:)?Activity>/gi;
  let match: RegExpExecArray | null;

  while ((match = activityRe.exec(xmlText)) !== null) {
    const attrs = match[1] ?? '';
    const body = match[2] ?? '';
    const sportAttr = attrs.match(/\bSport\s*=\s*"([^"]+)"/i)?.[1] ?? '';
    const idText = extractTagText(body, 'Id') ?? '';
    const firstLapStart = body.match(/<(?:[\w-]+:)?Lap\b[^>]*\bStartTime\s*=\s*"([^"]+)"/i)?.[1] ?? '';
    const date = normalizeDateString(idText) ?? normalizeDateString(firstLapStart);
    if (!date) continue;

    const totalSec = extractAllTagTexts(body, 'TotalTimeSeconds')
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n) && n > 0)
      .reduce((a, b) => a + b, 0);

    const totalMeters = extractAllTagTexts(body, 'DistanceMeters')
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n) && n > 0)
      .reduce((a, b) => a + b, 0);

    const totalCalories = extractAllTagTexts(body, 'Calories')
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n) && n > 0)
      .reduce((a, b) => a + b, 0);

    const notes = extractTagText(body, 'Notes') ?? undefined;
    const mapped = mapSportToRytmus(sportAttr || notes || fileName || '');
    const durationMin = Math.max(5, Math.round(totalSec / 60) || 30);
    const distanceKm = totalMeters >= 100 ? Math.round((totalMeters / 1000) * 100) / 100 : undefined;
    const intensity: 1 | 2 | 3 | 4 | 5 = durationMin >= 75 ? 4 : 3;

    workouts.push({
      date,
      type: mapped.type,
      title: mapped.title,
      sportName: mapped.sportName,
      durationMin,
      distanceKm,
      intensity,
      estimatedKcal:
        totalCalories > 0
          ? Math.round(totalCalories)
          : estimateWorkoutKcal(mapped.type, durationMin, intensity, mapped.sportName),
      notes: notes ? notes.slice(0, 200) : undefined,
    });
  }

  return workouts;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function parseGpxActivity(
  xmlText: string,
  fileName?: string
): Array<Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>> {
  const name = extractTagText(xmlText, 'name') ?? fileName?.replace(/\.gpx$/i, '') ?? '';
  const typeText = extractTagText(xmlText, 'type') ?? '';
  const trkptRe = /<(?:[\w-]+:)?trkpt\b([^>]*)(?:\/>|>([\s\S]*?)<\/(?:[\w-]+:)?trkpt>)/gi;

  const points: Array<{ lat: number; lon: number; timeMs: number | null }> = [];
  let m: RegExpExecArray | null;
  while ((m = trkptRe.exec(xmlText)) !== null) {
    const attrs = m[1] ?? '';
    const inner = m[2] ?? '';
    const lat = Number(attrs.match(/\blat\s*=\s*"([^"]+)"/i)?.[1]);
    const lon = Number(attrs.match(/\blon\s*=\s*"([^"]+)"/i)?.[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const tStr = extractTagText(inner, 'time');
    const tMs = tStr ? Date.parse(tStr) : NaN;
    points.push({ lat, lon, timeMs: Number.isFinite(tMs) ? tMs : null });
  }

  const firstTimeStr =
    extractTagText(xmlText, 'time') ??
    points.find((p) => p.timeMs !== null)?.timeMs?.toString() ??
    '';

  let date = normalizeDateString(firstTimeStr);
  if (!date) {
    const firstValid = points.find((p) => p.timeMs !== null);
    if (firstValid && firstValid.timeMs !== null) {
      date = new Date(firstValid.timeMs).toISOString().slice(0, 10);
    }
  }
  if (!date) return [];

  let distanceKm = 0;
  for (let i = 1; i < points.length; i += 1) {
    const seg = haversineKm(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon);
    if (seg < 5) distanceKm += seg; // ignore GPS glitches
  }

  const timedPoints = points.filter((p) => p.timeMs !== null) as Array<{ timeMs: number }>;
  let durationMin = 30;
  if (timedPoints.length >= 2) {
    const diffMs = timedPoints[timedPoints.length - 1].timeMs - timedPoints[0].timeMs;
    if (diffMs > 0) durationMin = Math.max(5, Math.round(diffMs / 60_000));
  }

  const mapped = mapSportToRytmus(typeText || name);
  const roundedDist = distanceKm >= 0.05 ? Math.round(distanceKm * 100) / 100 : undefined;
  const intensity: 1 | 2 | 3 | 4 | 5 = durationMin >= 75 ? 4 : 3;

  return [
    {
      date,
      type: mapped.type,
      title: name.trim() ? name.trim().slice(0, 60) : mapped.title,
      sportName: mapped.sportName,
      durationMin,
      distanceKm: roundedDist,
      intensity,
      estimatedKcal: estimateWorkoutKcal(mapped.type, durationMin, intensity, mapped.sportName),
    },
  ];
}

export function parseFitnessFiles(
  files: Array<{ name: string; content: string }>
): FitnessImportResult {
  const patchMap = new Map<string, ImportedDayPatch>();
  const workouts: Array<Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>> = [];
  const warnings: string[] = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.csv') || (!lower.endsWith('.tcx') && !lower.endsWith('.gpx') && !file.content.trim().startsWith('<'))) {
      const res = parseGoogleFitCsv(file.content);
      warnings.push(...res.warnings.map((w) => `${file.name}: ${w}`));
      for (const p of res.dayPatches) {
        const existing = patchMap.get(p.date) ?? { date: p.date };
        patchMap.set(p.date, {
          date: p.date,
          steps: p.steps !== undefined ? Math.max(existing.steps ?? 0, p.steps) : existing.steps,
          sleepHours: p.sleepHours ?? existing.sleepHours,
          weightKg: p.weightKg ?? existing.weightKg,
        });
      }
    } else if (lower.endsWith('.tcx') || /<(?:\w+:)?TrainingCenterDatabase/i.test(file.content)) {
      const parsed = parseTcxActivity(file.content, file.name);
      if (parsed.length === 0) warnings.push(`${file.name}: V TCX souboru nebyla nalezena žádná aktivita.`);
      workouts.push(...parsed);
    } else if (lower.endsWith('.gpx') || /<(?:\w+:)?gpx\b/i.test(file.content)) {
      const parsed = parseGpxActivity(file.content, file.name);
      if (parsed.length === 0) warnings.push(`${file.name}: V GPX souboru nebyla nalezena žádná trasa s datem.`);
      workouts.push(...parsed);
    } else {
      warnings.push(`${file.name}: Nepodporovaný formát souboru.`);
    }
  }

  return {
    dayPatches: Array.from(patchMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    workouts,
    filesProcessed: files.length,
    warnings,
  };
}

export function applyFitnessImport(
  state: AppState,
  imported: FitnessImportResult
): { nextState: AppState; summary: FitnessImportSummary } {
  const now = new Date().toISOString();
  const dailyMap = new Map<string, DailyLog>(state.dailyLogs.map((l) => [l.date, l]));
  const metricMap = new Map<string, BodyMetric>(state.bodyMetrics.map((m) => [m.date, m]));

  let stepsUpdated = 0;
  let weightsUpdated = 0;
  let sleepUpdated = 0;

  for (const patch of imported.dayPatches) {
    if (patch.steps !== undefined || patch.sleepHours !== undefined) {
      const cur = dailyMap.get(patch.date) ?? createEmptyDailyLog(patch.date);
      const nextSteps = patch.steps !== undefined ? Math.max(cur.steps, patch.steps) : cur.steps;
      const nextSleep = patch.sleepHours !== undefined ? patch.sleepHours : cur.sleepHours;
      if (patch.steps !== undefined && nextSteps !== cur.steps) stepsUpdated += 1;
      if (patch.sleepHours !== undefined) sleepUpdated += 1;
      dailyMap.set(patch.date, {
        ...cur,
        steps: nextSteps,
        sleepHours: nextSleep,
        updatedAt: now,
      });
    }

    if (patch.weightKg !== undefined) {
      const existingMetric = metricMap.get(patch.date);
      metricMap.set(patch.date, {
        ...existingMetric,
        date: patch.date,
        weightKg: patch.weightKg,
        updatedAt: now,
      });
      weightsUpdated += 1;
    }
  }

  const dedupeKey = (w: { date: string; type: WorkoutType; title: string; durationMin: number }) =>
    `${w.date}|${w.type}|${stripDiacritics(w.title.trim())}|${w.durationMin}`;

  const existingKeys = new Set(state.workouts.map(dedupeKey));
  const nextWorkouts = [...state.workouts];
  let workoutsAdded = 0;
  let workoutsSkipped = 0;

  for (const w of imported.workouts) {
    const key = dedupeKey(w);
    if (existingKeys.has(key)) {
      workoutsSkipped += 1;
      continue;
    }
    existingKeys.add(key);
    nextWorkouts.push({
      ...w,
      id: makeId('wrk'),
      createdAt: now,
      updatedAt: now,
    });
    workoutsAdded += 1;
  }

  return {
    nextState: {
      ...state,
      dailyLogs: Array.from(dailyMap.values()),
      bodyMetrics: Array.from(metricMap.values()),
      workouts: nextWorkouts,
    },
    summary: {
      stepsUpdated,
      weightsUpdated,
      sleepUpdated,
      workoutsAdded,
      workoutsSkipped,
    },
  };
}
