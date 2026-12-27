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
  | 'hrstka'
  | 'plechovka'
  | 'baleni'
  | 'sacek'
  | 'knedlik'
  | 'strouzek'
  | 'pulek'
  | 'kousek'
  | 'kosticka'
  | 'tycinka'
  | 'kopecek'
  | 'naberacka'
  | 'talir'
  | 'sousto'
  | 'panak';

/**
 * 220+ common Czech foods, portions, bakery items, classic meals, snacks, and drinks.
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
  { id: 'chleb', label: 'Chléb', stems: ['chleb'], kcal: 255, p: 7.8, c: 49, f: 1.8, fiber: 4.5, defaultGrams: 55, defaultUnitLabel: 'krajíc', units: { krajic: 55, platek: 55, ks: 55 }, priority: 2 },
  { id: 'toustovy_chleb', label: 'Toustový chléb', stems: ['toust', 'toast'], kcal: 265, p: 8.5, c: 49, f: 3.4, fiber: 3, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 30, ks: 30 }, priority: 2 },
  { id: 'bageta', label: 'Bageta', stems: ['baget'], kcal: 280, p: 8.8, c: 54, f: 2.4, fiber: 2.8, defaultGrams: 80, defaultUnitLabel: 'ks', units: { ks: 80, porce: 100 } },
  { id: 'croissant', label: 'Croissant', stems: ['croissant', 'kroasan'], kcal: 406, p: 8.2, c: 46, f: 21, fiber: 2.6, defaultGrams: 65, defaultUnitLabel: 'ks', units: { ks: 65 } },
  { id: 'loupak', label: 'Loupák / vánočka', stems: ['loupak', 'makovk', 'vanock', 'mazanec'], kcal: 335, p: 8.5, c: 54, f: 9.5, fiber: 2.4, defaultGrams: 75, defaultUnitLabel: 'ks', units: { ks: 75, platek: 45, porce: 75 }, priority: 2 },
  { id: 'kolac', label: 'Koláč / buchta', stems: ['kolac', 'bucht', 'babovk', 'bublanin'], kcal: 325, p: 6.5, c: 49, f: 11.5, fiber: 2, defaultGrams: 95, defaultUnitLabel: 'ks', units: { ks: 95, kousek: 70, porce: 95 }, priority: 2 },
  { id: 'kobliha', label: 'Kobliha / donut', stems: ['koblih', 'donut'], kcal: 390, p: 6, c: 49, f: 19, fiber: 1.5, defaultGrams: 70, defaultUnitLabel: 'ks', units: { ks: 70 }, priority: 2 },
  { id: 'muffin', label: 'Muffin', stems: ['muffin', 'mafin'], kcal: 365, p: 5.5, c: 50, f: 16, fiber: 1.8, defaultGrams: 85, defaultUnitLabel: 'ks', units: { ks: 85 }, priority: 2 },
  { id: 'dort', label: 'Dort / zákusek', stems: ['dort', 'zakusek', 'zakusk', 'cheesecake', 'tiramisu', 'vetrnik'], kcal: 330, p: 5.5, c: 36, f: 18, fiber: 1, defaultGrams: 110, defaultUnitLabel: 'kousek', units: { kousek: 110, ks: 110, porce: 110 }, priority: 2 },
  { id: 'strudl', label: 'Štrúdl / závin', stems: ['strudl', 'zavin'], kcal: 270, p: 4, c: 38, f: 11, fiber: 2.2, defaultGrams: 100, defaultUnitLabel: 'porce', units: { kousek: 80, platek: 80, porce: 100 }, priority: 2 },
  { id: 'trdelnik', label: 'Trdelník', stems: ['trdelnik'], kcal: 375, p: 7, c: 55, f: 14, fiber: 2, defaultGrams: 120, defaultUnitLabel: 'ks', units: { ks: 120 }, priority: 2 },
  { id: 'knackebrot', label: 'Knäckebrot', stems: ['knackebrot', 'kneke'], kcal: 335, p: 10, c: 61, f: 2, fiber: 14, defaultGrams: 12, defaultUnitLabel: 'plátek', units: { platek: 12, ks: 12 } },
  { id: 'ryzovy_chlebicek', label: 'Rýžový chlebíček', stems: ['ryzovy chlebicek', 'ryzove chlebicky', 'racio'], kcal: 385, p: 7.5, c: 81, f: 2.5, fiber: 3.2, defaultGrams: 10, defaultUnitLabel: 'ks', units: { ks: 10, platek: 10 }, priority: 3 },
  { id: 'chlebicek', label: 'Obložený chlebíček', stems: ['oblozeny chlebicek', 'chlebicek'], kcal: 275, p: 9, c: 25, f: 15, fiber: 1.5, defaultGrams: 95, defaultUnitLabel: 'ks', units: { ks: 95 }, priority: 2 },
  { id: 'ovesne_vlocky', label: 'Ovesné vločky', stems: ['ovesn vlock', 'vlocky', 'vlocek', 'vlockami'], kcal: 375, p: 13.5, c: 60, f: 7, fiber: 10, defaultGrams: 60, defaultUnitLabel: 'porce', units: { lzice: 10, hrnek: 80, miska: 60, porce: 60 }, priority: 3 },
  { id: 'ovesna_kase', label: 'Ovesná kaše', stems: ['ovesna kas', 'ovesnou kas', 'ovesne kas', 'ovesn kas'], kcal: 115, p: 4.5, c: 18, f: 2.5, fiber: 2.8, defaultGrams: 250, defaultUnitLabel: 'miska', units: { miska: 250, porce: 250, hrnek: 220 }, priority: 3 },
  { id: 'ryzova_kase', label: 'Rýžová kaše', stems: ['ryzova kas', 'ryzovou kas', 'ryzove kas', 'ryzov kas'], kcal: 120, p: 3.5, c: 21, f: 2.2, fiber: 0.6, defaultGrams: 250, defaultUnitLabel: 'miska', units: { miska: 250, porce: 250 }, priority: 4 },
  { id: 'krupicova_kase', label: 'Krupicová kaše', stems: ['krupicov'], kcal: 125, p: 4, c: 19, f: 3.5, fiber: 0.5, defaultGrams: 300, defaultUnitLabel: 'miska', units: { miska: 300, porce: 300 }, priority: 3 },
  { id: 'kase_obecna', label: 'Kaše', stems: ['kase', 'kasi'], kcal: 115, p: 4, c: 18, f: 2.5, fiber: 2, defaultGrams: 240, defaultUnitLabel: 'miska', units: { miska: 240, porce: 240 }, priority: 1 },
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
  { id: 'pomazanka_vajickova', label: 'Vajíčková / tuňáková pomazánka', stems: ['vajickov pomazank', 'tunakov pomazank', 'rybickov pomazank'], kcal: 245, p: 11, c: 4, f: 21, fiber: 0.3, defaultGrams: 40, defaultUnitLabel: 'porce', units: { lzice: 20, porce: 40 }, priority: 3 },
  { id: 'pomazanka', label: 'Pomazánka', stems: ['pomazank'], kcal: 240, p: 7, c: 6, f: 21, fiber: 0.5, defaultGrams: 35, defaultUnitLabel: 'porce', units: { lzice: 20, porce: 35 }, priority: 1 },
  { id: 'pribinacek', label: 'Pribináček / termix', stems: ['pribinac', 'termix', 'tvarohov dezert'], kcal: 195, p: 6.5, c: 18, f: 11, fiber: 0, defaultGrams: 80, defaultUnitLabel: 'kelímek', units: { kelimek: 80, ks: 80 }, priority: 3 },
  { id: 'protein_pudink', label: 'Proteinový pudink', stems: ['proteinov pudink', 'protein pudink'], kcal: 78, p: 10, c: 5.5, f: 1.5, fiber: 0.5, defaultGrams: 200, defaultUnitLabel: 'kelímek', units: { kelimek: 200, ks: 200 }, priority: 4 },
  { id: 'pudink', label: 'Pudink', stems: ['pudink', 'puding'], kcal: 105, p: 3, c: 17, f: 2.5, fiber: 0.2, defaultGrams: 180, defaultUnitLabel: 'kelímek', units: { kelimek: 180, miska: 200 }, priority: 2 },
  { id: 'zakysana_smetana', label: 'Zakysaná smetana', stems: ['zakysan smetan', 'zakysank'], kcal: 165, p: 2.8, c: 3.5, f: 16, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'lžíce', units: { lzice: 25, kelimek: 190, porce: 30 }, priority: 3 },
  { id: 'smetana', label: 'Smetana', stems: ['smetan'], kcal: 210, p: 2.4, c: 3.2, f: 21, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'porce', units: { lzice: 20, ml: 1 }, priority: 1 },
  { id: 'med', label: 'Med', stems: ['med', 'medu', 'medem'], kcal: 304, p: 0.3, c: 82, f: 0, fiber: 0, defaultGrams: 15, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 7 } },
  { id: 'dzem', label: 'Džem / marmeláda', stems: ['dzem', 'marmelad', 'povidl'], kcal: 245, p: 0.4, c: 60, f: 0.1, fiber: 1, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 10 } },
  { id: 'nutella', label: 'Nutella / lískooříškový krém', stems: ['nutel', 'liskooriskov krem'], kcal: 539, p: 6.3, c: 57.5, f: 30.9, fiber: 3, defaultGrams: 18, defaultUnitLabel: 'lžíce', units: { lzice: 18, lzicka: 8 }, priority: 3 },
  { id: 'mleko', label: 'Mléko polotučné', stems: ['mleko', 'mleka', 'mliko', 'mlika'], kcal: 47, p: 3.3, c: 4.8, f: 1.5, fiber: 0, defaultGrams: 250, defaultUnitLabel: 'sklenice', units: { sklenice: 250, hrnek: 250, ml: 1, l: 1000 }, priority: 1 },
  { id: 'ovesne_mleko', label: 'Ovesné mléko', stems: ['ovesne mlek', 'ovesneho mlek', 'rostlinne mlek'], kcal: 45, p: 1, c: 6.5, f: 1.5, fiber: 0.8, defaultGrams: 250, defaultUnitLabel: 'sklenice', units: { sklenice: 250, hrnek: 250, ml: 1 }, priority: 3 },

  // --- Sýry ---
  { id: 'eidam', label: 'Eidam 30%', stems: ['eidam', 'edam'], kcal: 264, p: 27, c: 1.2, f: 17, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 }, priority: 2 },
  { id: 'gouda', label: 'Gouda', stems: ['goud'], kcal: 356, p: 25, c: 1, f: 27, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 } },
  { id: 'cedar', label: 'Čedar', stems: ['cedar', 'cheddar'], kcal: 403, p: 25, c: 1.3, f: 33, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 } },
  { id: 'mozzarella', label: 'Mozzarella', stems: ['mozzarel', 'mozarel'], kcal: 255, p: 18, c: 2.2, f: 19, fiber: 0, defaultGrams: 125, defaultUnitLabel: 'balení', units: { baleni: 125, ks: 125, platek: 30, porce: 60 } },
  { id: 'parmazan', label: 'Parmazán', stems: ['parmazan', 'parmesan', 'grana'], kcal: 420, p: 36, c: 0.5, f: 29, fiber: 0, defaultGrams: 20, defaultUnitLabel: 'porce', units: { lzice: 10, porce: 20 } },
  { id: 'hermelin_nakladany', label: 'Nakládaný hermelín', stems: ['nakladan hermelin', 'nakladan camembert'], kcal: 345, p: 15, c: 1, f: 31, fiber: 0, defaultGrams: 110, defaultUnitLabel: 'ks', units: { ks: 110, porce: 110 }, priority: 4 },
  { id: 'hermelin', label: 'Hermelín / Camembert', stems: ['hermelin', 'camembert'], kcal: 315, p: 19, c: 0.5, f: 26, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'ks', units: { ks: 100, porce: 100 } },
  { id: 'niva', label: 'Niva / modrý sýr', stems: ['niva', 'nivy', 'modry syr', 'gorgonzol'], kcal: 350, p: 20, c: 1, f: 29, fiber: 0, defaultGrams: 40, defaultUnitLabel: 'porce', units: { kousek: 30, porce: 40 }, priority: 2 },
  { id: 'korbacik', label: 'Korbačík / oštiepok', stems: ['korbacik', 'ostiepok', 'parenic'], kcal: 290, p: 24, c: 1.5, f: 21, fiber: 0, defaultGrams: 50, defaultUnitLabel: 'porce', units: { baleni: 100, sacek: 100, kousek: 12, porce: 50 }, priority: 3 },
  { id: 'tvaruzky', label: 'Olomoucké tvarůžky', stems: ['tvaruzk', 'syrecky'], kcal: 128, p: 28, c: 1.5, f: 0.6, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'balení', units: { baleni: 100, ks: 20 } },
  { id: 'feta', label: 'Feta / Balkánský sýr', stems: ['feta', 'balkan'], kcal: 264, p: 14, c: 4, f: 21, fiber: 0, defaultGrams: 60, defaultUnitLabel: 'porce', units: { porce: 60 } },
  { id: 'halloumi', label: 'Halloumi', stems: ['halloum', 'haloum'], kcal: 321, p: 21, c: 2, f: 25, fiber: 0, defaultGrams: 100, defaultUnitLabel: 'porce', units: { porce: 100, platek: 35 } },
  { id: 'syr', label: 'Tvrdý sýr', stems: ['syr', 'syrem', 'syra'], kcal: 330, p: 25, c: 1.2, f: 25, fiber: 0, defaultGrams: 30, defaultUnitLabel: 'plátek', units: { platek: 25, ks: 25 }, priority: 0 },

  // --- Maso, uzeniny, ryby, proteiny ---
  { id: 'susene_maso', label: 'Sušené maso (jerky)', stems: ['susene maso', 'suseneho mas', 'susenym mas', 'susenemu mas', 'susen maso', 'jerky', 'biltong'], kcal: 285, p: 52, c: 4, f: 5, fiber: 0, defaultGrams: 40, defaultUnitLabel: 'porce', units: { sacek: 50, baleni: 50, hrst: 25, hrstka: 15, kousek: 6, sousto: 5, platek: 8, porce: 40 }, priority: 4 },
  { id: 'kureci_prsa', label: 'Kuřecí prsa', stems: ['kureci prs', 'kurecich prs', 'kureci maso', 'kure', 'kureci'], kcal: 120, p: 24, c: 0, f: 2.2, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150, ks: 150, kousek: 35 }, priority: 2 },
  { id: 'kureci_stehna', label: 'Kuřecí stehna', stems: ['kureci stehn', 'stehynk'], kcal: 175, p: 20, c: 0, f: 10, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', units: { ks: 140, porce: 160 }, priority: 3 },
  { id: 'kridelka', label: 'Kuřecí křidélka', stems: ['kridelk', 'kridla'], kcal: 235, p: 19, c: 1, f: 17, fiber: 0, defaultGrams: 180, defaultUnitLabel: 'porce', units: { ks: 35, porce: 180 }, priority: 3 },
  { id: 'kruti', label: 'Krůtí prsa', stems: ['kruti', 'krut'], kcal: 115, p: 24, c: 0, f: 1.6, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150 }, priority: 2 },
  { id: 'hovezi_mlete', label: 'Mleté hovězí', stems: ['mlete hovez', 'hovezi mlet'], kcal: 215, p: 20, c: 0, f: 14.5, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'tatarak', label: 'Tatarák', stems: ['tatarak'], kcal: 155, p: 21, c: 1, f: 7.5, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150 }, priority: 3 },
  { id: 'hovezi', label: 'Hovězí maso / steak', stems: ['hovez', 'steak', 'biftek', 'rosten'], kcal: 185, p: 26, c: 0, f: 8.5, fiber: 0, defaultGrams: 180, defaultUnitLabel: 'porce', units: { porce: 180, ks: 180 }, priority: 2 },
  { id: 'veprova_panenka', label: 'Vepřová panenka', stems: ['veprova panenk', 'panenk'], kcal: 138, p: 23, c: 0, f: 4.5, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'veprove', label: 'Vepřové maso', stems: ['veprov', 'krkovic', 'kotlet'], kcal: 215, p: 21, c: 0, f: 14, fiber: 0, defaultGrams: 160, defaultUnitLabel: 'porce', priority: 1 },
  { id: 'sekana', label: 'Sekaná / karbanátek', stems: ['sekana', 'sekanou', 'sekane', 'karbanat'], kcal: 230, p: 14, c: 10, f: 15, fiber: 0.6, defaultGrams: 140, defaultUnitLabel: 'porce', units: { platek: 70, ks: 90, porce: 140 }, priority: 3 },
  { id: 'maso_obecne', label: 'Maso', stems: ['maso', 'masa', 'masem'], kcal: 175, p: 23, c: 0, f: 9, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'porce', units: { porce: 150, kousek: 35, platek: 40 }, priority: 0 },
  { id: 'sunka', label: 'Šunka nejvyšší jakosti', stems: ['sunk', 'prosciutt', 'prsut'], kcal: 112, p: 19.5, c: 1.2, f: 3, fiber: 0, defaultGrams: 40, defaultUnitLabel: '2 plátky', units: { platek: 20, ks: 20, porce: 40 }, priority: 2 },
  { id: 'pastika', label: 'Paštika', stems: ['pastik'], kcal: 305, p: 12, c: 2.5, f: 27, fiber: 0, defaultGrams: 40, defaultUnitLabel: 'porce', units: { lzice: 20, porce: 40, baleni: 100 }, priority: 2 },
  { id: 'utopenec', label: 'Utopenec', stems: ['utopenec', 'utopenc'], kcal: 265, p: 11, c: 4, f: 22, fiber: 0.5, defaultGrams: 150, defaultUnitLabel: 'ks', units: { ks: 150, porce: 150 }, priority: 3 },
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
  { id: 'bramborova_kase', label: 'Bramborová kaše', stems: ['bramborova kas', 'bramborovou kas', 'bramborove kas', 'bramborov kas', 'kase brambor'], kcal: 95, p: 2.2, c: 14.5, f: 3.2, fiber: 1.5, defaultGrams: 220, defaultUnitLabel: 'porce', units: { porce: 220, naberacka: 110, miska: 220 }, priority: 4 },
  { id: 'pecene_brambory', label: 'Pečené / americké brambory', stems: ['pecen brambor', 'americk brambor'], kcal: 135, p: 2.4, c: 21, f: 4.5, fiber: 2.3, defaultGrams: 200, defaultUnitLabel: 'porce', units: { porce: 200 }, priority: 3 },
  { id: 'brambory', label: 'Vařené brambory', stems: ['brambor'], kcal: 84, p: 2, c: 18.5, f: 0.1, fiber: 2, defaultGrams: 220, defaultUnitLabel: 'porce', units: { porce: 220, ks: 80 }, priority: 2 },
  { id: 'hranolky', label: 'Hranolky', stems: ['hranolk'], kcal: 295, p: 3.5, c: 39, f: 14, fiber: 3.5, defaultGrams: 160, defaultUnitLabel: 'porce', units: { porce: 160 }, priority: 3 },
  { id: 'krokety', label: 'Krokety', stems: ['kroket'], kcal: 225, p: 3.2, c: 29, f: 10.5, fiber: 2, defaultGrams: 160, defaultUnitLabel: 'porce', units: { porce: 160, ks: 25 }, priority: 3 },
  { id: 'bataty', label: 'Batáty', stems: ['batat'], kcal: 90, p: 1.6, c: 21, f: 0.1, fiber: 3, defaultGrams: 200, defaultUnitLabel: 'porce', priority: 2 },
  { id: 'testoviny', label: 'Vařené těstoviny', stems: ['testovin', 'spaget', 'penne', 'fusilli', 'makaron', 'tagliatelle', 'nudl'], kcal: 148, p: 5.5, c: 29, f: 0.9, fiber: 1.6, defaultGrams: 200, defaultUnitLabel: 'porce', units: { porce: 200, miska: 220, talir: 260 }, priority: 2 },
  { id: 'gnocchi', label: 'Gnocchi / noky', stems: ['gnocchi', 'noky'], kcal: 165, p: 4, c: 33, f: 1.5, fiber: 1.8, defaultGrams: 200, defaultUnitLabel: 'porce' },
  { id: 'kuskus', label: 'Kuskus', stems: ['kuskus', 'couscous'], kcal: 112, p: 3.8, c: 23, f: 0.2, fiber: 1.4, defaultGrams: 180, defaultUnitLabel: 'porce' },
  { id: 'bulgur', label: 'Bulgur', stems: ['bulgur'], kcal: 105, p: 3.5, c: 22, f: 0.3, fiber: 4, defaultGrams: 180, defaultUnitLabel: 'porce' },
  { id: 'pohanka', label: 'Pohanka / jáhly', stems: ['pohank', 'jahly', 'jahlov'], kcal: 112, p: 3.8, c: 22, f: 0.8, fiber: 2.8, defaultGrams: 180, defaultUnitLabel: 'porce', units: { porce: 180, miska: 200 }, priority: 2 },
  { id: 'quinoa', label: 'Quinoa', stems: ['quino', 'kinoa'], kcal: 120, p: 4.4, c: 21, f: 1.9, fiber: 2.8, defaultGrams: 180, defaultUnitLabel: 'porce' },
  { id: 'knedliky', label: 'Knedlíky', stems: ['knedlik', 'knedl'], kcal: 215, p: 6.5, c: 42, f: 1.8, fiber: 1.8, defaultGrams: 40, defaultUnitLabel: 'plátek', units: { knedlik: 40, platek: 40, ks: 40, porce: 160 }, priority: 2 },
  { id: 'cocka', label: 'Vařená čočka', stems: ['cocka', 'cocky', 'cocku'], kcal: 116, p: 9, c: 20, f: 0.4, fiber: 7.9, defaultGrams: 200, defaultUnitLabel: 'porce', units: { porce: 200, miska: 200 } },
  { id: 'cizrna', label: 'Cizrna', stems: ['cizrn'], kcal: 164, p: 8.9, c: 27, f: 2.6, fiber: 7.6, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'fazole', label: 'Fazole', stems: ['fazol'], kcal: 127, p: 8.7, c: 22, f: 0.5, fiber: 6.4, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'tortila', label: 'Tortilla', stems: ['tortil', 'wrap'], kcal: 295, p: 8, c: 49, f: 7, fiber: 3, defaultGrams: 62, defaultUnitLabel: 'ks', units: { ks: 62, platek: 62 } },

  // --- Hotová česká a oblíbená jídla ---
  { id: 'kureci_vyvar', label: 'Kuřecí vývar', stems: ['vyvar', 'polevk', 'cesneck', 'zeleninov polevk'], kcal: 38, p: 2.8, c: 3.5, f: 1.3, fiber: 0.4, defaultGrams: 300, defaultUnitLabel: 'porce', units: { porce: 300, miska: 300, talir: 320, naberacka: 120 }, priority: 3 },
  { id: 'kulajda', label: 'Kulajda', stems: ['kulajd', 'bramborack'], kcal: 88, p: 2.8, c: 8.5, f: 4.5, fiber: 1.2, defaultGrams: 300, defaultUnitLabel: 'porce', units: { porce: 300, talir: 320, naberacka: 120 }, priority: 3 },
  { id: 'gulas', label: 'Hovězí guláš', stems: ['gulas'], kcal: 145, p: 11.5, c: 6.5, f: 8, fiber: 0.8, defaultGrams: 260, defaultUnitLabel: 'porce', units: { porce: 260 }, priority: 3 },
  { id: 'svickova', label: 'Svíčková na smetaně', stems: ['svickov'], kcal: 165, p: 10.5, c: 7, f: 10.5, fiber: 1, defaultGrams: 280, defaultUnitLabel: 'porce', units: { porce: 280 }, priority: 3 },
  { id: 'koprovka', label: 'Koprová omáčka', stems: ['koprovk', 'koprov'], kcal: 125, p: 5, c: 8, f: 8, fiber: 0.5, defaultGrams: 260, defaultUnitLabel: 'porce', units: { porce: 260 }, priority: 3 },
  { id: 'segedin', label: 'Segedínský guláš', stems: ['segedin'], kcal: 155, p: 9.5, c: 7, f: 10, fiber: 1.4, defaultGrams: 280, defaultUnitLabel: 'porce', units: { porce: 280 }, priority: 4 },
  { id: 'knedlo_vepro_zelo', label: 'Knedlo vepřo zelo', stems: ['knedlo vepro', 'vepro knedlo'], kcal: 185, p: 11, c: 17, f: 8.5, fiber: 1.6, defaultGrams: 380, defaultUnitLabel: 'porce', units: { porce: 380 }, priority: 4 },
  { id: 'bramborak', label: 'Bramborák', stems: ['bramborak', 'cmund'], kcal: 235, p: 4.5, c: 26, f: 12.5, fiber: 2, defaultGrams: 130, defaultUnitLabel: 'ks', units: { ks: 130, porce: 260 }, priority: 3 },
  { id: 'halusky', label: 'Halušky s brynzou', stems: ['halusk'], kcal: 215, p: 7.5, c: 27, f: 8.5, fiber: 1.5, defaultGrams: 300, defaultUnitLabel: 'porce', units: { porce: 300 }, priority: 3 },
  { id: 'ovocne_knedliky', label: 'Ovocné knedlíky', stems: ['ovocn knedlik', 'sveskov knedlik', 'jahodov knedlik', 'merunkov knedlik'], kcal: 185, p: 5, c: 32, f: 4, fiber: 1.8, defaultGrams: 260, defaultUnitLabel: 'porce', units: { ks: 65, porce: 260 }, priority: 4 },
  { id: 'buchticky_sodo', label: 'Buchtičky se šodó', stems: ['buchtick', 'sodo'], kcal: 210, p: 5.5, c: 34, f: 5.5, fiber: 1.2, defaultGrams: 280, defaultUnitLabel: 'porce', units: { porce: 280 }, priority: 3 },
  { id: 'langos', label: 'Langoš', stems: ['langos'], kcal: 295, p: 7.5, c: 34, f: 14, fiber: 1.8, defaultGrams: 220, defaultUnitLabel: 'ks', units: { ks: 220, porce: 220 }, priority: 3 },
  { id: 'rizek', label: 'Smažený řízek', stems: ['rizek', 'rizku', 'rizky'], kcal: 265, p: 18.5, c: 15, f: 14.5, fiber: 0.8, defaultGrams: 160, defaultUnitLabel: 'ks', units: { ks: 160, porce: 160 }, priority: 3 },
  { id: 'smazeny_kvetak', label: 'Smažený květák', stems: ['smazen kvetak'], kcal: 185, p: 5.5, c: 18, f: 10, fiber: 2.2, defaultGrams: 200, defaultUnitLabel: 'porce', units: { porce: 200 }, priority: 4 },
  { id: 'kure_na_paprice', label: 'Kuře na paprice', stems: ['kure na papric', 'paprice'], kcal: 138, p: 11, c: 5.5, f: 8, fiber: 0.6, defaultGrams: 260, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'rajska', label: 'Rajská omáčka s hovězím', stems: ['rajsk'], kcal: 112, p: 8, c: 9.5, f: 4.5, fiber: 0.9, defaultGrams: 270, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'rizoto', label: 'Rizoto', stems: ['rizot'], kcal: 155, p: 8.5, c: 20, f: 4.5, fiber: 1.5, defaultGrams: 300, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'bolognese', label: 'Špagety Bolognese', stems: ['bolognes', 'bolon'], kcal: 162, p: 9.5, c: 18, f: 5.8, fiber: 1.5, defaultGrams: 340, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'carbonara', label: 'Špagety Carbonara', stems: ['carbonar'], kcal: 218, p: 9, c: 22, f: 10.5, fiber: 1, defaultGrams: 320, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'smazeny_syr', label: 'Smažený sýr', stems: ['smazeny syr', 'smazak'], kcal: 330, p: 17, c: 18, f: 21, fiber: 0.9, defaultGrams: 130, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'pizza', label: 'Pizza', stems: ['pizz'], kcal: 266, p: 11, c: 32, f: 10.5, fiber: 2, defaultGrams: 350, defaultUnitLabel: 'porce', units: { platek: 95, kousek: 95, ks: 400, porce: 350 }, priority: 3 },
  { id: 'burger', label: 'Burger', stems: ['burger', 'hamburger', 'cheeseburger'], kcal: 255, p: 13.5, c: 23, f: 12, fiber: 1.5, defaultGrams: 260, defaultUnitLabel: 'ks', units: { ks: 260, porce: 260 }, priority: 3 },
  { id: 'sendvic', label: 'Sendvič / panini', stems: ['sendvic', 'panini', 'zapecen toust'], kcal: 260, p: 12, c: 27, f: 11, fiber: 2, defaultGrams: 180, defaultUnitLabel: 'ks', units: { ks: 180, porce: 180 }, priority: 3 },
  { id: 'hotdog', label: 'Hot dog', stems: ['hotdog', 'hot dog', 'parek v rohlik'], kcal: 275, p: 10.5, c: 26, f: 14, fiber: 1.2, defaultGrams: 135, defaultUnitLabel: 'ks', units: { ks: 135 }, priority: 3 },
  { id: 'burrito', label: 'Burrito / tacos', stems: ['burrit', 'tacos', 'taco', 'quesadill'], kcal: 215, p: 10.5, c: 24, f: 8.5, fiber: 3, defaultGrams: 300, defaultUnitLabel: 'porce', units: { ks: 180, porce: 300 }, priority: 3 },
  { id: 'kebab', label: 'Kebab / durum', stems: ['kebab', 'durum', 'gyros'], kcal: 215, p: 12.5, c: 20, f: 9.5, fiber: 2.2, defaultGrams: 320, defaultUnitLabel: 'porce', units: { ks: 320, porce: 320 }, priority: 3 },
  { id: 'bramborovy_salat', label: 'Bramborový salát', stems: ['bramborov salat'], kcal: 165, p: 2.5, c: 14, f: 11, fiber: 1.8, defaultGrams: 220, defaultUnitLabel: 'porce', units: { porce: 220, miska: 220, lzice: 30 }, priority: 4 },
  { id: 'testovinovy_salat', label: 'Těstovinový salát', stems: ['testovinov salat'], kcal: 155, p: 6, c: 18, f: 6.5, fiber: 1.6, defaultGrams: 250, defaultUnitLabel: 'porce', units: { porce: 250, miska: 250 }, priority: 4 },
  { id: 'caesar', label: 'Caesar salát s kuřetem', stems: ['caesar', 'cezar'], kcal: 155, p: 11, c: 6, f: 9.5, fiber: 1.8, defaultGrams: 290, defaultUnitLabel: 'porce', priority: 3 },
  { id: 'poke', label: 'Poke bowl', stems: ['poke'], kcal: 155, p: 9, c: 20, f: 4.5, fiber: 2, defaultGrams: 380, defaultUnitLabel: 'miska', units: { miska: 380, porce: 380 }, priority: 3 },
  { id: 'pho', label: 'Pho Bo', stems: ['pho'], kcal: 68, p: 5.5, c: 8.5, f: 1.3, fiber: 0.5, defaultGrams: 550, defaultUnitLabel: 'miska', units: { miska: 550, porce: 550 }, priority: 3 },
  { id: 'ramen', label: 'Ramen', stems: ['ramen'], kcal: 105, p: 5.5, c: 13, f: 3.5, fiber: 1, defaultGrams: 500, defaultUnitLabel: 'miska', units: { miska: 500, porce: 500 }, priority: 3 },
  { id: 'pad_thai', label: 'Pad Thai', stems: ['pad thai', 'padthai'], kcal: 175, p: 7.5, c: 22, f: 6.5, fiber: 1.5, defaultGrams: 320, defaultUnitLabel: 'porce', units: { porce: 320 }, priority: 3 },
  { id: 'kari', label: 'Kari', stems: ['kari', 'curry'], kcal: 135, p: 7.5, c: 9, f: 7.5, fiber: 1.8, defaultGrams: 280, defaultUnitLabel: 'porce', units: { porce: 280 }, priority: 2 },
  { id: 'bun_bo', label: 'Bun Bo Nam Bo', stems: ['bun bo', 'bunbo'], kcal: 135, p: 8, c: 17, f: 3.5, fiber: 1.5, defaultGrams: 420, defaultUnitLabel: 'miska', units: { miska: 420, porce: 420 }, priority: 4 },
  { id: 'gyoza', label: 'Gyoza knedlíčky', stems: ['gyoz'], kcal: 210, p: 8, c: 26, f: 8, fiber: 1.5, defaultGrams: 150, defaultUnitLabel: 'porce', units: { ks: 25, porce: 150 }, priority: 3 },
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
  { id: 'grep', label: 'Grapefruit / pomelo', stems: ['grep', 'grapefruit', 'pomel'], kcal: 42, p: 0.8, c: 10.7, f: 0.1, fiber: 1.6, defaultGrams: 200, defaultUnitLabel: 'ks', units: { ks: 200, pulek: 100 } },
  { id: 'boruvky', label: 'Borůvky', stems: ['boruvk'], kcal: 57, p: 0.7, c: 14.5, f: 0.3, fiber: 2.4, defaultGrams: 80, defaultUnitLabel: 'hrst', units: { hrst: 60, hrstka: 30, miska: 100, baleni: 125 } },
  { id: 'jahody', label: 'Jahody', stems: ['jahod'], kcal: 32, p: 0.7, c: 7.7, f: 0.3, fiber: 2, defaultGrams: 120, defaultUnitLabel: 'porce', units: { hrst: 70, hrstka: 35, miska: 150, ks: 18 } },
  { id: 'maliny', label: 'Maliny', stems: ['malin'], kcal: 52, p: 1.2, c: 12, f: 0.7, fiber: 6.5, defaultGrams: 80, defaultUnitLabel: 'hrst', units: { hrst: 60, hrstka: 30, baleni: 125 } },
  { id: 'tresne', label: 'Třešně / višně', stems: ['tresn', 'visn'], kcal: 63, p: 1.1, c: 16, f: 0.2, fiber: 2.1, defaultGrams: 120, defaultUnitLabel: 'porce', units: { hrst: 80, hrstka: 40, miska: 150 } },
  { id: 'svestky', label: 'Švestky / meruňky', stems: ['svestk', 'merunk'], kcal: 46, p: 0.8, c: 11.4, f: 0.3, fiber: 1.5, defaultGrams: 100, defaultUnitLabel: 'porce', units: { ks: 45, porce: 100 } },
  { id: 'ananas', label: 'Ananas / mango', stems: ['ananas', 'mang'], kcal: 56, p: 0.7, c: 14, f: 0.2, fiber: 1.5, defaultGrams: 150, defaultUnitLabel: 'porce', units: { platek: 60, porce: 150 } },
  { id: 'hrozny', label: 'Hroznové víno', stems: ['hrozn'], kcal: 69, p: 0.7, c: 18, f: 0.2, fiber: 0.9, defaultGrams: 120, defaultUnitLabel: 'porce', units: { hrst: 80, hrstka: 40, miska: 150 } },
  { id: 'meloun', label: 'Meloun', stems: ['meloun'], kcal: 30, p: 0.6, c: 7.6, f: 0.2, fiber: 0.4, defaultGrams: 250, defaultUnitLabel: 'porce' },
  { id: 'kiwi', label: 'Kiwi', stems: ['kiwi'], kcal: 61, p: 1.1, c: 15, f: 0.5, fiber: 3, defaultGrams: 75, defaultUnitLabel: 'ks', units: { ks: 75 } },
  { id: 'avokado', label: 'Avokádo', stems: ['avokad'], kcal: 160, p: 2, c: 8.5, f: 14.7, fiber: 6.7, defaultGrams: 75, defaultUnitLabel: '½ ks', units: { ks: 150, pulek: 75, porce: 75 }, priority: 2 },
  { id: 'broskev', label: 'Broskev / nektarinka', stems: ['broskev', 'nektarink'], kcal: 42, p: 0.9, c: 10, f: 0.3, fiber: 1.5, defaultGrams: 140, defaultUnitLabel: 'ks', units: { ks: 140 } },
  { id: 'susene_ovoce', label: 'Sušené ovoce', stems: ['susen ovoc', 'susen merunk', 'susen svestk', 'susen jablk', 'brusink'], kcal: 295, p: 2.5, c: 74, f: 0.5, fiber: 7, defaultGrams: 35, defaultUnitLabel: 'hrst', units: { hrst: 35, hrstka: 18, kousek: 10, porce: 35 }, priority: 3 },
  { id: 'datle', label: 'Datle / rozinky', stems: ['datl', 'rozink'], kcal: 282, p: 2.2, c: 75, f: 0.3, fiber: 7, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { ks: 12, hrst: 30, hrstka: 15 } },

  // --- Zelenina ---
  { id: 'kysela_okurka', label: 'Kyselá okurka', stems: ['kysel okurk', 'nakladan okurk', 'okureck'], kcal: 18, p: 0.6, c: 3.5, f: 0.2, fiber: 1.2, defaultGrams: 40, defaultUnitLabel: 'ks', units: { ks: 40, porce: 80 }, priority: 3 },
  { id: 'olivy', label: 'Olivy', stems: ['oliv'], kcal: 145, p: 1, c: 3.8, f: 14, fiber: 3, defaultGrams: 30, defaultUnitLabel: 'porce', units: { hrst: 35, ks: 4, porce: 30 }, priority: 2 },
  { id: 'okurka', label: 'Okurka', stems: ['okurk'], kcal: 15, p: 0.7, c: 3.6, f: 0.1, fiber: 0.5, defaultGrams: 100, defaultUnitLabel: 'porce', units: { ks: 300, platek: 15, porce: 100 } },
  { id: 'rajce', label: 'Rajčata', stems: ['rajc', 'cherry'], kcal: 18, p: 0.9, c: 3.9, f: 0.2, fiber: 1.2, defaultGrams: 120, defaultUnitLabel: 'porce', units: { ks: 100, hrst: 90, hrstka: 45, porce: 120 } },
  { id: 'paprika', label: 'Paprika', stems: ['paprik'], kcal: 31, p: 1, c: 6, f: 0.3, fiber: 2.1, defaultGrams: 120, defaultUnitLabel: 'ks', units: { ks: 120, porce: 100 } },
  { id: 'mrkev', label: 'Mrkev', stems: ['mrk'], kcal: 41, p: 0.9, c: 9.6, f: 0.2, fiber: 2.8, defaultGrams: 80, defaultUnitLabel: 'ks', units: { ks: 80 } },
  { id: 'redkvicky', label: 'Ředkvičky', stems: ['redkvick', 'redkev'], kcal: 16, p: 0.7, c: 3.4, f: 0.1, fiber: 1.6, defaultGrams: 60, defaultUnitLabel: 'porce', units: { ks: 15, porce: 60 } },
  { id: 'kvetak', label: 'Květák', stems: ['kvetak'], kcal: 25, p: 1.9, c: 5, f: 0.3, fiber: 2, defaultGrams: 150, defaultUnitLabel: 'porce', priority: 2 },
  { id: 'repa', label: 'Červená řepa', stems: ['repa', 'repy', 'repu'], kcal: 43, p: 1.6, c: 9.6, f: 0.2, fiber: 2.8, defaultGrams: 120, defaultUnitLabel: 'porce' },
  { id: 'brokolice', label: 'Brokolice', stems: ['brokolic'], kcal: 34, p: 2.8, c: 6.6, f: 0.4, fiber: 2.6, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'spenat', label: 'Špenát', stems: ['spenat'], kcal: 23, p: 2.9, c: 3.6, f: 0.4, fiber: 2.2, defaultGrams: 80, defaultUnitLabel: 'porce', units: { hrst: 30, hrstka: 15 } },
  { id: 'cuketa', label: 'Cuketa', stems: ['cuket'], kcal: 17, p: 1.2, c: 3.1, f: 0.3, fiber: 1, defaultGrams: 150, defaultUnitLabel: 'porce' },
  { id: 'zeli', label: 'Zelí', stems: ['zeli'], kcal: 25, p: 1.3, c: 5.8, f: 0.1, fiber: 2.5, defaultGrams: 120, defaultUnitLabel: 'porce' },
  { id: 'kukurice', label: 'Kukuřice', stems: ['kukuric'], kcal: 86, p: 3.2, c: 19, f: 1.2, fiber: 2.7, defaultGrams: 80, defaultUnitLabel: 'porce', units: { lzice: 20 } },
  { id: 'hrasek', label: 'Hrášek', stems: ['hrasek', 'hrasku'], kcal: 81, p: 5.4, c: 14.5, f: 0.4, fiber: 5.7, defaultGrams: 80, defaultUnitLabel: 'porce' },
  { id: 'zelenina', label: 'Zelenina (mix)', stems: ['zelenin'], kcal: 28, p: 1.3, c: 5, f: 0.2, fiber: 2.2, defaultGrams: 150, defaultUnitLabel: 'porce', priority: 0 },
  { id: 'houby', label: 'Žampiony / houby', stems: ['zampion', 'houb'], kcal: 22, p: 3.1, c: 3.3, f: 0.3, fiber: 1, defaultGrams: 100, defaultUnitLabel: 'porce' },
  { id: 'cibule', label: 'Cibule', stems: ['cibul'], kcal: 40, p: 1.1, c: 9.3, f: 0.1, fiber: 1.7, defaultGrams: 60, defaultUnitLabel: 'ks', units: { ks: 60 } },
  { id: 'cesnek', label: 'Česnek', stems: ['cesnek'], kcal: 149, p: 6.4, c: 33, f: 0.5, fiber: 2.1, defaultGrams: 6, defaultUnitLabel: 'stroužek', units: { strouzek: 6, ks: 6 } },

  // --- Tuky, ořechy, semínka, snacky, sladkosti ---
  { id: 'olivovy_olej', label: 'Olivový olej', stems: ['olivov olej', 'olej'], kcal: 884, p: 0, c: 0, f: 100, fiber: 0, defaultGrams: 10, defaultUnitLabel: 'lžíce', units: { lzice: 10, lzicka: 5 } },
  { id: 'pesto', label: 'Pesto', stems: ['pesto', 'pesta'], kcal: 460, p: 4.5, c: 6, f: 46, fiber: 2, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 8 }, priority: 2 },
  { id: 'guacamole', label: 'Guacamole', stems: ['guacamol'], kcal: 160, p: 2, c: 8, f: 14, fiber: 5, defaultGrams: 50, defaultUnitLabel: 'porce', units: { lzice: 20, porce: 50 }, priority: 2 },
  { id: 'arasidove_maslo', label: 'Arašídové máslo', stems: ['arasidov masl', 'burakov masl', 'orechov masl'], kcal: 598, p: 25, c: 16, f: 50, fiber: 8, defaultGrams: 18, defaultUnitLabel: 'lžíce', units: { lzice: 18, lzicka: 8 }, priority: 3 },
  { id: 'mandle', label: 'Mandle', stems: ['mandl'], kcal: 579, p: 21, c: 22, f: 50, fiber: 12.5, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15, ks: 1.2 } },
  { id: 'arasidy', label: 'Arašídy / buráky', stems: ['arasid', 'burak'], kcal: 567, p: 26, c: 16, f: 49, fiber: 8.5, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15, sacek: 100 }, priority: 2 },
  { id: 'liskove_orechy', label: 'Lískové ořechy', stems: ['liskov'], kcal: 628, p: 15, c: 17, f: 61, fiber: 9.7, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15 }, priority: 2 },
  { id: 'vlasske_orechy', label: 'Vlašské ořechy', stems: ['vlassk', 'orech'], kcal: 654, p: 15, c: 14, f: 65, fiber: 6.7, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15 }, priority: 1 },
  { id: 'kesu', label: 'Kešu ořechy', stems: ['kesu', 'cashew'], kcal: 553, p: 18, c: 30, f: 44, fiber: 3.3, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15 } },
  { id: 'pistacie', label: 'Pistácie', stems: ['pistaci'], kcal: 562, p: 20, c: 28, f: 45, fiber: 10, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15 } },
  { id: 'orisky_mix', label: 'Oříšky (mix)', stems: ['orisk'], kcal: 605, p: 18, c: 18, f: 52, fiber: 8, defaultGrams: 30, defaultUnitLabel: 'hrst', units: { hrst: 30, hrstka: 15, sacek: 100 }, priority: 1 },
  { id: 'seminka', label: 'Semínka (chia / dýňová)', stems: ['chia', 'dynov semink', 'slunecnic', 'lnen', 'semink'], kcal: 540, p: 22, c: 20, f: 42, fiber: 14, defaultGrams: 15, defaultUnitLabel: 'lžíce', units: { lzice: 15, lzicka: 6, hrst: 25, hrstka: 12 } },
  { id: 'chipsy', label: 'Chipsy / brambůrky', stems: ['chips', 'cips', 'bramburk', 'nachos'], kcal: 535, p: 6.5, c: 52, f: 33, fiber: 4, defaultGrams: 40, defaultUnitLabel: 'porce', units: { hrst: 20, hrstka: 10, miska: 45, sacek: 75, baleni: 75, porce: 40 }, priority: 2 },
  { id: 'tycinky_slane', label: 'Slané tyčinky / krekry', stems: ['slan tycink', 'krekry', 'krekr', 'preclik', 'tycink'], kcal: 420, p: 10, c: 70, f: 11, fiber: 3, defaultGrams: 35, defaultUnitLabel: 'porce', units: { sacek: 45, hrst: 20, hrstka: 10, ks: 4, porce: 35 }, priority: 1 },
  { id: 'popcorn', label: 'Popcorn', stems: ['popcorn'], kcal: 390, p: 11, c: 63, f: 11, fiber: 11, defaultGrams: 45, defaultUnitLabel: 'miska', units: { miska: 45, sacek: 90, hrst: 12, hrstka: 6 }, priority: 2 },
  { id: 'musli_tycinka', label: 'Müsli / cereální tyčinka', stems: ['musli tycink', 'cerealni tycink', 'flapjack', 'corny'], kcal: 430, p: 7, c: 62, f: 16, fiber: 4.5, defaultGrams: 40, defaultUnitLabel: 'ks', units: { ks: 40, tycinka: 40 }, priority: 3 },
  { id: 'horka_cokolada', label: 'Hořká čokoláda', stems: ['horka cokolad', 'horke cokolad', 'horkou cokolad', 'tmava cokolad', 'tmave cokolad', 'tmavou cokolad'], kcal: 580, p: 7.8, c: 35, f: 42, fiber: 10, defaultGrams: 20, defaultUnitLabel: 'porce', units: { ks: 5, kosticka: 5, platek: 5, kousek: 5, porce: 20 }, priority: 3 },
  { id: 'cokolada', label: 'Čokoláda', stems: ['cokolad'], kcal: 535, p: 7, c: 57, f: 30, fiber: 3.5, defaultGrams: 25, defaultUnitLabel: 'porce', units: { ks: 6, kosticka: 6, kousek: 6, porce: 25 }, priority: 1 },
  { id: 'susenky', label: 'Sušenky / oplatky', stems: ['susenk', 'oplatk', 'tatrank', 'horalk', 'fidork'], kcal: 485, p: 6.5, c: 64, f: 22, fiber: 2.5, defaultGrams: 40, defaultUnitLabel: 'porce', units: { ks: 40, kousek: 12, porce: 40 } },
  { id: 'zmrzlina', label: 'Zmrzlina', stems: ['zmrzlin', 'nanuk'], kcal: 210, p: 3.5, c: 24, f: 11, fiber: 0.5, defaultGrams: 90, defaultUnitLabel: 'porce', units: { ks: 75, kopecek: 55, porce: 90 } },
  { id: 'majoneza', label: 'Majonéza / tatarka', stems: ['majonez', 'tatark'], kcal: 620, p: 1, c: 4, f: 66, fiber: 0, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 8 } },
  { id: 'kecup', label: 'Kečup', stems: ['kecup'], kcal: 102, p: 1.5, c: 23, f: 0.2, fiber: 0.3, defaultGrams: 20, defaultUnitLabel: 'lžíce', units: { lzice: 20, lzicka: 8 } },
  { id: 'horcice', label: 'Hořčice', stems: ['horcic'], kcal: 95, p: 4.5, c: 8, f: 5, fiber: 3, defaultGrams: 15, defaultUnitLabel: 'lžíce', units: { lzice: 15, lzicka: 6 } },
  { id: 'sojova_omacka', label: 'Sójová omáčka', stems: ['sojov omack', 'sojovk'], kcal: 60, p: 8, c: 5, f: 0.1, fiber: 0, defaultGrams: 15, defaultUnitLabel: 'lžíce', units: { lzice: 15, lzicka: 5, ml: 1 }, priority: 2 },
  { id: 'kreatin', label: 'Kreatin', stems: ['kreatin', 'creatin'], kcal: 0, p: 0, c: 0, f: 0, fiber: 0, defaultGrams: 5, defaultUnitLabel: 'odměrka', units: { odmerka: 5, lzicka: 5 }, priority: 2 },

  // --- Nápoje ---
  { id: 'cappuccino', label: 'Cappuccino', stems: ['cappuccin', 'kapucin'], kcal: 42, p: 2.2, c: 3.3, f: 2.2, fiber: 0, defaultGrams: 180, defaultUnitLabel: 'hrnek', units: { hrnek: 180, sklenice: 180, ks: 180 }, priority: 3 },
  { id: 'latte', label: 'Caffè latte', stems: ['latte', 'lateck'], kcal: 46, p: 2.6, c: 3.9, f: 2.2, fiber: 0, defaultGrams: 280, defaultUnitLabel: 'hrnek', units: { hrnek: 280, sklenice: 280, ks: 280 }, priority: 3 },
  { id: 'kakao', label: 'Kakao / horká čokoláda', stems: ['kakao', 'granko'], kcal: 82, p: 3.5, c: 12, f: 2.2, fiber: 0.8, defaultGrams: 250, defaultUnitLabel: 'hrnek', units: { hrnek: 250, sklenice: 250, ml: 1 }, priority: 2 },
  { id: 'kava', label: 'Káva / espresso', stems: ['kava', 'kavy', 'kavu', 'espress', 'turk', 'amerik'], kcal: 3, p: 0.2, c: 0.2, f: 0, fiber: 0, defaultGrams: 150, defaultUnitLabel: 'hrnek', units: { hrnek: 150, ks: 60 }, priority: 1 },
  { id: 'ledovy_caj', label: 'Ledový čaj', stems: ['ledovy caj', 'ledoveho caj', 'ledov caj', 'icetea', 'ice tea'], kcal: 30, p: 0, c: 7.4, f: 0, fiber: 0, defaultGrams: 330, defaultUnitLabel: 'sklenice', units: { sklenice: 300, plechovka: 330, ml: 1 }, priority: 3 },
  { id: 'caj', label: 'Čaj', stems: ['caj', 'caje', 'cajem', 'caji'], kcal: 1, p: 0, c: 0.2, f: 0, fiber: 0, defaultGrams: 250, defaultUnitLabel: 'hrnek', units: { hrnek: 250, sklenice: 250, ml: 1 }, priority: 1 },
  { id: 'energetak', label: 'Energetický nápoj', stems: ['energetak', 'red bull', 'redbull', 'monster', 'energy drink'], kcal: 45, p: 0, c: 11, f: 0, fiber: 0, defaultGrams: 250, defaultUnitLabel: 'plechovka', units: { plechovka: 250, ml: 1 }, priority: 3 },
  { id: 'limonada', label: 'Limonáda', stems: ['limonad', 'fanta', 'sprite', 'tonic'], kcal: 40, p: 0, c: 10, f: 0, fiber: 0, defaultGrams: 330, defaultUnitLabel: 'sklenice', units: { sklenice: 300, plechovka: 330, ml: 1 }, priority: 2 },
  { id: 'pivo_nealko', label: 'Nealkoholické pivo', stems: ['nealko piv', 'birell', 'nealkoholick piv'], kcal: 24, p: 0.4, c: 5.2, f: 0, fiber: 0, defaultGrams: 500, defaultUnitLabel: 'půllitr', units: { sklenice: 500, ml: 1, ks: 500 }, priority: 3 },
  { id: 'pivo', label: 'Pivo 12° / ležák', stems: ['pivo', 'piva', 'pivu', 'pivko', 'plzen', 'lezak'], kcal: 46, p: 0.5, c: 3.7, f: 0, fiber: 0, defaultGrams: 500, defaultUnitLabel: 'půllitr', units: { sklenice: 500, ks: 500, ml: 1 }, priority: 2 },
  { id: 'cider', label: 'Cider', stems: ['cider'], kcal: 48, p: 0, c: 6.5, f: 0, fiber: 0, defaultGrams: 330, defaultUnitLabel: 'lahev', units: { sklenice: 330, plechovka: 330, ml: 1 }, priority: 2 },
  { id: 'vino', label: 'Víno', stems: ['vino', 'vina'], kcal: 78, p: 0.1, c: 2.6, f: 0, fiber: 0, defaultGrams: 175, defaultUnitLabel: 'sklenice', units: { sklenice: 175, ml: 1 }, priority: 2 },
  { id: 'panak_alkohol', label: 'Panák (destilát)', stems: ['panak', 'slivovic', 'rum', 'rumu', 'rumem', 'vodk', 'whisk', 'becherov'], kcal: 225, p: 0, c: 1, f: 0, fiber: 0, defaultGrams: 40, defaultUnitLabel: 'panák', units: { panak: 40, ks: 40, ml: 1 }, priority: 2 },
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
  const cleaned = stripDiacritics(raw).trim().replace(',', '.');
  if (cleaned === 'pul' || cleaned === 'pulka' || cleaned === 'pulku' || cleaned === 'pulky' || cleaned === 'polovina' || cleaned === '1/2') {
    return 0.5;
  }
  if (cleaned === 'ctvrt' || cleaned === 'ctvrtka' || cleaned === 'ctvrtku' || cleaned === '1/4') return 0.25;
  if (cleaned === 'tretina' || cleaned === 'tretinu' || cleaned === '1/3') return 0.33;
  if (cleaned === 'dve tretiny' || cleaned === '2/3') return 0.67;
  if (cleaned === 'tri ctvrte' || cleaned === '3/4') return 0.75;
  if (cleaned === 'jeden' || cleaned === 'jedna' || cleaned === 'jedno' || cleaned === 'jednu') return 1;
  if (cleaned === 'dva' || cleaned === 'dve') return 2;
  if (cleaned === 'par') return 2.5;
  if (cleaned === 'tri') return 3;
  if (cleaned === 'nekolik') return 3.5;
  if (cleaned === 'ctyri') return 4;
  if (cleaned === 'pet') return 5;
  if (cleaned === 'sest') return 6;
  if (cleaned === 'sedm') return 7;
  if (cleaned === 'osm') return 8;
  if (cleaned === 'devet') return 9;
  if (cleaned === 'deset') return 10;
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
  if (t.startsWith('kousick') || t.startsWith('kousek') || t.startsWith('kousk')) return 'kousek';
  if (t.startsWith('kostick') || t.startsWith('kosticek') || t.startsWith('kostk')) return 'kosticka';
  if (t.startsWith('soust')) return 'sousto';
  if (t.startsWith('hrstk') || t.startsWith('hrstek')) return 'hrstka';
  if (t.startsWith('hrst')) return 'hrst';
  if (t.startsWith('sack') || t.startsWith('sacek') || t.startsWith('pytlik')) return 'sacek';
  if (t.startsWith('tycink') || t.startsWith('tycinek')) return 'tycinka';
  if (t.startsWith('kopeck') || t.startsWith('kopecek')) return 'kopecek';
  if (t.startsWith('naberac') || t.startsWith('naberec')) return 'naberacka';
  if (t.startsWith('talir')) return 'talir';
  if (t.startsWith('panak')) return 'panak';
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
  if (t.startsWith('plechov')) return 'plechovka';
  if (t.startsWith('balen') || t.startsWith('vanick')) return 'baleni';
  if (t.startsWith('knedl')) return 'knedlik';
  if (t.startsWith('strouz')) return 'strouzek';
  if (t.startsWith('rohlik')) return 'rohlik';
  return null;
}

function getUnitGramsFallback(food: FoodDef, unit: UnitKey): number {
  const explicit = food.units?.[unit];
  if (explicit !== undefined) return explicit;
  switch (unit) {
    case 'kousek':
      return Math.max(8, Math.round(food.defaultGrams * 0.3));
    case 'sousto':
      return Math.max(6, Math.round(food.defaultGrams * 0.15));
    case 'hrstka':
      return Math.max(10, Math.round((food.units?.hrst ?? food.defaultGrams * 0.55) * 0.55));
    case 'kosticka':
      return Math.max(5, Math.round(food.defaultGrams * 0.25));
    case 'sacek':
      return food.units?.baleni ?? food.defaultGrams;
    case 'talir':
      return Math.round(food.defaultGrams * 1.25);
    case 'naberacka':
      return Math.round(food.defaultGrams * 0.5);
    case 'kopecek':
      return Math.round(food.defaultGrams * 0.55);
    case 'panak':
      return 40;
    default:
      return food.defaultGrams;
  }
}

interface QualitativeModifier {
  multiplier: number;
  label: string;
  sizeKey: 'tiny' | 'small' | 'normal' | 'large' | 'huge';
  matchedText: string;
}

const QUALITATIVE_MODIFIERS: Array<{
  patterns: string[];
  multiplier: number;
  label: string;
  sizeKey: QualitativeModifier['sizeKey'];
  prefixMatch?: boolean;
}> = [
  {
    patterns: [
      'fakt malo', 'uplne malo', 'jenom trosku', 'jen trosku', 'jen trochu',
      'fakt trosku', 'fakt trochu', 'trosicku', 'trosinku', 'malicko',
      'jen na chut', 'na chut', 'drobecek', 'kousicek', 'sotva',
      'minimalne', 'skoro nic', 'jen kousek', 'jen par kousku', 'jen par',
    ],
    multiplier: 0.28,
    label: 'fakt málo',
    sizeKey: 'tiny',
  },
  {
    patterns: ['ochutnavk', 'uplne mal'],
    multiplier: 0.28,
    label: 'fakt málo',
    sizeKey: 'tiny',
    prefixMatch: true,
  },
  {
    patterns: ['fakt hodne', 'strasne moc', 'dve porce'],
    multiplier: 1.85,
    label: 'velká porce',
    sizeKey: 'huge',
  },
  {
    patterns: ['obrovsk', 'obri', 'mega', 'dvojit', 'kotel', 'hromad', 'kopec', 'poradn'],
    multiplier: 1.85,
    label: 'velká porce',
    sizeKey: 'huge',
    prefixMatch: true,
  },
  {
    patterns: [
      'malo', 'trochu', 'trosku', 'trocha', 'maly', 'mala', 'male',
      'malou', 'maleho', 'mensi', 'slabsi', 'lehce', 'polovicni', 'mini', 'kousek',
    ],
    multiplier: 0.5,
    label: 'malá porce',
    sizeKey: 'small',
  },
  {
    patterns: [
      'hodne', 'velky', 'velka', 'velke', 'velkou', 'velkeho',
      'vetsi', 'plny', 'plna', 'plne', 'dost', 'moc',
    ],
    multiplier: 1.45,
    label: 'větší porce',
    sizeKey: 'large',
  },
  {
    patterns: ['kopcovit', 'vrchovat', 'bohat'],
    multiplier: 1.45,
    label: 'větší porce',
    sizeKey: 'large',
    prefixMatch: true,
  },
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractQualitativeModifier(norm: string): QualitativeModifier | null {
  for (const group of QUALITATIVE_MODIFIERS) {
    for (const phrase of group.patterns) {
      const re = group.prefixMatch
        ? new RegExp(`(?:^|[^a-z])${escapeRegex(phrase)}`)
        : new RegExp(`(?:^|[^a-z])${escapeRegex(phrase)}(?:$|[^a-z])`);
      if (re.test(norm)) {
        return {
          multiplier: group.multiplier,
          label: group.label,
          sizeKey: group.sizeKey,
          matchedText: phrase,
        };
      }
    }
  }
  return null;
}

const COMMENTARY_PHRASES = [
  'nevim kolik g vubec', 'nevim kolik', 'nevime kolik', 'netusim', 'nemam tuseni',
  'od oka', 'odhadem', 'nevazil', 'nevazila', 'nevazeno', 'bez prilohy',
  'bez niceho', 'jen tak', 'jen na chut', 'na chut', 'vubec nevim',
  'presne nevim', 'a to je vse', 'nic vic', 'asi tak', 'nemam poneti',
  'kolik gramu', 'kolik g', 'fakt nevim', 'uplne nevim',
];

const FILLER_TOKENS = new Set([
  'nevim', 'nevime', 'netusim', 'kolik', 'g', 'gr', 'gramu', 'gramy', 'gram',
  'vubec', 'asi', 'tak', 'cca', 'zhruba', 'mozna', 'spis', 'spise', 'jen',
  'jenom', 'fakt', 'uplne', 'trochu', 'trosku', 'trosicku', 'trosinku', 'malo',
  'malicko', 'hodne', 'moc', 'dost', 'to', 'je', 'vse', 'nic', 'vic', 'bez',
  'niceho', 'prilohy', 'od', 'oka', 'odhadem', 'odhad', 'na', 'chut', 'presne',
  'neznam', 'nemam', 'tuseni', 'poneti', 'nevazil', 'nevazila', 'bylo', 'byl',
  'byla', 'jsem', 'sem', 'si', 'ho', 'ji', 'mi', 'ted', 'dnes', 'rano', 'vecer',
  'a', 'i', 'ale', 'protoze', 'fakt', 'nejake', 'nejaky', 'nejaka', 'nejak',
  'maly', 'mala', 'male', 'malou', 'maleho', 'mensi', 'velky', 'velka', 'velke',
  'velkou', 'velkeho', 'vetsi', 'porce', 'porci', 'kousek', 'kousky', 'kousku',
  'kousicek', 'drobecek', 'par', 'sotva', 'minimalne', 'skoro', 'strasne',
]);

function isCommentaryClause(norm: string): boolean {
  const cleaned = norm.trim();
  if (!cleaned) return true;
  if (COMMENTARY_PHRASES.some((p) => cleaned.includes(p))) {
    // Only skip as commentary if there are no unknown food words remaining
    const words = cleaned.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const nonFiller = words.filter((w) => !FILLER_TOKENS.has(w) && !/^\d+$/.test(w));
    return nonFiller.length === 0 || COMMENTARY_PHRASES.some((p) => cleaned === p);
  }
  const words = cleaned.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  return words.every((w) => FILLER_TOKENS.has(w));
}

function isPureModifierClause(norm: string): boolean {
  const words = norm.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  return words.every((w) => FILLER_TOKENS.has(w));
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

const EXACT_SHORT_STEMS = new Set(['med', 'caj', 'rum', 'pho']);

function findBestFoodMatch(normClause: string): FoodDef | null {
  let best: FoodDef | null = null;
  let bestScore = 0;

  for (const food of CZECH_FOOD_DB) {
    for (const stem of food.stems) {
      const matched = EXACT_SHORT_STEMS.has(stem)
        ? new RegExp(`(?:^|[\\s\\-/(.,])${escapeRegex(stem)}(?:$|[^a-z])`).test(normClause)
        : stem.length <= 4
          ? new RegExp(`(?:^|[\\s\\-/(.,])${escapeRegex(stem)}`).test(normClause)
          : normClause.includes(stem);
      if (matched) {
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

function unitLabelCs(unit: UnitKey, qty: number, useGenitivePlural = false): string {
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
    hrstka: ['hrstka', 'hrstky', 'hrstek'],
    plechovka: ['plechovka', 'plechovky', 'plechovek'],
    baleni: ['balení', 'balení', 'balení'],
    sacek: ['sáček', 'sáčky', 'sáčků'],
    knedlik: ['knedlík', 'knedlíky', 'knedlíků'],
    strouzek: ['stroužek', 'stroužky', 'stroužků'],
    pulek: ['½ ks', 'ks', 'ks'],
    kousek: ['kousek', 'kousky', 'kousků'],
    kosticka: ['kostička', 'kostičky', 'kostiček'],
    tycinka: ['tyčinka', 'tyčinky', 'tyčinek'],
    kopecek: ['kopeček', 'kopečky', 'kopečků'],
    naberacka: ['naběračka', 'naběračky', 'naběraček'],
    talir: ['talíř', 'talíře', 'talířů'],
    sousto: ['sousto', 'sousta', 'soust'],
    panak: ['panák', 'panáky', 'panáků'],
  };
  const forms = map[unit];
  if (useGenitivePlural) return forms[2];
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
  hasExplicitQuantity?: boolean;
  detectedModifierLabel?: string;
}

export interface FoodCategoryPreset {
  id: string;
  label: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
}

export const FOOD_CATEGORY_PRESETS: FoodCategoryPreset[] = [
  { id: 'small_snack', label: 'Malý kousek', kcal: 70, p: 4, c: 6, f: 3 },
  { id: 'protein', label: 'Bílkovina', kcal: 160, p: 24, c: 2, f: 6 },
  { id: 'side', label: 'Příloha / pečivo', kcal: 220, p: 6, c: 42, f: 3 },
  { id: 'full_meal', label: 'Celé jídlo', kcal: 450, p: 24, c: 48, f: 17 },
];

function computeTotals(items: ParsedFoodItem[]) {
  return items.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.kcal,
      proteinG: acc.proteinG + item.proteinG,
      carbsG: acc.carbsG + item.carbsG,
      fatG: acc.fatG + item.fatG,
      fiberG: acc.fiberG + item.fiberG,
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 }
  );
}

function buildFoodItem(food: FoodDef, grams: number, portionText: string): ParsedFoodItem {
  const safeGrams = Math.max(1, Math.round(grams));
  const factor = safeGrams / 100;
  return {
    name: food.label,
    portion: portionText,
    grams: safeGrams,
    kcal: Math.round(food.kcal * factor),
    proteinG: Math.round(food.p * factor * 10) / 10,
    carbsG: Math.round(food.c * factor * 10) / 10,
    fatG: Math.round(food.f * factor * 10) / 10,
    fiberG: Math.round(food.fiber * factor * 10) / 10,
    matched: true,
  };
}

export function scaleParsedMeal(parsed: ParsedMealResult, multiplier: number): ParsedMealResult {
  if (!parsed.items.length || !Number.isFinite(multiplier) || multiplier <= 0 || multiplier === 1) {
    return parsed;
  }
  const scaledItems: ParsedFoodItem[] = parsed.items.map((it) => {
    const newGrams = Math.max(1, Math.round(it.grams * multiplier));
    const ratio = it.grams > 0 ? newGrams / it.grams : multiplier;
    const basePortion = it.portion.replace(/\s*·\s*\d+\s*g$/, '');
    const portionLabel = it.matched
      ? `${basePortion} · ${newGrams} g`
      : `×${String(Math.round(multiplier * 10) / 10).replace('.', ',')} · ${it.portion}`;
    return {
      ...it,
      grams: newGrams,
      portion: portionLabel,
      kcal: Math.round(it.kcal * ratio),
      proteinG: Math.round(it.proteinG * ratio * 10) / 10,
      carbsG: Math.round(it.carbsG * ratio * 10) / 10,
      fatG: Math.round(it.fatG * ratio * 10) / 10,
      fiberG: Math.round(it.fiberG * ratio * 10) / 10,
    };
  });
  const totals = computeTotals(scaledItems);
  return {
    ...parsed,
    items: scaledItems,
    kcal: Math.round(totals.kcal),
    proteinG: Math.round(totals.proteinG),
    carbsG: Math.round(totals.carbsG),
    fatG: Math.round(totals.fatG),
    fiberG: Math.round(totals.fiberG),
  };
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
  const itemMeta: Array<{ food: FoodDef | null; hasExplicitQty: boolean }> = [];
  let unmatchedCount = 0;
  let anyExplicitQty = false;
  let detectedModifierLabel: string | undefined;

  for (const clause of clauses) {
    const norm = stripDiacritics(clause);
    const food = findBestFoodMatch(norm);

    if (!food) {
      const mod = extractQualitativeModifier(norm);
      if (mod && isPureModifierClause(norm) && items.length > 0) {
        const lastIdx = items.length - 1;
        const lastMeta = itemMeta[lastIdx];
        if (lastMeta.food && !lastMeta.hasExplicitQty) {
          const adjustedGrams = Math.max(5, Math.round(lastMeta.food.defaultGrams * mod.multiplier));
          items[lastIdx] = buildFoodItem(lastMeta.food, adjustedGrams, `${mod.label} · ${adjustedGrams} g`);
          detectedModifierLabel = mod.label;
          continue;
        }
        if (!lastMeta.food && !lastMeta.hasExplicitQty) {
          // Retroactively scale an unmatched item if user added "fakt málo" after a comma
          const prev = items[lastIdx];
          const newGrams = Math.max(5, Math.round(prev.grams * mod.multiplier));
          const ratio = prev.grams > 0 ? newGrams / prev.grams : mod.multiplier;
          items[lastIdx] = {
            ...prev,
            portion: `${mod.label} · odhad`,
            grams: newGrams,
            kcal: Math.round(prev.kcal * ratio),
            proteinG: Math.round(prev.proteinG * ratio * 10) / 10,
            carbsG: Math.round(prev.carbsG * ratio * 10) / 10,
            fatG: Math.round(prev.fatG * ratio * 10) / 10,
            fiberG: Math.round(prev.fiberG * ratio * 10) / 10,
          };
          detectedModifierLabel = mod.label;
          continue;
        }
      }

      if (isCommentaryClause(norm)) {
        continue;
      }

      unmatchedCount += 1;
      items.push({
        name: clause.charAt(0).toUpperCase() + clause.slice(1),
        portion: 'neznámá položka · odhad',
        grams: 100,
        kcal: 150,
        proteinG: 6,
        carbsG: 18,
        fatG: 6,
        fiberG: 1,
        matched: false,
      });
      itemMeta.push({ food: null, hasExplicitQty: false });
      continue;
    }

    let grams = food.defaultGrams;
    let portionText = `${food.defaultUnitLabel} · ${Math.round(grams)} g`;
    let clauseExplicit = false;

    const qualMod = extractQualitativeModifier(norm);
    const explicitMetric = norm.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l)\b/);
    const explicitUnit = norm.match(
      /(?:(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|pulka|pulku|pulky|pul|polovina|ctvrtka|ctvrtku|ctvrt|tretina|tretinu|dve\s+tretiny|tri\s+ctvrte|jeden|jedna|jedno|jednu|dva|dve|par|tri|nekolik|ctyri|pet|sest|sedm|osm|devet|deset)\s+)?(kousick[uy]?|kousek|kousk[uy]?|kostick[ayou]?|kosticek|kostk[ay]?|soust[oa]?|hrstk[ayou]?|hrstek|hrst[i]?|sack[uy]?|sacek|pytlik[uy]?|tycink[ayou]?|tycinek|kopeck[uy]?|kopecek|naberack[ayou]?|naberecek|talir[eu]?|panak[uy]?|platk[uy]?|platek|krajic[eu]?|lzick[ayou]?|lzic[ei]?|hrnk[uy]?|hrnek|salk[uy]?|salek|sklenic[ei]?|kelimk[uy]?|kelimek|misk[ayou]?|porc[ei]?|odmerk[ayou]?|plechovk[ay]?|balen[i]?|vanick[ay]?|knedlik[uy]?|knedl|strouzk[uy]?|strouzek|ks|kus[uy]?|rohlik[uy]?)\b/
    );
    const bareNumber = norm.match(
      /\b(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|pulka|pulku|pulky|pul|polovina|ctvrtka|ctvrtku|ctvrt|tretina|tretinu|dve\s+tretiny|tri\s+ctvrte|jeden|jedna|jedno|jednu|dva|dve|par|tri|nekolik|ctyri|pet|sest|sedm|osm|devet|deset)\b/
    );

    if (explicitMetric) {
      const qty = parseQuantity(explicitMetric[1]) ?? 1;
      const unit = normalizeUnit(explicitMetric[2]) ?? 'g';
      clauseExplicit = true;
      if (unit === 'kg' || unit === 'l') {
        grams = qty * 1000;
        portionText = `${qty} ${unit}`;
      } else {
        grams = qty;
        portionText = `${Math.round(qty)} ${unit}`;
      }
    } else if (explicitUnit && explicitUnit[2]) {
      const rawQty = explicitUnit[1] ? stripDiacritics(explicitUnit[1]).trim() : '';
      const hasCount = Boolean(rawQty);
      const qty = hasCount ? parseQuantity(rawQty) ?? 1 : 1;
      const unit = normalizeUnit(explicitUnit[2]);
      if (unit) {
        if (!hasCount && qualMod?.sizeKey === 'tiny' && (unit === 'kousek' || unit === 'sousto' || unit === 'porce')) {
          grams = Math.max(5, Math.round(food.defaultGrams * qualMod.multiplier));
          portionText = `${qualMod.label} · ${grams} g`;
          detectedModifierLabel = qualMod.label;
        } else {
          let unitGrams = getUnitGramsFallback(food, unit);
          let modPrefix = '';
          if (!hasCount && qualMod && !(unit === 'kousek' && qualMod.matchedText === 'kousek')) {
            if (qualMod.sizeKey === 'small' || qualMod.sizeKey === 'tiny') {
              unitGrams = Math.round(unitGrams * 0.65);
              modPrefix = 'malá ';
              detectedModifierLabel = qualMod.label;
            } else if (qualMod.sizeKey === 'large' || qualMod.sizeKey === 'huge') {
              unitGrams = Math.round(unitGrams * 1.35);
              modPrefix = 'velká ';
              detectedModifierLabel = qualMod.label;
            }
          }
          grams = Math.max(3, qty * unitGrams);
          clauseExplicit = hasCount;
          if (rawQty === 'par') {
            portionText = `pár ${unitLabelCs(unit, qty, true)} · ${Math.round(grams)} g`;
          } else if (rawQty === 'nekolik') {
            portionText = `několik ${unitLabelCs(unit, qty, true)} · ${Math.round(grams)} g`;
          } else if (hasCount) {
            const displayQty = qty === 0.5 ? '½' : String(qty).replace('.', ',');
            portionText = `${displayQty} ${unitLabelCs(unit, qty)} · ${Math.round(grams)} g`;
          } else {
            portionText = `${modPrefix}${unitLabelCs(unit, 1)} · ${Math.round(grams)} g`;
          }
        }
      }
    } else if (bareNumber) {
      const rawQty = stripDiacritics(bareNumber[1]).trim();
      const qty = parseQuantity(rawQty) ?? 1;
      const ksGrams = food.units?.ks ?? food.units?.rohlik ?? food.units?.krajic ?? food.defaultGrams;
      grams = qty * ksGrams;
      clauseExplicit = true;
      const displayQty = rawQty === 'par' ? 'pár' : rawQty === 'nekolik' ? 'několik' : qty === 0.5 ? '½' : String(qty).replace('.', ',');
      portionText = `${displayQty}× · ${Math.round(grams)} g`;
    } else if (qualMod) {
      grams = Math.max(5, Math.round(food.defaultGrams * qualMod.multiplier));
      portionText = `${qualMod.label} · ${grams} g`;
      detectedModifierLabel = qualMod.label;
    } else {
      portionText = `${food.defaultUnitLabel} · ${Math.round(grams)} g`;
    }

    if (clauseExplicit) anyExplicitQty = true;
    items.push(buildFoodItem(food, grams, portionText));
    itemMeta.push({ food, hasExplicitQty: clauseExplicit });
  }

  if (items.length === 0) {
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
      note: 'Napiš název jídla — gramáž znát nemusíš (stačí třeba „sušené maso fakt málo“).',
    };
  }

  const totals = computeTotals(items);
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
    hasExplicitQuantity: anyExplicitQty && items.length === 1,
    detectedModifierLabel,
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
