import {
  computeExerciseProgress,
  computeWeightSeries,
  generateLocalDailyCoach,
  parseCzechMealText,
} from '../src/lib/czechNutrition';
import { createDefaultProfile, createEmptyDailyLog } from '../src/lib/storage';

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

console.log('ALL ENGINE CHECKS PASSED');
