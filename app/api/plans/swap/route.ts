import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import type { Schema } from "@google/generative-ai";
import { z } from "zod";
import { getMetrics, getPlan, releaseLock, saveSwap, takeLock, type PlanMeal } from "@/lib/db";
import { calorieTolerance, generatedMealSchema, generateJsonText, mealResponseSchema, sanitizeForPrompt } from "@/lib/planner";

const MAX_SWAPS_PER_PLAN = 20;

const swapSchema = z.object({ planId: z.string().min(1), mealId: z.string().min(1) });

const fail = (status: number, message: string) => NextResponse.json({ message }, { status });

/** Replaces one meal of the active plan with a new one of the same kind and size. */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return fail(401, "You must be signed in.");

  const body = swapSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400, "Choose a meal to swap.");
  const { planId, mealId } = body.data;

  let locked = false;
  try {
    // Shared with plan generation, so the week can't change underneath a swap
    locked = await takeLock(userId);
    if (!locked) return fail(409, "Another meal or plan is still being made. Try again in a moment.");

    const [plan, metrics] = await Promise.all([getPlan(userId, planId), getMetrics(userId)]);
    const day = plan?.plan_days.find((d) => d.meals.some((m) => m.id === mealId));
    const old = day?.meals.find((m) => m.id === mealId);
    if (!plan || !day || !old) return fail(404, "That meal no longer exists.");
    if (plan.status !== "active") return fail(409, "Only meals in your current plan can be swapped.");
    if (!metrics?.daily_calorie_target) return fail(400, "Complete your profile first.");

    const meals = plan.plan_days.flatMap((d) => d.meals);
    if (meals.reduce((n, m) => n + (m.swaps ?? 0), 0) >= MAX_SWAPS_PER_PLAN) {
      return fail(429, `You've used all ${MAX_SWAPS_PER_PLAN} swaps for this plan.`);
    }

    const prompt = `
      You are an expert nutritionist.
      Write one replacement meal for a user's existing meal plan.

      Hard requirements:
      - The meal type is ${old.meal_type}.
      - Keep it within 10 percent of ${old.calories} kcal.
      - Use real, ordinary foods that can actually be prepared.
      - Follow the user's diet, and never use an ingredient that conflicts with their allergies.
      - It must be a clearly different dish from all of these: ${meals.map((m) => sanitizeForPrompt(m.name)).join("; ")}.

      User profile:
      - Goal: ${metrics.health_goal}
      - Diet: ${sanitizeForPrompt(metrics.diet_preferences)}
      - Allergies: ${sanitizeForPrompt(metrics.allergies)}
      - Cuisines: ${sanitizeForPrompt(metrics.cuisine_preferences)}

      Return only JSON matching the schema.
    `;

    const text = await generateJsonText(prompt, mealResponseSchema as unknown as Schema);
    let generated: z.infer<typeof generatedMealSchema>;
    try {
      generated = generatedMealSchema.parse(JSON.parse(text));
    } catch {
      console.error("Failed to parse swapped meal. Raw response:", text);
      return fail(502, "The AI returned an invalid meal. Please try again.");
    }

    // The day must stay near the target, or at least get no further from it than it already was
    const target = metrics.daily_calorie_target;
    const total = day.total_calories - old.calories + generated.calories;
    const allowed = Math.max(calorieTolerance(target), Math.abs(day.total_calories - target));
    if (Math.abs(total - target) > allowed) {
      return fail(502, "The new meal didn't fit your calorie target. Please try again.");
    }

    const meal: PlanMeal = {
      id: old.id,
      meal_type: old.meal_type,
      name: generated.name,
      description: generated.description,
      calories: generated.calories,
      protein: generated.protein,
      carbs: generated.carbs,
      fat: generated.fat,
      ingredients: generated.ingredients,
      instructions: generated.instructions,
      swaps: (old.swaps ?? 0) + 1,
    };
    const planDays = plan.plan_days.map((d) =>
      d === day ? { ...d, total_calories: total, meals: d.meals.map((m) => (m === old ? meal : m)) } : d,
    );
    await saveSwap(userId, plan.id, planDays, old.ingredients, meal.ingredients);

    return NextResponse.json({ name: meal.name });
  } catch (error) {
    console.error("Meal swap failed:", error);
    return fail(500, "Couldn't swap that meal. Please try again.");
  } finally {
    if (locked) await releaseLock(userId);
  }
}
