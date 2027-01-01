import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getMetrics, listPlans, releaseLock, sql, takeLock, type PlanDay } from "@/lib/db";
import { SchemaType } from "@google/generative-ai";
import type { Schema } from "@google/generative-ai";
import { z } from "zod";
import {
  calorieTolerance,
  generatedMealSchema,
  generateJsonText,
  mealResponseSchema,
  mealTypes,
  sanitizeForPrompt,
} from "@/lib/planner";

const generatedDaySchema = z
  .object({
    day_number: z.number().int().min(1).max(7),
    total_calories: z.number().int().positive(),
    meals: z.array(generatedMealSchema).length(4),
  })
  .superRefine((day, ctx) => {
    const seenTypes = new Set(day.meals.map((meal) => meal.type));

    if (seenTypes.size !== mealTypes.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Day ${day.day_number} must include exactly one breakfast, lunch, dinner, and snacks meal.`,
      });
    }

    for (const mealType of mealTypes) {
      if (!seenTypes.has(mealType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Day ${day.day_number} is missing the ${mealType} meal.`,
        });
      }
    }
  });

const generatedPlanSchema = z.object({
  days: z.array(generatedDaySchema).length(7),
});

type GeneratedPlan = z.infer<typeof generatedPlanSchema>;

const responseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    days: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          day_number: { type: SchemaType.INTEGER, format: "int32" },
          total_calories: { type: SchemaType.INTEGER, format: "int32" },
          meals: {
            type: SchemaType.ARRAY,
            items: mealResponseSchema,
          },
        },
        required: ["day_number", "total_calories", "meals"],
      },
    },
  },
  required: ["days"],
} as const as unknown as Schema;

export async function POST() {
  let lockedUserId: string | undefined;
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    if (!(await takeLock(userId))) return new NextResponse("Generation already in progress", { status: 409 });
    lockedUserId = userId;

    // 1. Rate Limiting Check (Simple version: 1 plan per hour)
    // The rate-limit lookup and the metrics read are independent, so they run together
    const [[lastPlan], metrics] = await Promise.all([listPlans(userId, 1), getMetrics(userId)]);

    if (lastPlan) {
      const diffMins = Math.floor((Date.now() - new Date(lastPlan.created_at).getTime()) / 60000);

      if (diffMins < 60) {
        return new NextResponse(
          JSON.stringify({
            error: "Rate limit exceeded",
            message: `Please wait ${60 - diffMins} more minutes before generating a new plan.`,
          }),
          { status: 429 },
        );
      }
    }

    // 2. User metrics drive personalization
    if (!metrics) {
      return new NextResponse(
        "User metrics not found. Please setup your profile.",
        { status: 404 },
      );
    }

    const calorieTarget = metrics.daily_calorie_target;
    if (!calorieTarget) {
      return new NextResponse(
        "Daily calorie target is missing. Please update your profile.",
        { status: 400 },
      );
    }

    const sanitizedDiet = sanitizeForPrompt(metrics.diet_preferences);
    const sanitizedAllergies = sanitizeForPrompt(metrics.allergies);
    const sanitizedCuisines = sanitizeForPrompt(metrics.cuisine_preferences);

    const prompt = `
      You are an expert nutritionist.
      Create a hyper-personalized 7-day meal plan for the following user.

      Hard requirements:
      - Return exactly 7 days.
      - Each day must include exactly 4 meals: breakfast, lunch, dinner, and snacks.
      - Keep each day's total calories within 10 percent of the target.
      - Use real, ordinary foods that can actually be prepared.
      - Keep ingredients aligned with the user's diet, allergies, and cuisine preferences.
      - Do not repeat the same meal name across multiple days.
      - Avoid ingredients that conflict with allergies.

      User profile:
      - Age: ${metrics.age}
      - Gender: ${metrics.gender}
      - Weight: ${metrics.weight_kg}kg
      - Height: ${metrics.height_cm}cm
      - Activity: ${metrics.activity_level}
      - Goal: ${metrics.health_goal} (${metrics.weekly_goal}/week)
      - Diet: ${sanitizedDiet}
      - Allergies: ${sanitizedAllergies}
      - Cuisines: ${sanitizedCuisines}
      - Calorie Target: ${calorieTarget} kcal/day

      Calorie split target per day:
      - breakfast: 25 percent
      - lunch: 30 percent
      - dinner: 30 percent
      - snacks: 15 percent

      Return only JSON matching the schema.
    `;

    const responseText = await generateJsonText(prompt, responseSchema);
    let planData: GeneratedPlan;

    try {
      planData = generatedPlanSchema.parse(JSON.parse(responseText));
    } catch {
      try {
        const start = responseText.indexOf("{");
        const end = responseText.lastIndexOf("}");
        const cleanedJson =
          start !== -1 && end !== -1 && end > start
            ? responseText.substring(start, end + 1)
            : responseText;
        planData = generatedPlanSchema.parse(JSON.parse(cleanedJson));
      } catch {
        console.error(
          "Failed to parse Gemini JSON. Raw response:",
          responseText,
        );
        return new NextResponse(
          JSON.stringify({
            error: "AI_FORMAT_ERROR",
            message:
              "The AI returned an invalid response format. Please try again.",
            raw: responseText.slice(0, 500),
          }),
          { status: 500 },
        );
      }
    }

    const dayNumbers = new Set(planData.days.map((day) => day.day_number));
    if (
      dayNumbers.size !== 7 ||
      ![1, 2, 3, 4, 5, 6, 7].every((dayNumber) => dayNumbers.has(dayNumber))
    ) {
      return new NextResponse(
        JSON.stringify({
          error: "AI_VALIDATION_ERROR",
          message:
            "The AI returned an incomplete 7-day plan. Please try again.",
        }),
        { status: 500 },
      );
    }

    const tolerance = calorieTolerance(calorieTarget);
    const normalizedDays = [] as GeneratedPlan["days"];

    for (const day of planData.days) {
      const meals = day.meals.map((meal) => ({
        type: meal.type,
        name: meal.name.trim(),
        description: meal.description.trim(),
        calories: meal.calories,
        protein: meal.protein.trim(),
        carbs: meal.carbs.trim(),
        fat: meal.fat.trim(),
        ingredients: meal.ingredients
          .map((ingredient) => ingredient.trim())
          .filter(Boolean),
        instructions: meal.instructions.trim(),
      }));

      const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);

      if (Math.abs(totalCalories - calorieTarget) > tolerance) {
        return new NextResponse(
          JSON.stringify({
            error: "AI_VALIDATION_ERROR",
            message: `Day ${day.day_number} is too far from the calorie target.`,
          }),
          { status: 500 },
        );
      }

      normalizedDays.push({
        day_number: day.day_number,
        total_calories: totalCalories,
        meals,
      });
    }

    normalizedDays.sort((left, right) => left.day_number - right.day_number);

    if (!normalizedDays.every((day, index) => day.day_number === index + 1)) {
      return new NextResponse(
        JSON.stringify({
          error: "AI_VALIDATION_ERROR",
          message:
            "The AI returned days out of order or with duplicates. Please try again.",
        }),
        { status: 500 },
      );
    }

    planData = { days: normalizedDays };

    // 5. Persist: archive the old plan and save the new one with its shopping list, all or nothing
    const planId = crypto.randomUUID();
    const planDays: PlanDay[] = planData.days.map((day) => ({
      id: `day-${day.day_number}`,
      day_number: day.day_number,
      total_calories: day.total_calories,
      meals: day.meals.map(({ type, ...meal }) => ({ id: `day-${day.day_number}-${type}`, meal_type: type, ...meal })),
    }));
    const ingredients = planDays.flatMap((day) => day.meals.flatMap((meal) => meal.ingredients));

    await sql.transaction([
      sql`update meal_plans set status = 'archived' where user_id = ${userId} and status = 'active'`,
      sql`
        insert into meal_plans (id, user_id, status, start_date, plan_days)
        values (${planId}, ${userId}, 'active', ${new Date().toISOString().split("T")[0]}, ${JSON.stringify(planDays)}::jsonb)`,
      sql`
        insert into shopping_items (user_id, plan_id, item_name)
        select ${userId}::text, ${planId}::uuid, value
        from jsonb_array_elements_text(${JSON.stringify(ingredients)}::jsonb)`,
    ]);

    return NextResponse.json({ success: true, planId });
  } catch (error) {
    console.error("Generation pipeline failed:", error);
    return new NextResponse("Internal server error during generation", {
      status: 500,
    });
  } finally {
    if (lockedUserId) {
      await releaseLock(lockedUserId);
    }
  }
}
