import type {
  AiInsight,
  BodyMetric,
  DailyLog,
  MealEntry,
  ParsedFoodItem,
  UserProfile,
  WorkoutEntry,
} from './types';

interface FoodDef {
  id: string;
  label: string;
  /** ASCII-folded stems/keywords matched against normalized Czech text */
  stems: string[];
  /** Nutritional values per 100 g / 100 ml */
  kcal: number;
  p: number;
  c: number;
  f: number;
  fiber: number;
  /** Natural single portion weight in grams when no explicit weight/unit is given */
  defaultGrams: number;
  defaultUnitLabel: string;
  /** Unit overrides in grams */
  units?: Partial<Record<UnitKey, number>>;
  priority?: number;
}

type UnitKey =
  | 'g'
  | 'kg'
  | 'ml'
  | 'l'
  | 'ks'
  | 'platek'
  | 'rohlik'
  | 'krajic'
  | 'lzice'
  | 'lzicka'
  | 'hrnek'
  | 'sklenice'
  | 'kelimek'
  | 'miska'
  | 'porce'
  | 'odmerka'
  | 'hrst'
  | 'plechovka'
  | 'baleni'
  | 'knedlik'
  | 'strouzek'
  | 'pulek';

/**
 * 175+ common Czech foods, portions, bakery items, classic meals, snacks, and drinks.
 * Nutrition per 100g (or 100ml for liquids), balanced for practical everyday estimates.
 */
export const CZECH_FOOD_DB: FoodDef[] = [
  // --- Snídaně, vejce, pečivo ---
  { id: 'michana_vejce', label: 'Míchaná vejce', stems: ['michana vejc', 'michane vejc', 'michanych vejc'], kcal: 165, p: 11, c: 1.4, f: 12.5, fiber: 0, defaultGrams: 170, defaultUnitLabel: 'porce', units: { porce: 170, ks: 60 }, priority: 3 },
  { id: 'volske_oko', label: 'Volské oko', stems: ['volske oko', 'volska oka'], kcal: 185, p: 12.5, c: 0.9, f: 14.5, fiber: 0, defaultGrams: 60, defaultUnitLabel: 'ks', units: { ks: 60 }, priority: 3 },
  { id: 'omeleta', label: 'Vaječná omeleta', stems: ['omelet'], kcal: 175, p: 12, c: 1.5, f: 13, fiber: 0, defaultGrams: 180, defaultUnitLabel: 'porce', units: { porce: 180, ks: 180 }, priority: 2 },
  { id: 'vejce', label: 'Vejce', stems: ['vejc', 'vajick', 'vajec', 'vajco'], kcal: 143, p: 12.6, c: 0.7, f: 9.5, fiber: 0, defaultGrams: 60, defaultUnitLabel: 'ks', units: { ks: 60, porce: 120 }, priority: 2 },
  { id: 'bilky', label: 'Vaječné bílky', stems: ['bilek', 'bilky', 'bilku'], kcal: 52, p: 11, c: 0.7, f: 0.2, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'ml', units: { ks: 33, ml: 1 }, priority: 3 },
  { id: 'rohlik_celozrnny', label: 'Celozrnný rohlík', stems: ['celozrnny rohlik', 'celozrnneho rohlik', 'grahamovy rohlik'], kcal: 270, p: 9.5, c: 48, f: 3.8, fiber: 6.5, defaultGrams: 50, defaultUnitLabel: 'ks', units: { ks: 50, rohlik: 50 }, priority: 3 },
  { id: 'rohlik', label: 'Rohlík', stems: ['rohlik', 'rohl'], kcal: 300, p: 9.2, c: 56, f: 3.5, fiber: 2.5, defaultGrams: 45, defaultUnitLabel: 'ks', units: { ks: 45, rohlik: 45 }, priority: 2 },
  { id: 'houska', label: 'Houska', stems: ['housk', 'kaiser', 'bulka'], kcal: 295, p: 9, c: 55, f: 3.5, fiber: 2.8, defaultGrams: 55, defaultUnitLabel: 'ks', units: { ks: 55 }, priority: 2 },
  { id: 'chleb_kvaskovy', label: 'Kváskový chléb', stems: ['kvaskovy chleb', 'kvaskoveho chleb', 'zitny chleb', 'celozrnny chleb'], kcal: 245, p: 8, c: 46, f: 1.8, fiber: 5.8, defaultGrams: 60, defaultUnitLabel: 'krajíc', units: { krajic: 60, platek: 60, ks: 60 }, priority: 3 },
  { id: 'chleb', label: 'Chléb', stems: ['chleb', 'chleb'], kcal: 255, p: 7.8, c: 49, f: 1.8, fiber: 4.5, defaultGrams: 55, defaultUnitLabel: 'krajíc', units: { krajic: 55, platek: 55, ks: 55 }, priority: 2 },
  { id: 'toustovy_chleb', label: 'Toustový chléb', stems: ['toust', 'toast'], kcal: 265, p: 8.5, c: 49, f: 3.4, fiber: 3, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 30, ks: 30 }, priority: 2 },
  { id: 'bageta', label: 'Bageta', stems: ['baget'], kcal: 280, p: 8.8, c: 54, f: 2.4, fiber: 2.8, defaultGrams: 80, defaultUnitLabel: 'ks', units: { ks: 80, porce: 100 } },
  { id: 'croissant', label: 'Croissant', stems: ['croissant', 'kroasan'], kcal: 406, p: 8.2, c: 46, f: 21, fiber: 2.6, defaultGrams: 65, defaultUnitLabel: 'ks', units: { ks: 65 } },
  { id: 'knackebrot', label: 'Knäckebrot', stems: ['knackebrot', 'kneke'], kcal: 335, p: 10, c: 61, f: 2, fiber: 14, defaultGrams: 12, defaultUnitLabel: 'plátek', units: { platek: 12, ks: 12 } },
  { id: 'ryzovy_chlebicek', label: 'Rýžový chlebíček', stems: ['ryzovy chlebicek', 'ryzove chlebicky', 'racio'], kcal: 385, p: 7.5, c: 81, f: 2.5, fiber: 3.2, defaultGrams: 10, defaultUnitLabel: 'ks', units: { ks: 10, platek: 10 }, priority: 3 },
  { id: 'chlebicek', label: 'Obložený chlebíček', stems: ['oblozeny chlebicek', 'chlebicek'], kcal: 275, p: 9, c: 25, f: 15, fiber: 1.5, defaultGrams: 95, defaultUnitLabel: 'ks', units: { ks: 95 }, priority: 2 },
  { id: 'ovesne_vlocky', label: 'Ovesné vločky', stems: ['ovesn vlock', 'vlocky', 'vlocek', 'vlockami'], kcal: 375, p: 13.5, c: 60, f: 7, fiber: 10, defaultGrams: 60, defaultUnitLabel: 'porce', units: { lzice: 10, hrnek: 80, miska: 60, porce: 60 }, priority: 3 },
  { id: 'ovesna_kase', label: 'Ovesná kaše', stems: ['ovesna kas', 'ovesnou kas', 'ovesne kas', 'kase'], kcal: 115, p: 4.5, c: 18, f: 2.5, fiber: 2.8, defaultGrams: 250, defaultUnitLabel: 'miska', units: { miska: 250, porce: 250, hrnek: 220 }, priority: 3 },
  { id: 'krupicova_kase', label: 'Krupicová kaše', stems: ['krupicov'], kcal: 125, p: 4, c: 19, f: 3.5, fiber: 0.5, defaultGrams: 300, defaultUnitLabel: 'miska', units: { miska: 300, porce: 300 }, priority: 3 },
  { id: 'musli', label: 'Müsli', stems: ['musli', 'muesli'], kcal: 380, p: 10, c: 65, f: 8, fiber: 7, defaultGrams: 60, defaultUnitLabel: 'porce', units: { miska: 60, lzice: 12, porce: 60 } },
  { id: 'granola', label: 'Granola', stems: ['granol'], kcal: 445, p: 9.5, c: 60, f: 18, fiber: 6.5, defaultGrams: 55, defaultUnitLabel: 'porce', units: { miska: 55, lzice: 12, porce: 55 } },

  // --- Mléčné výrobky ---
  { id: 'recky_jogurt', label: 'Řecký jogurt', stems: ['recky jogurt', 'reckeho jogurt', 'reckym jogurt'], kcal: 78, p: 9.5, c: 3.8, f: 2.5, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'kelímek', units: { kelimek: 150, miska: 200, lzice: 25, porce: 150 }, priority: 3 },
  { id: 'skyr', label: 'Skyr', stems: ['skyr'], kcal: 63, p: 11, c: 4, f: 0.2, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'kelímek', units: { kelimek: 150, miska: 200, lzice: 25, porce: 150 }, priority: 2 },
  { id: 'kefir', label: 'Kefír', stems: ['kefir', 'zakysan', 'podmasli'], kcal: 54, p: 3.3, c: 4.5, f: 2.4, fiber: 0, defaultGrams: 250, defaultUnitLabel: 'sklenice', units: { sklenice: 250, hrnek: 250, ml: 1 } },
  { id: 'jogurt', label: 'Bílý jogurt', stems: ['bily jogurt', 'jogurt'], kcal: 66, p: 4.2, c: 5, f: 3.2, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'kelímek', units: { kelimek: 150, miska: 200, lzice: 25, porce: 150 }, priority: 1 },
  { id: 'tvaroh_odtučneny', label: 'Tvaroh odtučněný', stems: ['odtučneny tvaroh', 'odtucneny tvaroh', 'odtucneneho tvaroh'], kcal: 68, p: 12.2, c: 4, f: 0.3, fiber: 0, defaultGrams: 250, defaultUnitLabel: 'kelímek', units: { kelimek: 250, baleni: 250, porce: 150, lzice: 25 }, priority: 3 },
  { id: 'tvaroh', label: 'Tvaroh', stems: ['tvaroh'], kcal: 103, p: 11.5, c: 3.8, f: 4.2, fiber: 0, defaultGrams: 200, defaultUnitLabel: 'porce', units: { kelimek: 250, baleni: 250, miska: 200, porce: 200, lzice: 25 }, priority: 2 },
  { id: 'cottage', label: 'Cottage sýr', stems: ['cottage', 'kotidz'], kcal: 98, p: 12, c: 3, f: 4, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'kelímek', units: { kelimek: 150, baleni: 150, porce: 150, lzice: 25 }, priority: 2 },
  { id: 'lucina', label: 'Lučina / žervé', stems: ['lucin', 'zerve', 'philadelphi'], kcal: 245, p: 6.5, c: 2.5, f: 23, fiber: 0, defaultGrams: 25, defaultUnitLabel: 'porce', units: { lzice: 20, lzicka: 8, baleni: 120, porce: 25 } },
  { id: 'maslo', label: 'Máslo', stems: ['maslo', 'maslem', 'masla'], kcal: 717, p: 0.9, c: 0.6, f: 81, fiber: 0, defaultGrams: 10, defaultUnitLabel: 'porce', units: { lzice: 15, lzicka: 7, platek: 10, porce: 10 } },
  { id: 'pomazankove', label: 'Pomazánkové máslo', stems: ['pomazankov'], kcal: 300, p: 3.5, c: 3.5, f: 30, fiber: 0, defaultGrams: 25, defaultUnitLabel: 'porce', units: { lzice: 20, lzicka: 10 }, priority: 3 },
  { id: 'med', label: 'Med', stems: ['med', 'medu', 'medem'], kcal: 304, p: 0.3, c: 82, f: 0, fiber: 0, defaultGrams: 15, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 7 } },
  { id: 'dzem', label: 'Džem / marmeláda', stems: ['dzem', 'marmelad', 'povidl'], kcal: 245, p: 0.4, c: 60, f: 0.1, fiber: 1, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 10 } },
  { id: 'mleko', label: 'Mléko polotučné', stems: ['mleko', 'mleka', 'mliko', 'mlika'], kcal: 47, p: 3.3, c: 4.8, f: 1.5, fiber: 0, defaultGrams: 250, defaultUnitLabel: 'sklenice', units: { sklenice: 250, hrnek: 250, ml: 1, l: 1000 }, priority: 1 },
  { id: 'ovesne_mleko', label: 'Ovesné mléko', stems: ['ovesne mlek', 'ovesneho mlek', 'rostlinne mlek'], kcal: 45, p: 1, c: 6.5, f: 1.5, fiber: 0.8, defaultGrams: 250, defaultUnitLabel: 'sklenice', units: { sklenice: 250, hrnek: 250, ml: 1 }, priority: 3 },

  // --- Sýry ---
  { id: 'eidam', label: 'Eidam 30%', stems: ['eidam', 'edam'], kcal: 264, p: 27, c: 1.2, f: 17, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 }, priority: 2 },
  { id: 'gouda', label: 'Gouda', stems: ['goud'], kcal: 356, p: 25, c: 1, f: 27, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 } },
  { id: 'cedar', label: 'Čedar', stems: ['cedar', 'cheddar'], kcal: 403, p: 25, c: 1.3, f: 33, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 } },
  { id: 'mozzarella', label: 'Mozzarella', stems: ['mozzarel', 'mozarel'], kcal: 255, p: 18, c: 2.2, f: 19, fiber: 0, defaultGrams: 125, defaultUnitLabel: 'balení', units: { baleni: 125, ks: 125, platek: 30, porce: 60 } },
  { id: 'parmazan', label: 'Parmazán', stems: ['parmazan', 'parmesan', 'grana'], kcal: 420, p: 36, c: 0.5, f: 29, fiber: 0, defaultGrams: 20, defaultUnitLabel: 'porce', units: { lzice: 10, porce: 20 } },
  { id: 'hermelin', label: 'Hermelín / Camembert', stems: ['hermelin', 'camembert'], kcal: 315, p: 19, c: 0.5, f: 26, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'ks', units: { ks: 100, porce: 100 } },
  { id: 'tvaruzky', label: 'Olomoucké tvarůžky', stems: ['tvaruzk', 'syrecky'], kcal: 128, p: 28, c: 1.5, f: 0.6, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'balení', units: { baleni: 100, ks: 20 } },
  { id: 'feta', label: 'Feta / Balkánský sýr', stems: ['feta', 'balkan'], kcal: 264, p: 14, c: 4, f: 21, fiber: 0, defaultGrams: 60, defaultUnitLabel: 'porce', units: { porce: 60 } },
  { id: 'halloumi', label: 'Halloumi', stems: ['halloum', 'haloum'], kcal: 321, p: 21, c: 2, f: 25, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'porce', units: { porce: 100, platek: 35 } },
  { id: 'syr', label: 'Tvrdý sýr', stems: ['syr', 'syrem', 'syra'], kcal: 330, p: 25, c: 1.2, f: 25, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 }, priority: 0 },

  // --- Maso, uzeniny, ryby, proteiny ---
  { id: 'kureci_prsa', label: 'Kuřecí prsa', stems: ['kureci prs', 'kurecich prs', 'kureci maso', 'kure', 'kureci'], kcal: 120, p: 24, c: 0, f: 2.2, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150, ks: 150 }, priority: 2 },
  { id: 'kureci_stehna', label: 'Kuřecí stehna', stems: ['kureci stehn', 'stehynk'], kcal: 175, p: 20, c: 0, f: 10, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', units: { ks: 140, porce: 160 }, priority: 3 },
  { id: 'kruti', label: 'Krůtí prsa', stems: ['kruti', 'krut'], kcal: 115, p: 24, c: 0, f: 1.6, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150 }, priority: 2 },
  { id: 'hovezi_mlete', label: 'Mleté hovězí', stems: ['mlete hovez', 'hovezi mlet'], kcal: 215, p: 20, c: 0, f: 14.5, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'hovezi', label: 'Hovězí maso / steak', stems: ['hovez', 'steak', 'biftek', 'rosten'], kcal: 185, p: 26, c: 0, f: 8.5, fiber: 0, defaultGrams: 180, defaultUnitLabel: 'porce', units: { porce: 180, ks: 180 }, priority: 2 },
  { id: 'veprova_panenka', label: 'Vepřová panenka', stems: ['veprova panenk', 'panenk'], kcal: 138, p: 23, c: 0, f: 4.5, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'veprove', label: 'Vepřové maso', stems: ['veprov', 'krkovic', 'kotlet'], kcal: 215, p: 21, c: 0, f: 14, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', priority: 1 },
  { id: 'sunka', label: 'Šunka nejvyšší jakosti', stems: ['sunk', 'prosciutt', 'prsu'], kcal: 112, p: 19.5, c: 1.2, f: 3, fiber: 0, defaultGrams: 40, defaultUnitLabel: '2 plátky', units: { platek: 20, ks: 20, porce: 40 }, priority: 2 },
  { id: 'slanina', label: 'Slanina', stems: ['slanin', 'bacon'], kcal: 420, p: 14, c: 1, f: 40, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 15, ks: 15 } },
  { id: 'klobasa', label: 'Klobása / párek', stems: ['klobas', 'parek', 'parky', 'parku', 'salam', 'vysocin'], kcal: 295, p: 14, c: 2.5, f: 25, fiber: 0, defaultGrams: 75, defaultUnitLabel: 'ks', units: { ks: 75, platek: 15 } },
  { id: 'losos', label: 'Losos', stems: ['losos'], kcal: 208, p: 20, c: 0, f: 13.5, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150, ks: 150 }, priority: 2 },
  { id: 'tunak', label: 'Tuňák', stems: ['tunak'], kcal: 116, p: 25, c: 0, f: 1.2, fiber: 0, defaultGrams: 120, defaultUnitLabel: 'plechovka', units: { plechovka: 120, baleni: 120, porce: 120 }, priority: 2 },
  { id: 'treska', label: 'Treska / bílá ryba', stems: ['tresk', 'pstruh', 'candat', 'ryb'], kcal: 96, p: 20, c: 0, f: 1.2, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', priority: 1 },
  { id: 'makrela', label: 'Uzená makrela', stems: ['makrel'], kcal: 262, p: 21, c: 0, f: 19, fiber: 0, defaultGrams: 120, defaultUnitLabel: 'porce' },
  { id: 'krevety', label: 'Krevety', stems: ['krevet'], kcal: 99, p: 21, c: 0.5, f: 1, fiber: 0, defaultGrams: 140, defaultUnitLabel: 'porce' },
  { id: 'tofu', label: 'Tofu', stems: ['tofu'], kcal: 144, p: 15, c: 3, f: 8, fiber: 2, defaultGrams: 180, defaultUnitLabel: 'balení', units: { baleni: 180, porce: 120 } },
  { id: 'tempeh', label: 'Tempeh', stems: ['tempeh'], kcal: 193, p: 19, c: 8, f: 11, fiber: 5, defaultGrams: 100, defaultUnitLabel: 'porce' },
  { id: 'whey_protein', label: 'Syrovátkový protein', stems: ['whey', 'proteinov napoj', 'proteinov koktejl', 'odmerka protein', 'protein'], kcal: 385, p: 76, c: 6.5, f: 5.5, fiber: 0.5, defaultGrams: 30, defaultUnitLabel: 'odměrka', units: { odmerka: 30, porce: 30, lzice: 15, sklenice: 30 }, priority: 2 },
  { id: 'protein_bar', label: 'Proteinová tyčinka', stems: ['proteinov tycink', 'proteinbar', 'protein bar'], kcal: 365, p: 32, c: 28, f: 14, fiber: 7, defaultGrams: 60, defaultUnitLabel: 'ks', units: { ks: 60 }, priority: 3 },
  { id: 'hummus', label: 'Hummus', stems: ['hummus', 'humus'], kcal: 245, p: 7.5, c: 17, f: 16, fiber: 6, defaultGrams: 50, defaultUnitLabel: 'porce', units: { lzice: 20, porce: 50 } },

  // --- Přílohy a luštěniny ---
  { id: 'ryze', label: 'Vařená rýže', stems: ['ryz', 'basmat', 'jasmin'], kcal: 130, p: 2.7, c: 28, f: 0.3, fiber: 0.5, defaultGrams: 180, defaultUnitLabel: 'porce', units: { porce: 180, miska: 200, hrnek: 180 }, priority: 2 },
  { id: 'brambory', label: 'Vařené brambory', stems: ['brambor', 'kase brambor'], kcal: 84, p: 2, c: 18.5, f: 0.1, fiber: 2, defaultGrams: 220, defaultUnitLabel: 'porce', units: { porce: 220, ks: 80 }, priority: 2 },
  { id: 'hranolky', label: 'Hranolky', stems: ['hranolk'], kcal: 295, p: 3.5, c: 39, f: 14, fiber: 3.5, defaultGrams: 160, defaultUnitLabel: 'porce', units: { porce: 160 }, priority: 3 },
  { id: 'bataty', label: 'Batáty', stems: ['batat'], kcal: 90, p: 1.6, c: 21, f: 0.1, fiber: 3, defaultGrams: 200, defaultUnitLabel: 'porce', priority: 2 },
  { id: 'testoviny', label: 'Vařené těstoviny', stems: ['testovin', 'spaget', 'penne', 'fusilli', 'makaron', 'tagliatelle', 'nudl'], kcal: 148, p: 5.5, c: 29, f: 0.9, fiber: 1.6, defaultGrams: 200, defaultUnitLabel: 'porce', units: { porce: 200, miska: 220 }, priority: 2 },
  { id: 'gnocchi', label: 'Gnocchi / noky', stems: ['gnocchi', 'noky'], kcal: 165, p: 4, c: 33, f: 1.5, fiber: 1.8, defaultGrams: 200, defaultUnitLabel: 'porce' },
  { id: 'kuskus', label: 'Kuskus', stems: ['kuskus', 'couscous'], kcal: 112, p: 3.8, c: 23, f: 0.2, fiber: 1.4, defaultGrams: 180, defaultUnitLabel: 'porce' },
  { id: 'bulgur', label: 'Bulgur', stems: ['bulgur'], kcal: 105, p: 3.5, c: 22, f: 0.3, fiber: 4, defaultGrams: 180, defaultUnitLabel: 'porce' },
  { id: 'quinoa', label: 'Quinoa', stems: ['quino', 'kinoa'], kcal: 120, p: 4.4, c: 21, f: 1.9, fiber: 2.8, defaultGrams: 180, defaultUnitLabel: 'porce' },
  { id: 'knedliky', label: 'Knedlíky', stems: ['knedlik', 'knedl'], kcal: 215, p: 6.5, c: 42, f: 1.8, fiber: 1.8, defaultGrams: 40, defaultUnitLabel: 'plátek', units: { knedlik: 40, platek: 40, ks: 40, porce: 160 }, priority: 2 },
  { id: 'cocka', label: 'Vařená čočka', stems: ['cocka', 'cocky', 'cocku'], kcal: 116, p: 9, c: 20, f: 0.4, fiber: 7.9, defaultGrams: 200, defaultUnitLabel: 'porce', units: { porce: 200, miska: 200 } },
  { id: 'cizrna', label: 'Cizrna', stems: ['cizrn'], kcal: 164, p: 8.9, c: 27, f: 2.6, fiber: 7.6, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'fazole', label: 'Fazole', stems: ['fazol'], kcal: 127, p: 8.7, c: 22, f: 0.5, fiber: 6.4, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'tortila', label: 'Tortilla', stems: ['tortil', 'wrap'], kcal: 295, p: 8, c: 49, f: 7, fiber: 3, defaultGrams: 62, defaultUnitLabel: 'ks', units: { ks: 62, platek: 62 } },

  // --- Hotová česká a oblíbená jídla ---
  { id: 'kureci_vyvar', label: 'Kuřecí vývar', stems: ['vyvar', 'polevk', 'cesneck', 'zeleninov polevk'], kcal: 38, p: 2.8, c: 3.5, f: 1.3, fiber: 0.4, defaultGrams: 300, defaultUnitLabel: 'porce', units: { porce: 300, miska: 300 }, priority: 3 },
  { id: 'kulajda', label: 'Kulajda', stems: ['kulajd', 'bramborack'], kcal: 88, p: 2.8, c: 8.5, f: 4.5, fiber: 1.2, defaultGrams: 300, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'gulas', label: 'Hovězí guláš', stems: ['gulas'], kcal: 145, p: 11.5, c: 6.5, f: 8, fiber: 0.8, defaultGrams: 260, defaultUnitLabel: 'porce', units: { porce: 260 }, priority: 3 },
  { id: 'svickova', label: 'Svíčková na smetaně', stems: ['svickov'], kcal: 165, p: 10.5, c: 7, f: 10.5, fiber: 1, defaultGrams: 280, defaultUnitLabel: 'porce', units: { porce: 280 }, priority: 3 },
  { id: 'rizek', label: 'Smažený řízek', stems: ['rizek', 'rizku', 'rizky'], kcal: 265, p: 18.5, c: 15, f: 14.5, fiber: 0.8, defaultGrams: 160, defaultUnitLabel: 'ks', units: { ks: 160, porce: 160 }, priority: 3 },
  { id: 'kure_na_paprice', label: 'Kuře na paprice', stems: ['kure na papric', 'paprice'], kcal: 138, p: 11, c: 5.5, f: 8, fiber: 0.6, defaultGrams: 260, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'rajska', label: 'Rajská omáčka s hovězím', stems: ['rajsk'], kcal: 112, p: 8, c: 9.5, f: 4.5, fiber: 0.9, defaultGrams: 270, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'rizoto', label: 'Rizoto', stems: ['rizot'], kcal: 155, p: 8.5, c: 20, f: 4.5, fiber: 1.5, defaultGrams: 300, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'bolognese', label: 'Špagety Bolognese', stems: ['bolognes', 'bolon'], kcal: 162, p: 9.5, c: 18, f: 5.8, fiber: 1.5, defaultGrams: 340, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'carbonara', label: 'Špagety Carbonara', stems: ['carbonar'], kcal: 218, p: 9, c: 22, f: 10.5, fiber: 1, defaultGrams: 320, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'smazeny_syr', label: 'Smažený sýr', stems: ['smazeny syr', 'smazak'], kcal: 330, p: 17, c: 18, f: 21, fiber: 0.9, defaultGrams: 130, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'pizza', label: 'Pizza', stems: ['pizz'], kcal: 266, p: 11, c: 32, f: 10.5, fiber: 2, defaultGrams: 350, defaultUnitLabel: 'porce', units: { platek: 95, ks: 400, porce: 350 }, priority: 3 },
  { id: 'burger', label: 'Burger', stems: ['burger', 'hamburger', 'cheeseburger'], kcal: 255, p: 13.5, c: 23, f: 12, fiber: 1.5, defaultGrams: 260, defaultUnitLabel: 'ks', units: { ks: 260, porce: 260 }, priority: 3 },
  { id: 'kebab', label: 'Kebab / durum', stems: ['kebab', 'durum', 'gyros'], kcal: 215, p: 12.5, c: 20, f: 9.5, fiber: 2.2, defaultGrams: 320, defaultUnitLabel: 'porce', units: { ks: 320, porce: 320 }, priority: 3 },
  { id: 'caesar', label: 'Caesar salát s kuřetem', stems: ['caesar', 'cezar'], kcal: 155, p: 11, c: 6, f: 9.5, fiber: 1.8, defaultGrams: 290, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'pho', label: 'Pho Bo', stems: ['pho'], kcal: 68, p: 5.5, c: 8.5, f: 1.3, fiber: 0.5, defaultGrams: 550, defaultUnitLabel: 'miska', units: { miska: 550, porce: 550 }, priority: 3 },
  { id: 'sushi', label: 'Sushi', stems: ['sushi', 'maki', 'nigiri'], kcal: 145, p: 6.5, c: 24, f: 2.5, fiber: 1, defaultGrams: 240, defaultUnitLabel: 'porce', units: { ks: 30, porce: 240 }, priority: 3 },
  { id: 'palacinky', label: 'Palačinky', stems: ['palacink'], kcal: 225, p: 6.5, c: 32, f: 7.5, fiber: 1, defaultGrams: 95, defaultUnitLabel: 'ks', units: { ks: 95, porce: 190 }, priority: 3 },
  { id: 'livance', label: 'Lívance', stems: ['livanc'], kcal: 230, p: 7, c: 33, f: 7.5, fiber: 1.5, defaultGrams: 70, defaultUnitLabel: 'ks', units: { ks: 70, porce: 210 }, priority: 3 },
  { id: 'leco', label: 'Lečo', stems: ['leco', 'leca'], kcal: 88, p: 4.5, c: 6, f: 5, fiber: 1.8, defaultGrams: 250, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'salat_sopsky', label: 'Šopský / zeleninový salát', stems: ['sopsk', 'salat'], kcal: 68, p: 3, c: 4.5, f: 4.2, fiber: 1.6, defaultGrams: 220, defaultUnitLabel: 'miska', units: { miska: 220, porce: 220 }, priority: 1 },

  // --- Ovoce ---
  { id: 'banan', label: 'Banán', stems: ['banan'], kcal: 89, p: 1.1, c: 22.8, f: 0.3, fiber: 2.6, defaultGrams: 120, defaultUnitLabel: 'ks', units: { ks: 120 }, priority: 2 },
  { id: 'jablko', label: 'Jablko', stems: ['jablk', 'jabl'], kcal: 52, p: 0.3, c: 13.8, f: 0.2, fiber: 2.4, defaultGrams: 160, defaultUnitLabel: 'ks', units: { ks: 160 }, priority: 2 },
  { id: 'hruska', label: 'Hruška', stems: ['hrusk'], kcal: 57, p: 0.4, c: 15, f: 0.1, fiber: 3.1, defaultGrams: 160, defaultUnitLabel: 'ks', units: { ks: 160 } },
  { id: 'pomeranc', label: 'Pomeranč', stems: ['pomeranc'], kcal: 47, p: 0.9, c: 11.8, f: 0.1, fiber: 2.4, defaultGrams: 170, defaultUnitLabel: 'ks', units: { ks: 170 } },
  { id: 'mandarinka', label: 'Mandarinka', stems: ['mandarink'], kcal: 53, p: 0.8, c: 13.3, f: 0.3, fiber: 1.8, defaultGrams: 85, defaultUnitLabel: 'ks', units: { ks: 85 } },
  { id: 'boruvky', label: 'Borůvky', stems: ['boruvk'], kcal: 57, p: 0.7, c: 14.5, f: 0.3, fiber: 2.4, defaultGrams: 80, defaultUnitLabel: 'hrst', units: { hrst: 60, miska: 100, baleni: 125 } },
  { id: 'jahody', label: 'Jahody', stems: ['jahod'], kcal: 32, p: 0.7, c: 7.7, f: 0.3, fiber: 2, defaultGrams: 120, defaultUnitLabel: 'porce', units: { hrst: 70, miska: 150, ks: 18 } },
  { id: 'maliny', label: 'Maliny', stems: ['malin'], kcal: 52, p: 1.2, c: 12, f: 0.7, fiber: 6.5, defaultGrams: 80, defaultUnitLabel: 'hrst', units: { hrst: 60, baleni: 125 } },
  { id: 'hrozny', label: 'Hroznové víno', stems: ['hrozn'], kcal: 69, p: 0.7, c: 18, f: 0.2, fiber: 0.9, defaultGrams: 120, defaultUnitLabel: 'porce', units: { hrst: 80, miska: 150 } },
  { id: 'meloun', label: 'Meloun', stems: ['meloun'], kcal: 30, p: 0.6, c: 7.6, f: 0.2, fiber: 0.4, defaultGrams: 250, defaultUnitLabel: 'porce' },
  { id: 'kiwi', label: 'Kiwi', stems: ['kiwi'], kcal: 61, p: 1.1, c: 15, f: 0.5, fiber: 3, defaultGrams: 75, defaultUnitLabel: 'ks', units: { ks: 75 } },
  { id: 'avokado', label: 'Avokádo', stems: ['avokad'], kcal: 160, p: 2, c: 8.5, f: 14.7, fiber: 6.7, defaultGrams: 75, defaultUnitLabel: '½ ks', units: { ks: 150, pulek: 75, porce: 75 }, priority: 2 },
  { id: 'broskev', label: 'Broskev / nektarinka', stems: ['broskev', 'nektarink'], kcal: 42, p: 0.9, c: 10, f: 0.3, fiber: 1.5, defaultGrams: 140, defaultUnitLabel: 'ks', units: { ks: 140 } },
  { id: 'datle', label: 'Datle / rozinky', stems: ['datl', 'rozink'], kcal: 282, p: 2.2, c: 75, f: 0.3, fiber: 7, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { ks: 12, hrst: 30 } },

  // --- Zelenina ---
  { id: 'okurka', label: 'Okurka', stems: ['okurk'], kcal: 15, p: 0.7, c: 3.6, f: 0.1, fiber: 0.5, defaultGrams: 100, defaultUnitLabel: 'porce', units: { ks: 300, platek: 15, porce: 100 } },
  { id: 'rajce', label: 'Rajčata', stems: ['rajc', 'cherry'], kcal: 18, p: 0.9, c: 3.9, f: 0.2, fiber: 1.2, defaultGrams: 120, defaultUnitLabel: 'porce', units: { ks: 100, hrst: 90, porce: 120 } },
  { id: 'paprika', label: 'Paprika', stems: ['paprik'], kcal: 31, p: 1, c: 6, f: 0.3, fiber: 2.1, defaultGrams: 120, defaultUnitLabel: 'ks', units: { ks: 120, porce: 100 } },
  { id: 'mrkev', label: 'Mrkev', stems: ['mrk'], kcal: 41, p: 0.9, c: 9.6, f: 0.2, fiber: 2.8, defaultGrams: 80, defaultUnitLabel: 'ks', units: { ks: 80 } },
  { id: 'brokolice', label: 'Brokolice', stems: ['brokolic'], kcal: 34, p: 2.8, c: 6.6, f: 0.4, fiber: 2.6, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'spenat', label: 'Špenát', stems: ['spenat'], kcal: 23, p: 2.9, c: 3.6, f: 0.4, fiber: 2.2, defaultGrams: 80, defaultUnitLabel: 'porce', units: { hrst: 30 } },
  { id: 'cuketa', label: 'Cuketa', stems: ['cuket'], kcal: 17, p: 1.2, c: 3.1, f: 0.3, fiber: 1, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'zeli', label: 'Zelí', stems: ['zeli'], kcal: 25, p: 1.3, c: 5.8, f: 0.1, fiber: 2.5, defaultGrams: 120, defaultUnitLabel: 'porce' },
  { id: 'kukurice', label: 'Kukuřice', stems: ['kukuric'], kcal: 86, p: 3.2, c: 19, f: 1.2, fiber: 2.7, defaultGrams: 80, defaultUnitLabel: 'porce', units: { lzice: 20 } },
  { id: 'hrasek', label: 'Hrášek', stems: ['hrasek', 'hrasku'], kcal: 81, p: 5.4, c: 14.5, f: 0.4, fiber: 5.7, defaultGrams: 80, defaultUnitLabel: 'porce' },
  { id: 'zelenina', label: 'Zelenina (mix)', stems: ['zelenin'], kcal: 28, p: 1.3, c: 5, f: 0.2, fiber: 2.2, defaultGrams: 150, defaultUnitLabel: 'porce', priority: 0 },
  { id: 'houby', label: 'Žampiony / houby', stems: ['zampion', 'houb'], kcal: 22, p: 3.1, c: 3.3, f: 0.3, fiber: 1, defaultGrams: 100, defaultUnitLabel: 'porce' },
  { id: 'cibule', label: 'Cibule', stems: ['cibul'], kcal: 40, p: 1.1, c: 9.3, f: 0.1, fiber: 1.7, defaultGrams: 60, defaultUnitLabel: 'ks', units: { ks: 60 } },
  { id: 'cesnek', label: 'Česnek', stems: ['cesnek'], kcal: 149, p: 6.4, c: 33, f: 0.5, fiber: 2.1, defaultGrams: 6, defaultUnitLabel: 'stroužek', units: { strouzek: 6, ks: 6 } },

  // --- Tuky, ořechy, semínka, sladkosti ---
  { id: 'olivovy_olej', label: 'Olivový olej', stems: ['olivov olej', 'olej'], kcal: 884, p: 0, c: 0, f: 100, fiber: 0, defaultGrams: 10, defaultUnitLabel: 'lžíce', units: { lzice: 10, lzicka: 5 } },
  { id: 'arasidove_maslo', label: 'Arašídové máslo', stems: ['arasidov masl', 'burakov masl', 'orechov masl'], kcal: 598, p: 25, c: 16, f: 50, fiber: 8, defaultGrams: 18, defaultUnitLabel: 'lžíce', units: { lzice: 18, lzicka: 8 }, priority: 3 },
  { id: 'mandle', label: 'Mandle', stems: ['mandl'], kcal: 579, p: 21, c: 22, f: 50, fiber: 12.5, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, ks: 1.2 } },
  { id: 'vlasske_orechy', label: 'Vlašské ořechy', stems: ['vlassk', 'orech'], kcal: 654, p: 15, c: 14, f: 65, fiber: 6.7, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30 }, priority: 1 },
  { id: 'kesu', label: 'Kešu ořechy', stems: ['kesu', 'cashew'], kcal: 553, p: 18, c: 30, f: 44, fiber: 3.3, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30 } },
  { id: 'pistacie', label: 'Pistácie', stems: ['pistaci'], kcal: 562, p: 20, c: 28, f: 45, fiber: 10, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30 } },
  { id: 'seminka', label: 'Semínka (chia / dýňová)', stems: ['chia', 'dynov semink', 'slunecnic', 'lnen', 'semink'], kcal: 540, p: 22, c: 20, f: 42, fiber: 14, defaultGrams: 15, defaultUnitLabel: 'lžíce', units: { lzice: 15, lzicka: 6, hrst: 25 } },
  { id: 'horka_cokolada', label: 'Hořká čokoláda', stems: ['hork cokolad', 'tmav cokolad'], kcal: 580, p: 7.8, c: 35, f: 42, fiber: 10, defaultGrams: 20, defaultUnitLabel: 'porce', units: { ks: 5, platek: 5, porce: 20 }, priority: 3 },
  { id: 'cokolada', label: 'Čokoláda', stems: ['cokolad'], kcal: 535, p: 7, c: 57, f: 30, fiber: 3.5, defaultGrams: 25, defaultUnitLabel: 'porce', units: { ks: 6, porce: 25 }, priority: 1 },
  { id: 'susenky', label: 'Sušenky / oplatky', stems: ['susenk', 'oplatk', 'tatrank', 'horalk', 'fidork'], kcal: 485, p: 6.5, c: 64, f: 22, fiber: 2.5, defaultGrams: 40, defaultUnitLabel: 'porce', units: { ks: 40, porce: 40 } },
  { id: 'zmrzlina', label: 'Zmrzlina', stems: ['zmrzlin', 'nanuk'], kcal: 210, p: 3.5, c: 24, f: 11, fiber: 0.5, defaultGrams: 90, defaultUnitLabel: 'porce', units: { ks: 75, porce: 90 } },
  { id: 'majoneza', label: 'Majonéza / tatarka', stems: ['majonez', 'tatark'], kcal: 620, p: 1, c: 4, f: 66, fiber: 0, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 8 } },
  { id: 'kecup', label: 'Kečup', stems: ['kecup'], kcal: 102, p: 1.5, c: 23, f: 0.2, fiber: 0.3, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 8 } },

  // --- Nápoje ---
  { id: 'cappuccino', label: 'Cappuccino', stems: ['cappuccin', 'kapucin'], kcal: 42, p: 2.2, c: 3.3, f: 2.2, fiber: 0, defaultGrams: 180, defaultUnitLabel: 'hrnek', units: { hrnek: 180, sklenice: 180, ks: 180 }, priority: 3 },
  { id: 'latte', label: 'Caffè latte', stems: ['latte', 'lateck'], kcal: 46, p: 2.6, c: 3.9, f: 2.2, fiber: 0, defaultGrams: 280, defaultUnitLabel: 'hrnek', units: { hrnek: 280, sklenice: 280, ks: 280 }, priority: 3 },
  { id: 'kava', label: 'Káva / espresso', stems: ['kava', 'kavy', 'kavu', 'espress', 'turk', 'amerik'], kcal: 3, p: 0.2, c: 0.2, f: 0, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'hrnek', units: { hrnek: 150, ks: 60 }, priority: 1 },
  { id: 'pivo_nealko', label: 'Nealkoholické pivo', stems: ['nealko piv', 'birell', 'nealkoholick piv'], kcal: 24, p: 0.4, c: 5.2, f: 0, fiber: 0, defaultGrams: 500, defaultUnitLabel: 'půllitr', units: { sklenice: 500, ml: 1, ks: 500 }, priority: 3 },
  { id: 'pivo', label: 'Pivo 12° / ležák', stems: ['pivo', 'piva', 'pivu', 'pivko', 'plzen', 'lezak'], kcal: 46, p: 0.5, c: 3.7, f: 0, fiber: 0, defaultGrams: 500, defaultUnitLabel: 'půllitr', units: { sklenice: 500, ks: 500, ml: 1 }, priority: 2 },
  { id: 'vino', label: 'Víno', stems: ['vino', 'vina'], kcal: 78, p: 0.1, c: 2.6, f: 0, fiber: 0, defaultGrams: 175, defaultUnitLabel: 'sklenice', units: { sklenice: 175, ml: 1 }, priority: 2 },
  { id: 'dzus', label: 'Ovocný džus', stems: ['dzus'], kcal: 45, p: 0.6, c: 10.4, f: 0.1, fiber: 0.2, defaultGrams: 250, defaultUnitLabel: 'sklenice', units: { sklenice: 250, ml: 1 } },
  { id: 'iontak', label: 'Ionťák', stems: ['iontak', 'iontov', 'izoton'], kcal: 28, p: 0, c: 6.8, f: 0, fiber: 0, defaultGrams: 500, defaultUnitLabel: 'lahev', units: { sklenice: 500, ml: 1, l: 1000 } },
  { id: 'kola', label: 'Cola / Kofola', stems: ['kola', 'cola', 'kofol'], kcal: 42, p: 0, c: 10.6, f: 0, fiber: 0, defaultGrams: 330, defaultUnitLabel: 'sklenice', units: { sklenice: 300, plechovka: 330, ml: 1 } },
  { id: 'matcha', label: 'Matcha latte', stems: ['match'], kcal: 48, p: 2.5, c: 5.5, f: 1.8, fiber: 0.5, defaultGrams: 250, defaultUnitLabel: 'hrnek', priority: 3 },
  { id: 'smoothie', label: 'Smoothie', stems: ['smoothie'], kcal: 58, p: 1.2, c: 13, f: 0.3, fiber: 2, defaultGrams: 300, defaultUnitLabel: 'sklenice', units: { sklenice: 300, ml: 1 } },
];

export function stripDiacritics(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function parseQuantity(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (cleaned === 'pul' || cleaned === 'pulka' || cleaned === 'polovina' || cleaned === '1/2') {
    return 0.5;
  }
  if (cleaned === 'ctvrt' || cleaned === '1/4') return 0.25;
  if (cleaned === 'tri ctvrte' || cleaned === '3/4') return 0.75;
  if (cleaned === 'jeden' || cleaned === 'jedna' || cleaned === 'jedno') return 1;
  if (cleaned === 'dva' || cleaned === 'dve') return 2;
  if (cleaned === 'tri') return 3;
  if (cleaned === 'ctyri') return 4;
  if (cleaned === 'pet') return 5;
  const frac = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const den = Number(frac[2]);
    return den > 0 ? Number(frac[1]) / den : null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function normalizeUnit(token: string): UnitKey | null {
  const t = stripDiacritics(token).replace(/\./g, '');
  if (t === 'g' || t === 'gr' || t === 'gram' || t === 'gramu' || t === 'gramy') return 'g';
  if (t === 'kg' || t === 'kilo') return 'kg';
  if (t === 'ml') return 'ml';
  if (t === 'l' || t === 'litr' || t === 'litry' || t === 'litru') return 'l';
  if (t === 'ks' || t === 'kus' || t === 'kusy' || t === 'kusu') return 'ks';
  if (t.startsWith('platk') || t.startsWith('platek')) return 'platek';
  if (t.startsWith('krajic')) return 'krajic';
  if (t.startsWith('lzick')) return 'lzicka';
  if (t.startsWith('lzic')) return 'lzice';
  if (t.startsWith('hrnk') || t.startsWith('hrnek') || t.startsWith('salk') || t.startsWith('salek')) return 'hrnek';
  if (t.startsWith('sklen')) return 'sklenice';
  if (t.startsWith('kelim')) return 'kelimek';
  if (t.startsWith('misk')) return 'miska';
  if (t.startsWith('porc')) return 'porce';
  if (t.startsWith('odmerk')) return 'odmerka';
  if (t.startsWith('hrst')) return 'hrst';
  if (t.startsWith('plechov')) return 'plechovka';
  if (t.startsWith('balen') || t.startsWith('vanick')) return 'baleni';
  if (t.startsWith('knedl')) return 'knedlik';
  if (t.startsWith('strouz')) return 'strouzek';
  if (t.startsWith('rohlik')) return 'rohlik';
  return null;
}

function splitFoodClauses(rawText: string): string[] {
  // First split by hard delimiters: comma, plus, semicolon, newline
  const rough = rawText
    .split(/[,;+\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const part of rough) {
    // Also split Czech conjunctions " a ", " s ", " se ", " k tomu " when they separate distinct items
    const subParts = part
      .split(/\s+(?:a|s|se|k\s+tomu)\s+/i)
      .map((s) => s.trim())
      .filter(Boolean);
    if (subParts.length > 1) {
      // Re-merge known compound names like "kuře na paprice" or "svíčková na smetaně" (doesn't use s/a)
      // Keep simple: only split if at least 2 sub-parts match a food item
      const matches = subParts.filter((sp) => findBestFoodMatch(stripDiacritics(sp)) !== null);
      if (matches.length >= 2) {
        result.push(...subParts);
        continue;
      }
    }
    result.push(part);
  }
  return result;
}

function findBestFoodMatch(normClause: string): FoodDef | null {
  let best: FoodDef | null = null;
  let bestScore = 0;

  for (const food of CZECH_FOOD_DB) {
    for (const stem of food.stems) {
      if (normClause.includes(stem)) {
        const score = stem.length * 10 + (food.priority ?? 1) * 5;
        if (score > bestScore) {
          bestScore = score;
          best = food;
        }
      }
    }
  }
  return best;
}

function unitLabelCs(unit: UnitKey, qty: number): string {
  const map: Record<UnitKey, [string, string, string]> = {
    g: ['g', 'g', 'g'],
    kg: ['kg', 'kg', 'kg'],
    ml: ['ml', 'ml', 'ml'],
    l: ['l', 'l', 'l'],
    ks: ['ks', 'ks', 'ks'],
    platek: ['plátek', 'plátky', 'plátků'],
    rohlik: ['rohlík', 'rohlíky', 'rohlíků'],
    krajic: ['krajíc', 'krajíce', 'krajíců'],
    lzice: ['lžíce', 'lžíce', 'lžic'],
    lzicka: ['lžička', 'lžičky', 'lžiček'],
    hrnek: ['hrnek', 'hrnky', 'hrnků'],
    sklenice: ['sklenice', 'sklenice', 'sklenic'],
    kelimek: ['kelímek', 'kelímky', 'kelímků'],
    miska: ['miska', 'misky', 'misek'],
    porce: ['porce', 'porce', 'porcí'],
    odmerka: ['odměrka', 'odměrky', 'odměrek'],
    hrst: ['hrst', 'hrsti', 'hrstí'],
    plechovka: ['plechovka', 'plechovky', 'plechovek'],
    baleni: ['balení', 'balení', 'balení'],
    knedlik: ['knedlík', 'knedlíky', 'knedlíků'],
    strouzek: ['stroužek', 'stroužky', 'stroužků'],
    pulek: ['½ ks', 'ks', 'ks'],
  };
  const forms = map[unit];
  if (!Number.isInteger(qty)) return forms[1];
  if (qty === 1) return forms[0];
  if (qty >= 2 && qty <= 4) return forms[1];
  return forms[2];
}

export interface ParsedMealResult {
  title: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  items: ParsedFoodItem[];
  unmatchedCount: number;
  engine: 'czech-db' | 'gemini';
  note?: string;
}

export function parseCzechMealText(rawInput: string): ParsedMealResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      title: '',
      kcal: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      items: [],
      unmatchedCount: 0,
      engine: 'czech-db',
    };
  }

  const clauses = splitFoodClauses(trimmed);
  const items: ParsedFoodItem[] = [];
  let unmatchedCount = 0;

  for (const clause of clauses) {
    const norm = stripDiacritics(clause);
    const food = findBestFoodMatch(norm);

    if (!food) {
      // Unrecognized chunk — keep visible so user knows to tweak or use live AI
      unmatchedCount += 1;
      items.push({
        name: clause.charAt(0).toUpperCase() + clause.slice(1),
        portion: 'odhad 1 porce',
        grams: 100,
        kcal: 150,
        proteinG: 6,
        carbsG: 18,
        fatG: 6,
        fiberG: 1,
        matched: false,
      });
      continue;
    }

    // Try extracting quantity and unit from clause (e.g. "150g", "2 plátky", "1/2", "lžíce")
    let grams = food.defaultGrams;
    let portionText = `1 ${food.defaultUnitLabel}`;

    const explicitMetric = norm.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l)\b/);
    const explicitUnit = norm.match(
      /(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|pulka|pul|polovina|ctvrt|jeden|jedna|jedno|dva|dve|tri|ctyri|pet)?\s*(platk[uy]?|platek|krajic[eu]?|lzick[ayou]?|lzic[ei]?|hrnk[uy]?|hrnek|salk[uy]?|salek|sklenic[ei]?|kelimk[uy]?|kelimek|misk[ayou]?|porc[ei]?|odmerk[ayou]?|hrst[i]?|plechovk[ay]?|balen[i]?|vanick[ay]?|knedlik[uy]?|knedl|strouzk[uy]?|strouzek|ks|kus[uy]?|rohlik[uy]?)\b/
    );
    const bareNumber = norm.match(/(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|pulka|pul|polovina|ctvrt|jeden|jedna|jedno|dva|dve|tri|ctyri|pet)\b/);

    if (explicitMetric) {
      const qty = parseQuantity(explicitMetric[1]) ?? 1;
      const unit = normalizeUnit(explicitMetric[2]) ?? 'g';
      if (unit === 'kg' || unit === 'l') {
        grams = qty * 1000;
        portionText = `${qty} ${unit}`;
      } else {
        grams = qty;
        portionText = `${Math.round(qty)} ${unit}`;
      }
    } else if (explicitUnit && explicitUnit[2]) {
      const qty = explicitUnit[1] ? parseQuantity(explicitUnit[1]) ?? 1 : 1;
      const unit = normalizeUnit(explicitUnit[2]);
      if (unit) {
        const unitGrams = food.units?.[unit] ?? food.defaultGrams;
        grams = qty * unitGrams;
        const displayQty = qty === 0.5 ? '½' : String(qty).replace('.', ',');
        portionText = `${displayQty} ${unitLabelCs(unit, qty)}`;
      }
    } else if (bareNumber) {
      const qty = parseQuantity(bareNumber[1]) ?? 1;
      const ksGrams = food.units?.ks ?? food.units?.rohlik ?? food.units?.krajic ?? food.defaultGrams;
      grams = qty * ksGrams;
      const displayQty = qty === 0.5 ? '½' : String(qty).replace('.', ',');
      portionText = `${displayQty}× · ${Math.round(grams)} g`;
    } else {
      portionText = `${food.defaultUnitLabel} · ${Math.round(grams)} g`;
    }

    const factor = grams / 100;
    items.push({
      name: food.label,
      portion: portionText,
      grams: Math.round(grams),
      kcal: Math.round(food.kcal * factor),
      proteinG: Math.round(food.p * factor * 10) / 10,
      carbsG: Math.round(food.c * factor * 10) / 10,
      fatG: Math.round(food.f * factor * 10) / 10,
      fiberG: Math.round(food.fiber * factor * 10) / 10,
      matched: true,
    });
  }

  const totals = items.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.kcal,
      proteinG: acc.proteinG + item.proteinG,
      carbsG: acc.carbsG + item.carbsG,
      fatG: acc.fatG + item.fatG,
      fiberG: acc.fiberG + item.fiberG,
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 }
  );

  const title =
    items.length <= 3
      ? items.map((i) => i.name).join(', ')
      : `${items.slice(0, 2).map((i) => i.name).join(', ')} + ${items.length - 2} další`;

  return {
    title,
    kcal: Math.round(totals.kcal),
    proteinG: Math.round(totals.proteinG),
    carbsG: Math.round(totals.carbsG),
    fatG: Math.round(totals.fatG),
    fiberG: Math.round(totals.fiberG),
    items,
    unmatchedCount,
    engine: 'czech-db',
  };
}

export function estimateWorkoutKcal(
  type: WorkoutEntry['type'],
  durationMin: number,
  intensity: number,
  sportName?: string
): number {
  const basePerMin: Record<WorkoutEntry['type'], number> = {
    strength: 5.5,
    cardio: 8.5,
    sport: 8.0,
    mobility: 3.4,
  };
  let factor = basePerMin[type];
  if (type === 'sport' && sportName) {
    const s = stripDiacritics(sportName);
    if (s.includes('hokej') || s.includes('florbal') || s.includes('squas') || s.includes('box')) factor = 10.2;
    else if (s.includes('fotbal') || s.includes('basket') || s.includes('tenis')) factor = 8.8;
    else if (s.includes('volejbal') || s.includes('badminton') || s.includes('plav')) factor = 7.2;
  }
  const intensityMul = 0.72 + (intensity - 1) * 0.14;
  return Math.round(durationMin * factor * intensityMul);
}

export interface WeightPoint {
  date: string;
  weightKg: number | null;
  rollingAvg7d: number | null;
}

export function computeWeightSeries(dates: string[], metrics: BodyMetric[]): WeightPoint[] {
  const byDate = new Map(metrics.map((m) => [m.date, m.weightKg]));
  const allSorted = [...metrics].sort((a, b) => a.date.localeCompare(b.date));

  return dates.map((date) => {
    const exact = byDate.get(date) ?? null;
    // 7-day rolling window ending at `date` (inclusive) using all known metrics up to 6 days prior
    const windowMetrics = allSorted.filter((m) => {
      if (m.date > date) return false;
      const diffMs = Date.parse(`${date}T12:00:00Z`) - Date.parse(`${m.date}T12:00:00Z`);
      const diffDays = diffMs / 86_400_000;
      return diffDays >= 0 && diffDays < 7;
    });
    const avg =
      windowMetrics.length > 0
        ? Math.round((windowMetrics.reduce((s, m) => s + m.weightKg, 0) / windowMetrics.length) * 10) / 10
        : null;
    return { date, weightKg: exact, rollingAvg7d: avg };
  });
}

export interface ExerciseProgressPoint {
  date: string;
  maxWeightKg: number;
  estimated1RmKg: number;
  bestSetLabel: string;
}

export function computeExerciseProgress(
  workouts: WorkoutEntry[],
  exerciseName: string
): ExerciseProgressPoint[] {
  const target = stripDiacritics(exerciseName.trim());
  if (!target) return [];

  const points: ExerciseProgressPoint[] = [];
  const sorted = [...workouts].sort((a, b) => a.date.localeCompare(b.date));

  for (const w of sorted) {
    if (!w.exercises) continue;
    for (const ex of w.exercises) {
      if (stripDiacritics(ex.name.trim()) !== target) continue;
      const validSets = ex.sets.filter((s) => s.weightKg > 0 && s.reps > 0);
      if (validSets.length === 0) continue;
      let maxW = 0;
      let best1Rm = 0;
      let bestSetLabel = '';
      for (const s of validSets) {
        const oneRm = s.reps === 1 ? s.weightKg : s.weightKg * (1 + s.reps / 30);
        if (s.weightKg > maxW) maxW = s.weightKg;
        if (oneRm > best1Rm) {
          best1Rm = oneRm;
          bestSetLabel = `${s.reps}× ${String(s.weightKg).replace('.', ',')} kg`;
        }
      }
      points.push({
        date: w.date,
        maxWeightKg: Math.round(maxW * 10) / 10,
        estimated1RmKg: Math.round(best1Rm * 10) / 10,
        bestSetLabel,
      });
    }
  }
  return points;
}

export function getLastExercisePerformance(
  workouts: WorkoutEntry[],
  exerciseName: string,
  beforeOrEqualDate?: string
): string | null {
  const target = stripDiacritics(exerciseName.trim());
  if (!target) return null;

  const sorted = [...workouts]
    .filter((w) => !beforeOrEqualDate || w.date <= beforeOrEqualDate)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  for (const w of sorted) {
    if (!w.exercises) continue;
    for (const ex of w.exercises) {
      if (stripDiacritics(ex.name.trim()) !== target) continue;
      const done = ex.sets.filter((s) => s.weightKg > 0 && s.reps > 0);
      if (done.length === 0) continue;
      const maxWeight = Math.max(...done.map((s) => s.weightKg));
      const sameWeightSets = done.filter((s) => s.weightKg === maxWeight);
      const repsLabel = sameWeightSets.length > 1
        ? `${sameWeightSets.length}×${sameWeightSets[0].reps}`
        : `1×${sameWeightSets[0].reps}`;
      return `${repsLabel} @ ${maxWeight} kg`;
    }
  }
  return null;
}

export interface CoachContext {
  date: string;
  profile: UserProfile;
  todayLog: DailyLog;
  todayMeals: MealEntry[];
  todayWorkouts: WorkoutEntry[];
  weightDelta7d: number | null;
  avgSleep7d: number | null;
}

export function generateLocalDailyCoach(ctx: CoachContext): AiInsight {
  const { date, profile, todayLog, todayMeals, todayWorkouts, weightDelta7d, avgSleep7d } = ctx;
  const kcal = todayMeals.reduce((s, m) => s + m.kcal, 0);
  const protein = todayMeals.reduce((s, m) => s + m.proteinG, 0);
  const workoutMinutes = todayWorkouts.reduce((s, w) => s + w.durationMin, 0);
  const workoutKcal = todayWorkouts.reduce((s, w) => s + (w.estimatedKcal ?? 0), 0);
  const effectiveTarget = profile.kcalTarget + Math.round(workoutKcal * 0.45);
  const bandMin = Math.round(effectiveTarget * (1 - profile.kcalBandPct / 100));
  const bandMax = Math.round(effectiveTarget * (1 + profile.kcalBandPct / 100));

  const activeHabits = profile.habits.filter((h) => h.active);
  const doneHabits = activeHabits.filter((h) => todayLog.completedHabitIds.includes(h.id)).length;

  const highlights: string[] = [];
  const suggestions: string[] = [];
  let score = 52;

  const hasTeamSport = todayWorkouts.some((w) => w.type === 'sport');
  const hasStrength = todayWorkouts.some((w) => w.type === 'strength');

  if (todayWorkouts.length > 0) {
    const names = todayWorkouts.map((w) => w.sportName || w.title).join(', ');
    highlights.push(`Pohyb splněn: ${names} (${workoutMinutes} min).`);
    score += 14;
  } else if (todayLog.steps >= profile.stepsTarget) {
    highlights.push(`Denní kroky nad cílem (${todayLog.steps.toLocaleString('cs-CZ')} kroků).`);
    score += 10;
  } else {
    suggestions.push('Stačí 15–20 min svižné chůze nebo krátké domácí protažení pro udržení tempa.');
  }

  if (todayMeals.length > 0) {
    if (kcal >= bandMin && kcal <= bandMax) {
      highlights.push(`Energie je přesně v klidné zóně (${kcal} kcal, cílové pásmo ${bandMin}–${bandMax} kcal).`);
      score += 12;
    } else if (kcal < bandMin) {
      const missing = bandMin - kcal;
      if (hasTeamSport || hasStrength) {
        suggestions.push(`Po dnešním tréninku se tělu hodí ještě zhruba ${missing} kcal kvalitního jídla (sacharidy + bílkoviny).`);
      } else {
        suggestions.push(`Do klidné zóny zbývá ještě asi ${missing} kcal — klidně přidej vyváženou svačinu nebo večeři.`);
      }
    } else {
      highlights.push(`Dnes máš mírně vyšší příjem (${kcal} kcal), což u aktivního režimu vůbec nevadí — sleduj spíš týdenní průměr.`);
      score += 4;
    }

    if (protein >= profile.proteinTargetG * 0.85) {
      highlights.push(`Bílkoviny jsou skvěle pokryté (${Math.round(protein)} / ${profile.proteinTargetG} g).`);
      score += 10;
    } else {
      const diff = Math.round(profile.proteinTargetG - protein);
      suggestions.push(`Do cíle bílkovin chybí cca ${diff} g (např. tvaroh, skyr, vejce nebo porce kuřecího).`);
    }
  } else {
    suggestions.push('Zapiš první dnešní jídlo jednou větou — stačí přirozeně česky.');
  }

  if (todayLog.waterMl >= profile.waterTargetMl) {
    highlights.push(`Pitný režim splněn (${(todayLog.waterMl / 1000).toFixed(1).replace('.', ',')} l).`);
    score += 7;
  } else {
    const missingMl = profile.waterTargetMl - todayLog.waterMl;
    const sportNote = hasTeamSport ? ' zvlášť po sportu' : '';
    suggestions.push(`Doplň ještě zhruba ${Math.round(missingMl / 100) * 100} ml vody${sportNote}.`);
  }

  if (todayLog.lastCaffeineTime) {
    const hh = Number(todayLog.lastCaffeineTime.split(':')[0]);
    if (Number.isFinite(hh) && hh >= profile.caffeineCutoffHour) {
      suggestions.push(`Poslední káva v ${todayLog.lastCaffeineTime} byla po tvém limitu (${profile.caffeineCutoffHour}:00) — zítra zkus dřívější poslední šálek pro lepší spánek.`);
      score -= 3;
    }
  }

  if (typeof todayLog.sleepHours === 'number') {
    if (todayLog.sleepHours >= profile.sleepTargetHours - 0.3) {
      highlights.push(`Dobrý spánek (${String(todayLog.sleepHours).replace('.', ',')} h) dává dobrý základ regeneraci.`);
      score += 8;
    } else {
      suggestions.push(`Spánek (${String(todayLog.sleepHours).replace('.', ',')} h) byl kratší — dnes netlač na maximální váhy a dej přednost dřívějšímu klidu večer.`);
    }
  } else if (avgSleep7d !== null) {
    highlights.push(`Týdenní průměr spánku se drží na ${String(avgSleep7d).replace('.', ',')} h.`);
  }

  if (activeHabits.length > 0 && doneHabits === activeHabits.length) {
    highlights.push('Všechny denní návyky máš hotové.');
    score += 6;
  } else if (activeHabits.length > 0 && doneHabits > 0) {
    highlights.push(`Návyky: ${doneHabits} z ${activeHabits.length} splněno.`);
    score += 3;
  }

  if (weightDelta7d !== null && Math.abs(weightDelta7d) <= 0.4) {
    highlights.push('Týdenní průměr váhy je stabilní — ideální stav pro dlouhodobou udržitelnost.');
  } else if (weightDelta7d !== null) {
    const sign = weightDelta7d > 0 ? '+' : '';
    highlights.push(`Posun 7denního průměru váhy: ${sign}${String(weightDelta7d).replace('.', ',')} kg.`);
  }

  const clampedScore = Math.max(20, Math.min(100, Math.round(score)));
  const summary =
    clampedScore >= 82
      ? 'Velmi vyvážený den — pohyb, regenerace i strava do sebe pěkně zapadají.'
      : clampedScore >= 65
        ? 'Solidní základ. Stačí dotáhnout pár drobností a den bude v naprosté pohodě.'
        : 'Klidový nebo rozjezdový den. Žádný stres — stačí vybrat jednu malou věc, která tě dnes posune.';

  return {
    date,
    summary,
    highlights: highlights.slice(0, 4),
    suggestions: suggestions.slice(0, 4),
    balanceScore: clampedScore,
    engine: 'local-coach',
    createdAt: new Date().toISOString(),
  };
}
