"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { Bloom, MacroKey } from "@/components/global/Bloom";
import { GenerateButton } from "@/components/dashboard/GenerateButton";
import type { PlanDay } from "@/lib/db";
import { sumGrams } from "@/lib/macros";
import { usePlanDay } from "@/lib/use-plan-day";

const mealOrder = ["breakfast", "lunch", "snacks", "dinner"];

interface TodayProps {
  days: PlanDay[];
  createdAt: string;
}

/** Today's meals, or a prompt for a new plan once its seven days are over. */
export function TodayMenu({ days, createdAt }: TodayProps) {
  const dayNumber = usePlanDay(createdAt);
  const day = days.find((d) => d.day_number === dayNumber);

  return (
    <section className="panel p-6 md:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{day ? `Today, day ${dayNumber} of ${days.length}` : "Your week is finished"}</h2>
        <Link href="/plan" className="group -my-3 inline-flex shrink-0 items-center py-3 gap-1.5 text-sm font-semibold">
          Full plan
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {day ? (
        <ul className="mt-3 divide-y divide-line">
          {mealOrder.map((type) => {
            const meal = day.meals.find((m) => m.meal_type === type);
            if (!meal) return null;
            return (
              <li key={type} className="flex items-center gap-4 py-3.5">
                <Bloom
                  protein={sumGrams([meal], "protein")}
                  carbs={sumGrams([meal], "carbs")}
                  fat={sumGrams([meal], "fat")}
                  scale={90}
                  className="size-14 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm capitalize text-ink-2">{type}</p>
                  <p className="font-medium leading-snug">{meal.name}</p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">
                  {meal.calories} <span className="text-sm font-normal text-ink-2">kcal</span>
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-xl bg-sunken p-6 md:p-8">
          <p className="max-w-sm text-ink-2">Generate the next seven days, or open the full plan to cook a favourite again.</p>
          <GenerateButton className="mt-5 max-w-xs" />
        </div>
      )}
    </section>
  );
}

/** Today's energy as dots. Nothing once the week is over. */
export function TodayDots({ days, createdAt }: TodayProps) {
  const dayNumber = usePlanDay(createdAt);
  const day = days.find((d) => d.day_number === dayNumber);
  if (!day) return null;
  const grams = {
    protein: sumGrams(day.meals, "protein"),
    carbs: sumGrams(day.meals, "carbs"),
    fat: sumGrams(day.meals, "fat"),
  };

  return (
    <section className="panel p-6">
      <h2 className="text-lg font-semibold">Today in dots</h2>
      <Bloom key={day.id} {...grams} className="mx-auto my-5 w-full max-w-56" />
      <p className="display text-4xl">
        {day.total_calories.toLocaleString("en-US")}
        <span className="ml-1.5 text-sm font-normal tracking-normal text-ink-2">kcal</span>
      </p>
      <MacroKey {...grams} className="mt-4" />
      <p className="mt-4 text-sm text-ink-3">One dot is 10 kcal.</p>
    </section>
  );
}

/** The sidebar's generate button, left out when TodayMenu already offers one. */
export function NextPlanButton({ days, createdAt }: TodayProps) {
  const dayNumber = usePlanDay(createdAt);
  return days.some((d) => d.day_number === dayNumber) ? <GenerateButton /> : null;
}
