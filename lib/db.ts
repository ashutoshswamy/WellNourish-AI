import { neon } from "@neondatabase/serverless";
import { dailyCalorieTarget } from "./calories";

export const sql = neon(process.env.DATABASE_URL!);

// Every query is scoped by user_id: that filter is the authorization check.
// Ids from the URL are compared as text so a malformed one matches nothing instead of erroring.

export interface PlanMeal {
  id: string;
  meal_type: string;
  name: string;
  description: string;
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
  ingredients: string[];
  instructions: string;
  /** How many times this slot has been swapped. */
  swaps?: number;
}

export interface PlanDay {
  id: string;
  day_number: number;
  total_calories: number;
  meals: PlanMeal[];
}

export interface PlanSummary {
  id: string;
  status: string;
  start_date: string;
  created_at: string;
}

export interface Plan extends PlanSummary {
  plan_days: PlanDay[];
}

export interface UserMetrics {
  age: number;
  gender: "Male" | "Female" | "Other";
  weight_kg: number;
  height_cm: number;
  target_weight: number | null;
  activity_level: "Sedentary" | "Light" | "Moderate" | "Active" | "Very Active";
  health_goal: "Lose Weight" | "Maintain" | "Gain Muscle";
  weekly_goal: "0.25kg" | "0.5kg" | "1kg" | "Maintain";
  daily_calorie_target: number | null;
  cuisine_preferences: string | null;
  diet_preferences: string | null;
  allergies: string | null;
  injuries: string | null;
}

export async function getMetrics(userId: string) {
  const [row] = await sql`
    select age, gender, weight_kg, height_cm, target_weight, activity_level, health_goal, weekly_goal,
           daily_calorie_target, cuisine_preferences, diet_preferences, allergies, injuries
    from user_metrics where user_id = ${userId}`;
  const metrics = row as UserMetrics | undefined;
  // Worked out on read, so targets saved before the calorie floor existed are corrected too
  return metrics && { ...metrics, daily_calorie_target: dailyCalorieTarget(metrics).target };
}

/** The given plan, or the user's active plan when no id is passed. */
export async function getPlan(userId: string, planId?: string) {
  const [row] = planId
    ? await sql`
        select id, status, start_date::text, created_at, plan_days
        from meal_plans where user_id = ${userId} and id::text = ${planId}`
    : await sql`
        select id, status, start_date::text, created_at, plan_days
        from meal_plans where user_id = ${userId} and status = 'active'
        order by created_at desc limit 1`;
  return row && ({ ...row, created_at: row.created_at.toISOString() } as Plan);
}

/** Newest first. */
export async function listPlans(userId: string, limit: number | null = null) {
  const rows = await sql`
    select id, status, start_date::text, created_at
    from meal_plans where user_id = ${userId}
    order by created_at desc limit ${limit}::int`;
  return rows.map((r) => ({ ...r, created_at: r.created_at.toISOString() }) as PlanSummary);
}

/** Shopping items go with it (FK cascade). Returns false if the user has no such plan. */
export async function deletePlan(userId: string, planId: string) {
  const rows = await sql`
    delete from meal_plans where user_id = ${userId} and id::text = ${planId} returning id`;
  return rows.length > 0;
}

/** Oldest first, one entry per day, the latest 180. */
export async function listWeights(userId: string) {
  const rows = await sql`
    select logged_at::text as date, weight from weight_logs
    where user_id = ${userId} order by logged_at desc limit 180`;
  return rows.reverse() as { date: string; weight: number }[];
}

/** One AI job per user at a time. Succeeds only if the lock is free or expired. */
export async function takeLock(userId: string) {
  const rows = await sql`
    insert into generation_locks (user_id, locked_until)
    values (${userId}, now() + interval '15 minutes')
    on conflict (user_id) do update set locked_until = excluded.locked_until
    where generation_locks.locked_until < now()
    returning user_id`;
  return rows.length > 0;
}

export async function releaseLock(userId: string) {
  await sql`delete from generation_locks where user_id = ${userId}`.catch(() => {});
}

/**
 * Saves the week with one meal replaced and moves the grocery list along with it, all or nothing.
 * Drops one unticked row per old ingredient, so ticked items and the same food in other meals stay.
 */
export async function saveSwap(userId: string, planId: string, planDays: PlanDay[], removed: string[], added: string[]) {
  await sql.transaction([
    sql`
      update meal_plans set plan_days = ${JSON.stringify(planDays)}::jsonb
      where user_id = ${userId} and id = ${planId}::uuid`,
    sql`
      delete from shopping_items where id in (
        select s.id from (
          select id, item_name, row_number() over (partition by item_name order by id) as n
          from shopping_items where user_id = ${userId} and plan_id = ${planId}::uuid and not is_checked
        ) s
        join (
          select value, count(*) as n from jsonb_array_elements_text(${JSON.stringify(removed)}::jsonb) group by value
        ) old on old.value = s.item_name and s.n <= old.n
      )`,
    sql`
      insert into shopping_items (user_id, plan_id, item_name)
      select ${userId}::text, ${planId}::uuid, value
      from jsonb_array_elements_text(${JSON.stringify(added)}::jsonb)`,
  ]);
}

/** Erases everything stored about the user. Add any new table with a user_id here. */
export async function deleteUserData(userId: string) {
  await sql.transaction([
    sql`delete from shopping_items where user_id = ${userId}`,
    sql`delete from meal_plans where user_id = ${userId}`,
    sql`delete from weight_logs where user_id = ${userId}`,
    sql`delete from user_metrics where user_id = ${userId}`,
    sql`delete from profiles where user_id = ${userId}`,
    sql`delete from generation_locks where user_id = ${userId}`,
  ]);
}
