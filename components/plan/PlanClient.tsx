"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowPathIcon, ArrowsRightLeftIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { sileo } from "sileo";
import { Bloom, MacroKey } from "@/components/global/Bloom";
import type { Plan } from "@/lib/db";
import { sumGrams } from "@/lib/macros";
import { usePlanDay } from "@/lib/use-plan-day";

const mealOrder = [
  { type: "breakfast", label: "Breakfast" },
  { type: "lunch", label: "Lunch" },
  { type: "snacks", label: "Snacks" },
  { type: "dinner", label: "Dinner" },
];

export function PlanClient({ plan }: { plan: Plan }) {
  const router = useRouter();
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [swapError, setSwapError] = useState<{ id: string; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const planDay = usePlanDay(plan.created_at);
  const isActive = plan.status === "active";

  const days = [...(plan.plan_days)].sort((a, b) => a.day_number - b.day_number);
  const todayIdx = isActive ? days.findIndex((d) => d.day_number === planDay) : -1;
  const activeDayIdx = pickedIdx ?? Math.max(todayIdx, 0);
  const currentDay = days[activeDayIdx];

  const swapMeal = (mealId: string) => {
    // Outside the transition: state set inside it would not show until the swap is over
    setSwappingId(mealId);
    setSwapError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/plans/swap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planId: plan.id, mealId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Couldn't swap that meal. Please try again.");
        sileo.success({ title: "Meal swapped", description: `${data.name} is in, and your grocery list is updated.` });
        // Stays pending until the refreshed plan is on screen
        startTransition(() => router.refresh());
      } catch (err) {
        const message = err instanceof TypeError ? "Couldn't reach the server. Check your connection and try again." : (err as Error).message;
        startTransition(() => setSwapError({ id: mealId, message }));
      }
    });
  };

  if (!currentDay) return null;
  const grams = {
    protein: sumGrams(currentDay.meals, "protein"),
    carbs: sumGrams(currentDay.meals, "carbs"),
    fat: sumGrams(currentDay.meals, "fat"),
  };

  return (
    <div className="rise mt-10">
      {/* Week strip */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-2" role="tablist" aria-label="Days">
          {days.map((day, idx) => (
            <button
              key={day.id}
              role="tab"
              aria-selected={activeDayIdx === idx}
              onClick={() => setPickedIdx(idx)}
              className="choice shrink-0 flex-col gap-0 px-5 py-2 leading-snug"
            >
              <span className="font-semibold">{idx === todayIdx ? "Today" : `Day ${day.day_number}`}</span>
              <span className="text-xs tabular-nums">{day.total_calories} kcal</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
        {/* Day summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Bloom key={currentDay.id} {...grams} className="w-full max-w-56" />
          <p className="mt-5">
            <span key={currentDay.id} className="tick display inline-block text-4xl">{currentDay.total_calories.toLocaleString("en-US")}</span>
            <span className="ml-1.5 text-sm text-ink-2">kcal on day {currentDay.day_number}</span>
          </p>
          <MacroKey {...grams} className="mt-4" />
          <p className="mt-4 text-sm text-ink-3">One dot is 10 kcal.</p>
        </aside>

        {/* Meals */}
        <div key={currentDay.id} className="tick flex flex-col gap-4">
          {mealOrder.map((meta) => {
            const meal = currentDay.meals.find((m) => m.meal_type === meta.type);
            if (!meal) return null;
            return (
              <details key={meal.id} className="panel group">
                <summary className="block cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <div className="flex items-start gap-4 p-5">
                    <div className="min-w-0 flex-1">
                      <p className="mb-1.5 text-sm tabular-nums text-ink-2">{meta.label}, {meal.calories} kcal</p>
                      <h3 className="display text-2xl">{meal.name}</h3>
                      <p className="mt-2 text-ink-2">{meal.description}</p>
                      <p className="mt-3 text-sm tabular-nums text-ink-2">
                        {[meal.protein && `${meal.protein} protein`, meal.carbs && `${meal.carbs} carbs`, meal.fat && `${meal.fat} fat`].filter(Boolean).join(", ")}
                      </p>
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken transition-transform group-open:rotate-180">
                      <ChevronDownIcon className="size-4" />
                      <span className="sr-only">Show recipe</span>
                    </span>
                  </div>
                </summary>

                <div className="answer mx-5 mb-6 grid gap-8 border-t border-line pt-5 md:grid-cols-[1fr_1.4fr]">
                  <div>
                    <h4 className="text-sm text-ink-2">Ingredients</h4>
                    <ul className="mt-3 space-y-2">
                      {meal.ingredients.map((ing, i) => (
                        <li key={i}>{ing}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm text-ink-2">Preparation</h4>
                    <p className="mt-3 whitespace-pre-wrap leading-relaxed text-ink-2">{meal.instructions}</p>
                  </div>
                  {isActive && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:col-span-2">
                      <button
                        type="button"
                        onClick={() => swapMeal(meal.id)}
                        disabled={pending}
                        aria-busy={pending && swappingId === meal.id}
                        className="btn btn-secondary"
                      >
                        {pending && swappingId === meal.id ? <ArrowPathIcon className="size-4 animate-spin" /> : <ArrowsRightLeftIcon className="size-4" />}
                        {pending && swappingId === meal.id ? "Finding a new meal…" : "Swap this meal"}
                      </button>
                      {swapError?.id === meal.id && (
                        <p role="alert" className="text-sm text-danger">
                          {swapError.message}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </div>
  );
}
