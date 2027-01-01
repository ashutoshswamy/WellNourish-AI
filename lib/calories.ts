export const ACTIVITY_MULTIPLIERS = {
  Sedentary: 1.2,
  Light: 1.375,
  Moderate: 1.55,
  Active: 1.725,
  "Very Active": 1.9,
} as const;
export type ActivityLevel = keyof typeof ACTIVITY_MULTIPLIERS;

export interface Body {
  age: number;
  gender: "Male" | "Female" | "Other";
  weight_kg: number;
  height_cm: number;
  activity_level: ActivityLevel;
}

/** Calories that hold weight steady: Mifflin-St Jeor times activity. */
export function maintenanceCalories({ age, gender, weight_kg, height_cm, activity_level }: Body): number {
  const bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + (gender === "Male" ? 5 : -161);
  return bmr * ACTIVITY_MULTIPLIERS[activity_level];
}

const GOAL_KCAL: Record<string, number> = { "0.25kg": -250, "0.5kg": -500, "1kg": -1000, Maintain: 0 };

/** Lowest daily intake generally advised without medical supervision. */
export const calorieFloor = (gender: Body["gender"]) => (gender === "Female" ? 1200 : 1500);

/** Maintenance moved by the goal, never below the floor. `raised` says the floor decided the number. */
export function dailyCalorieTarget(body: Body & { health_goal: string; weekly_goal: string }) {
  const shift =
    body.health_goal === "Lose Weight" ? (GOAL_KCAL[body.weekly_goal] ?? 0) : body.health_goal === "Gain Muscle" ? 250 : 0;
  const wanted = Math.round(maintenanceCalories(body) + shift);
  const floor = calorieFloor(body.gender);
  return { target: Math.max(wanted, floor), raised: wanted < floor };
}
