import {
  computeExerciseProgress,
  computeWeightSeries,
  generateLocalDailyCoach,
  parseCzechMealText,
  scaleParsedMeal,
} from '../src/lib/czechNutrition';
import {
  applyFitnessImport,
  parseFitnessFiles,
  parseGoogleFitCsv,
  parseGpxActivity,
  parseTcxActivity,
} from '../src/lib/fitnessImport';
import { createDefaultProfile, createEmptyDailyLog, createInitialState } from '../src/lib/storage';

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

// 1. Classic Czech breakfast
const breakfast = parseCzechMealText('2 vejce, rohlík, šunka');
console.log('Breakfast:', breakfast.title, breakfast.kcal, 'kcal, P:', breakfast.proteinG);
assert(breakfast.items.length === 3, `Expected 3 items, got ${breakfast.items.length}`);
assert(breakfast.unmatchedCount === 0, `Expected 0 unmatched, got ${breakfast.unmatchedCount}`);
assert(breakfast.kcal >= 300 && breakfast.kcal <= 500, `Unexpected breakfast kcal: ${breakfast.kcal}`);

// 2. Classic gym lunch with explicit grams
const lunch = parseCzechMealText('150g kuřecí prsa, 200g rýže, okurka');
console.log('Lunch:', lunch.title, lunch.kcal, 'kcal, P:', lunch.proteinG);
assert(lunch.items.length === 3, `Expected 3 items, got ${lunch.items.length}`);
assert(lunch.unmatchedCount === 0, `Expected 0 unmatched in lunch`);
assert(lunch.proteinG >= 38 && lunch.proteinG <= 50, `Unexpected lunch protein: ${lunch.proteinG}`);

// 3. Conjunction-separated bowl
const bowl = parseCzechMealText('miska ovesné kaše s banánem a lžící medu');
console.log('Bowl:', bowl.title, bowl.kcal, 'kcal, items:', bowl.items.map((i) => i.name));
assert(bowl.items.length === 3, `Expected 3 items in bowl, got ${bowl.items.length}`);
assert(bowl.unmatchedCount === 0, `Expected 0 unmatched in bowl`);

// 4. Rolling 7-day weight average
const dates = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'];
const weights = dates.map((date, i) => ({ date, weightKg: 80 + i * 0.1, updatedAt: '' }));
const series = computeWeightSeries(dates, weights);
assert(series[6].rollingAvg7d === 80.3, `Expected 7d rolling avg 80.3, got ${series[6].rollingAvg7d}`);

// 5. Strength 1RM progression
const prog = computeExerciseProgress(
  [
    {
      id: 'w1',
      date: '2026-12-20',
      type: 'strength',
      title: 'Gym',
      durationMin: 60,
      intensity: 4,
      exercises: [{ name: 'Bench press', sets: [{ reps: 8, weightKg: 60, done: true }] }],
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'w2',
      date: '2026-12-27',
      type: 'strength',
      title: 'Gym',
      durationMin: 60,
      intensity: 4,
      exercises: [{ name: 'Bench press', sets: [{ reps: 8, weightKg: 70, done: true }] }],
      createdAt: '',
      updatedAt: '',
    },
  ],
  'Bench press'
);
assert(prog.length === 2 && prog[1].maxWeightKg === 70 && prog[1].estimated1RmKg > prog[0].estimated1RmKg, 'Strength progression check failed');

// 6. Deterministic Czech coach reacting to hockey + late caffeine
const profile = createDefaultProfile();
const log = { ...createEmptyDailyLog('2026-12-27'), waterMl: 1500, caffeineCups: 2, lastCaffeineTime: '17:30' };
const coach = generateLocalDailyCoach({
  date: '2026-12-27',
  profile,
  todayLog: log,
  todayMeals: [
    {
      id: 'm1',
      date: '2026-12-27',
      slot: 'obed',
      title: 'Oběd',
      kcal: 700,
      proteinG: 45,
      carbsG: 70,
      fatG: 20,
      source: 'czech-db',
      createdAt: '',
      updatedAt: '',
    },
  ],
  todayWorkouts: [
    {
      id: 'w1',
      date: '2026-12-27',
      type: 'sport',
      title: 'Hokej',
      sportName: 'Hokej',
      durationMin: 75,
      intensity: 5,
      estimatedKcal: 900,
      createdAt: '',
      updatedAt: '',
    },
  ],
  weightDelta7d: -0.2,
  avgSleep7d: 7.4,
});
console.log('Coach score:', coach.balanceScore, 'highlights:', coach.highlights, 'suggestions:', coach.suggestions);
assert(coach.highlights.some((h) => h.includes('Hokej')), 'Coach should mention Hokej');
assert(coach.suggestions.some((s) => s.includes('17:30')), 'Coach should mention late caffeine cutoff');

// 7. Google Fit Takeout CSV (Czech + English)
const csCsv = `\uFEFFDatum;Počet kroků;Průměrná hmotnost (kg);Doba spánku (ms)\n27.12.2026;10450;80,7;27000000\n26.12.2026;8200;81,1;25200000`;
const parsedCs = parseGoogleFitCsv(csCsv);
assert(parsedCs.dayPatches.length === 2, `Expected 2 CS CSV rows, got ${parsedCs.dayPatches.length}`);
assert(parsedCs.dayPatches[0].steps === 10450 && parsedCs.dayPatches[0].weightKg === 80.7 && parsedCs.dayPatches[0].sleepHours === 7.5, 'CS CSV row 0 mismatch');

const enCsv = `Date,Step count,Average weight (kg)\n2026-12-25,9100,81.0\n`;
const parsedEn = parseGoogleFitCsv(enCsv);
assert(parsedEn.dayPatches.length === 1 && parsedEn.dayPatches[0].steps === 9100 && parsedEn.dayPatches[0].weightKg === 81.0, 'EN CSV mismatch');

// 8. TCX Activities (Running + Hockey)
const tcxXml = `
<TrainingCenterDatabase>
  <Activities>
    <Activity Sport="Running">
      <Id>2026-12-24T08:00:00Z</Id>
      <Lap StartTime="2026-12-24T08:00:00Z">
        <TotalTimeSeconds>2100</TotalTimeSeconds>
        <DistanceMeters>6200</DistanceMeters>
        <Calories>410</Calories>
      </Lap>
    </Activity>
    <Activity Sport="Hockey">
      <Id>2026-12-26T18:00:00Z</Id>
      <Lap StartTime="2026-12-26T18:00:00Z">
        <TotalTimeSeconds>4500</TotalTimeSeconds>
        <Calories>780</Calories>
      </Lap>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;
const tcxWorkouts = parseTcxActivity(tcxXml, 'fit.tcx');
assert(tcxWorkouts.length === 2, `Expected 2 TCX workouts, got ${tcxWorkouts.length}`);
assert(tcxWorkouts[0].type === 'cardio' && tcxWorkouts[0].title === 'Běh' && tcxWorkouts[0].distanceKm === 6.2, 'TCX Running mismatch');
assert(tcxWorkouts[1].type === 'sport' && tcxWorkouts[1].sportName === 'Hokej' && tcxWorkouts[1].durationMin === 75, 'TCX Hockey mismatch');

// 9. GPX track (Haversine distance + duration)
const gpxXml = `
<gpx version="1.1">
  <trk>
    <name>Ranní běh</name>
    <type>running</type>
    <trkseg>
      <trkpt lat="50.0755" lon="14.4378"><time>2026-12-27T07:00:00Z</time></trkpt>
      <trkpt lat="50.0845" lon="14.4378"><time>2026-12-27T07:05:30Z</time></trkpt>
      <trkpt lat="50.0935" lon="14.4378"><time>2026-12-27T07:11:00Z</time></trkpt>
    </trkseg>
  </trk>
</gpx>`;
const gpxWorkouts = parseGpxActivity(gpxXml, 'run.gpx');
assert(gpxWorkouts.length === 1 && gpxWorkouts[0].distanceKm && gpxWorkouts[0].distanceKm > 1.8 && gpxWorkouts[0].distanceKm < 2.2, `GPX distance mismatch: ${gpxWorkouts[0]?.distanceKm}`);
assert(gpxWorkouts[0].durationMin === 11, `Expected 11 min GPX duration, got ${gpxWorkouts[0].durationMin}`);

// 10. Merge & deduplication
const batch = parseFitnessFiles([
  { name: 'Denní agregace.csv', content: csCsv },
  { name: 'aktivity.tcx', content: tcxXml },
]);
const firstMerge = applyFitnessImport(createInitialState(), batch);
assert(firstMerge.summary.stepsUpdated === 2 && firstMerge.summary.weightsUpdated === 2 && firstMerge.summary.workoutsAdded === 2, 'First import merge mismatch');
const secondMerge = applyFitnessImport(firstMerge.nextState, batch);
assert(secondMerge.summary.workoutsAdded === 0 && secondMerge.summary.workoutsSkipped === 2, 'Second import should skip duplicate workouts');

// 11. Exact user complaint: dried meat + vague small amount + uncertainty commentary
const jerky = parseCzechMealText('susene maso fakt malo, nevim kolik g vubec');
console.log('Jerky:', jerky.title, jerky.kcal, 'kcal, grams:', jerky.items.map((i) => i.grams), 'portion:', jerky.items.map((i) => i.portion));
assert(jerky.items.length === 1, `Expected 1 item for jerky, got ${jerky.items.length}`);
assert(jerky.unmatchedCount === 0, `Expected 0 unmatched for jerky, got ${jerky.unmatchedCount}`);
assert(jerky.items[0].name === 'Sušené maso (jerky)', `Unexpected jerky label: ${jerky.items[0].name}`);
assert(jerky.items[0].grams >= 10 && jerky.items[0].grams <= 14, `Expected ~11 g jerky, got ${jerky.items[0].grams}`);
assert(jerky.kcal >= 28 && jerky.kcal <= 40, `Expected 28-40 kcal jerky, got ${jerky.kcal}`);
assert(jerky.detectedModifierLabel === 'fakt málo', `Expected modifier label 'fakt málo', got ${jerky.detectedModifierLabel}`);

// 12. Comma-separated qualitative modifier applied retroactively
const jerkyComma = parseCzechMealText('sušené maso, fakt málo');
console.log('Jerky comma:', jerkyComma.title, jerkyComma.kcal, 'kcal, grams:', jerkyComma.items.map((i) => i.grams));
assert(jerkyComma.items.length === 1, `Expected 1 item for comma jerky, got ${jerkyComma.items.length}`);
assert(jerkyComma.unmatchedCount === 0, `Expected 0 unmatched for comma jerky`);
assert(jerkyComma.items[0].grams >= 10 && jerkyComma.items[0].grams <= 14, `Expected ~11 g comma jerky, got ${jerkyComma.items[0].grams}`);

// 13. Multi-item casual Czech with bramborová kaše collision check
const casualLunch = parseCzechMealText('kousek kuřete, trochu bramborové kaše a malá hrstka mandlí');
console.log('Casual lunch:', casualLunch.items.map((i) => `${i.name} (${i.portion})`));
assert(casualLunch.items.length === 3, `Expected 3 items in casual lunch, got ${casualLunch.items.length}`);
assert(casualLunch.unmatchedCount === 0, `Expected 0 unmatched in casual lunch, got ${casualLunch.unmatchedCount}`);
assert(casualLunch.items[1].name === 'Bramborová kaše', `Expected Bramborová kaše, got ${casualLunch.items[1].name}`);

// 14. Chocolate squares + commentary ignored
const choco = parseCzechMealText('pár kostiček hořké čokolády, jen na chuť');
console.log('Choco:', choco.title, choco.kcal, 'kcal, items:', choco.items.map((i) => `${i.name} (${i.portion})`));
assert(choco.items.length === 1, `Expected 1 item for choco, got ${choco.items.length}`);
assert(choco.unmatchedCount === 0, `Expected 0 unmatched for choco`);
assert(choco.items[0].grams <= 20, `Expected small portion for choco, got ${choco.items[0].grams}`);

// 15. Large pasta with meat
const pasta = parseCzechMealText('velká porce špaget s masem');
console.log('Pasta:', pasta.items.map((i) => `${i.name} (${i.portion})`));
assert(pasta.items.length === 2, `Expected 2 items for pasta with meat, got ${pasta.items.length}`);
assert(pasta.unmatchedCount === 0, `Expected 0 unmatched for pasta with meat`);
assert(pasta.items[0].grams > 220, `Expected scaled-up pasta portion, got ${pasta.items[0].grams}`);

// 16. Stem boundary safety ('medailonky' must NOT match 'Med')
const medailonky = parseCzechMealText('medailonky');
console.log('Medailonky:', medailonky.items.map((i) => `${i.name} (matched=${i.matched})`));
assert(medailonky.items.every((i) => i.name !== 'Med'), 'medailonky must not false-match Med');

// 17. Commentary-only input returns 0 items + helpful note
const onlyCommentary = parseCzechMealText('nevím kolik g');
assert(onlyCommentary.items.length === 0 && onlyCommentary.kcal === 0 && Boolean(onlyCommentary.note), 'Commentary-only input should return empty items with helpful note');

// 18. scaleParsedMeal accuracy
const baseJerky = parseCzechMealText('sušené maso');
const scaledHalf = scaleParsedMeal(baseJerky, 0.5);
assert(scaledHalf.items[0].grams === Math.round(baseJerky.items[0].grams * 0.5), `Expected half grams, got ${scaledHalf.items[0].grams}`);
assert(Math.abs(scaledHalf.kcal - Math.round(baseJerky.kcal * 0.5)) <= 1, `Expected half kcal, got ${scaledHalf.kcal} vs ${baseJerky.kcal}`);

console.log('ALL ENGINE CHECKS PASSED');
