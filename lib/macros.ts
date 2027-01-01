export type Macro = "protein" | "carbs" | "fat";
export type Grams = Record<Macro, number>;

/** The unit the whole site is drawn in: one dot is 10 kcal. */
export const DOT_KCAL = 10;

/** How many dots each macro contributes (4, 4 and 9 kcal per gram). */
export const macroDots = ({ protein, carbs, fat }: Grams): Grams => ({
  protein: Math.round((protein * 4) / DOT_KCAL),
  carbs: Math.round((carbs * 4) / DOT_KCAL),
  fat: Math.round((fat * 9) / DOT_KCAL),
});

/** Adds up a macro across meals; the planner returns strings such as "32g". */
export function sumGrams(meals: Partial<Record<Macro, string>>[], key: Macro): number {
  return meals.reduce((total, m) => total + (parseInt(m[key] ?? "", 10) || 0), 0);
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Seed i of a sunflower head, in units of seed spacing: evenly packed at any count. */
export function seed(i: number): [x: number, y: number] {
  const r = Math.sqrt(i + 0.5);
  return [r * Math.cos(i * GOLDEN_ANGLE), r * Math.sin(i * GOLDEN_ANGLE)];
}
