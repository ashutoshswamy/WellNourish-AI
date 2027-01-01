"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useUser } from "@clerk/nextjs";
import { Bloom, MacroKey } from "@/components/global/Bloom";
import { Calculator } from "@/components/home/Calculator";
import { Story } from "@/components/home/Story";

const allergens = ["Milk", "Egg", "Wheat", "Soy", "Peanut", "Tree nut", "Fish", "Shellfish", "Sesame"] as const;
type Allergen = (typeof allergens)[number];

// Sample data. Fat derived from kcal - 4P - 4C so every row adds up.
type Meal = {
  name: string; kcal: number; protein: number; carbs: number; fat: number;
  desc: string; ingredients: string[]; contains: Allergen[];
};
// Each meal carries an allergen-free alternative the planner swaps in when something it contains is avoided.
const sampleDay: (Meal & { type: string; time: string; alt: Meal })[] = [
  {
    type: "Breakfast", time: "8:00", name: "Spinach & feta egg wrap", kcal: 420, protein: 28, carbs: 38, fat: 17,
    desc: "Scrambled eggs and wilted spinach in a whole-wheat wrap, finished with feta and hot sauce.",
    ingredients: ["2 eggs", "Whole-wheat wrap", "Baby spinach", "Feta, 30 g", "Hot sauce"],
    contains: ["Milk", "Egg", "Wheat"],
    alt: {
      name: "Oats with banana & chia", kcal: 410, protein: 14, carbs: 66, fat: 10,
      desc: "Rolled oats simmered in oat milk, topped with sliced banana and chia seeds.",
      ingredients: ["Rolled oats, 60 g", "Banana", "Chia seeds, 10 g", "Oat milk, 200 ml"],
      contains: [],
    },
  },
  {
    type: "Lunch", time: "12:30", name: "Grilled chicken bowl", kcal: 680, protein: 48, carbs: 62, fat: 27,
    desc: "Brown rice, grilled chicken thigh and roasted sweet potato with avocado and a lime-tahini dressing.",
    ingredients: ["Chicken thigh, 150 g", "Brown rice, 1 cup", "Sweet potato", "Half an avocado", "Lime-tahini"],
    contains: ["Sesame"],
    alt: {
      name: "Lemon chicken rice bowl", kcal: 648, protein: 46, carbs: 62, fat: 24,
      desc: "Brown rice, grilled chicken thigh and roasted sweet potato with avocado and a lemon-olive oil dressing.",
      ingredients: ["Chicken thigh, 150 g", "Brown rice, 1 cup", "Sweet potato", "Half an avocado", "Lemon & olive oil"],
      contains: [],
    },
  },
  {
    type: "Snack", time: "16:00", name: "Greek yogurt & berries", kcal: 280, protein: 18, carbs: 30, fat: 10,
    desc: "Thick yogurt with mixed berries, a handful of walnuts and a little raw honey.",
    ingredients: ["Greek yogurt, 170 g", "Mixed berries", "Walnuts, 15 g", "Raw honey"],
    contains: ["Milk", "Tree nut"],
    alt: {
      name: "Apple & sunflower butter", kcal: 259, protein: 8, carbs: 32, fat: 11,
      desc: "Crisp apple slices with sunflower seed butter and a pinch of cinnamon.",
      ingredients: ["Apple", "Sunflower seed butter, 25 g", "Cinnamon"],
      contains: [],
    },
  },
  {
    type: "Dinner", time: "19:30", name: "Salmon with roasted veg", kcal: 770, protein: 48, carbs: 55, fat: 40,
    desc: "Pan-seared salmon over roasted broccoli and bell pepper, served with quinoa.",
    ingredients: ["Salmon fillet, 160 g", "Quinoa, 1 cup", "Broccoli", "Bell pepper", "Olive oil"],
    contains: ["Fish"],
    alt: {
      name: "Chicken thigh with roasted veg", kcal: 762, protein: 50, carbs: 55, fat: 38,
      desc: "Roasted chicken thigh over broccoli and bell pepper, served with quinoa.",
      ingredients: ["Chicken thigh, 180 g", "Quinoa, 1 cup", "Broccoli", "Bell pepper", "Olive oil"],
      contains: [],
    },
  },
];

const beats = [
  { title: "Four meals a day.", desc: "Your target is split across breakfast, lunch, dinner and a snack. Each comes with a recipe and portions." },
  { title: "Seven days on target.", desc: "Different food every day, planned around the same number. Goals changed? Make a new week, up to one an hour." },
  { title: "One list for the shop.", desc: "Ingredients from the whole week are combined into a single grocery list. Tick it off as you go." },
];

const promises = ["Free, with no credit card", "Health metrics encrypted at rest", "Your data is never sold"];

const faqs = [
  { q: "Is WellNourish AI free?", a: "Yes. Meal plans and grocery lists are free and no credit card is needed. You can generate one new plan per hour." },
  { q: "How does the AI meal planner work?", a: "You enter your age, sex, weight, height, activity level, goal, diet and allergies. WellNourish AI sets a daily calorie target, then uses Google Gemini to write seven days of breakfast, lunch, dinner and snacks with macros and recipes." },
  { q: "Can it plan around food allergies and diets?", a: "Yes. The planner is told to leave out the allergens you list and to follow your diet, such as vegan or ketogenic. AI can make mistakes, so always check every ingredient yourself if you have an allergy." },
  { q: "Does the meal plan include a grocery list?", a: "Yes. The ingredients for the whole week are gathered into one list you can tick off while you shop." },
  { q: "Can I change a meal I don't like?", a: "Yes. Open any meal in your current plan and swap it. The new meal is the same type and close to the same calories, and your grocery list updates to match." },
  { q: "Can I delete my data?", a: "Yes. You can delete single plans, or your whole account and everything stored with it, from your profile." },
  { q: "Is this medical advice?", a: "No. WellNourish AI gives general nutrition information and does not replace a doctor or dietitian. Ask a qualified professional before changing your diet, especially if you are pregnant or have a medical condition." },
];

export function HomeClient() {
  const { isSignedIn } = useUser();
  const cta = isSignedIn ? { href: "/dashboard", label: "Open dashboard" } : { href: "/sign-up", label: "Build my plan" };

  return (
    <div className="flex flex-col gap-28 pb-16 md:gap-44 md:pb-24">
      <Story>
        <div className="beat flex flex-col justify-center pb-24 pt-4 lg:min-h-[calc(100svh-4rem)] lg:py-10">
          <div>
            <h1 className="rise display text-[clamp(2.5rem,4.7vw,4.25rem)]">Your week of meals, worked out.</h1>
            <p className="rise mt-5 max-w-md text-lg leading-relaxed text-ink-2">
              A free AI meal planner. Enter your goal and allergies, get seven days of meals, macros and one grocery list.
            </p>
            <div className="rise mt-7 flex flex-wrap gap-3">
              <Link href={cta.href} className="btn btn-primary group">
                {cta.label}
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a href="#sample-day" className="btn btn-secondary">See a sample day</a>
            </div>
          </div>
        </div>
        {beats.map((b) => (
          <div key={b.title} className="beat flex min-h-[62svh] flex-col justify-start pt-8 lg:min-h-[90svh] lg:justify-center lg:pt-0">
            <div>
              <h2 className="display h-section">{b.title}</h2>
              <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-2">{b.desc}</p>
            </div>
          </div>
        ))}
      </Story>

      <SampleDay />
      <Calculator />

      {/* Questions: native disclosure, answers stay in the HTML for crawlers */}
      <section className="mx-auto w-full max-w-3xl">
        <h2 className="reveal display h-section">Questions, answered.</h2>
        <div className="mt-8 divide-y divide-line">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-lg font-medium">{f.q}</h3>
                <PlusIcon aria-hidden className="size-5 shrink-0 text-ink-3 transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="answer max-w-[65ch] pb-6 leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="reveal flex flex-col items-center rounded-panel bg-accent-soft px-6 py-16 text-center md:py-24">
        <h2 className="display max-w-2xl text-[clamp(2.25rem,5vw,4rem)]">Know what you&rsquo;re eating this week.</h2>
        <Link href={cta.href} className="btn btn-primary group mt-8">
          {cta.label}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <ul className="mt-10 flex flex-col gap-x-8 gap-y-3 text-sm text-ink-2 sm:flex-row sm:flex-wrap sm:justify-center">
          {promises.map((p) => (
            <li key={p} className="flex items-center gap-2">
              <CheckIcon aria-hidden className="size-4 text-accent" />
              {p}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function SampleDay() {
  const [idx, setIdx] = useState(1);
  const [avoid, setAvoid] = useState<Set<Allergen>>(new Set());
  const clashOf = (m: Meal) => m.contains.filter((a) => avoid.has(a));
  // What the planner would actually serve: the sample meal, or its safe alternative
  const day = sampleDay.map((m) => {
    const hit = clashOf(m);
    return hit.length ? { ...m.alt, type: m.type, time: m.time, swappedFrom: m.name, hit } : { ...m, swappedFrom: null, hit };
  });
  const meal = day[idx];
  const swappedCount = day.filter((m) => m.swappedFrom !== null).length;
  const sum = (k: "kcal" | "protein" | "carbs" | "fat") => day.reduce((t, m) => t + m[k], 0);

  function toggle(a: Allergen) {
    setAvoid((cur) => {
      const next = new Set(cur);
      if (!next.delete(a)) next.add(a);
      return next;
    });
  }

  return (
    <section id="sample-day" className="scroll-mt-24">
      <h2 className="reveal display h-section">Tell it what you avoid.</h2>
      <p className="mt-4 max-w-md leading-relaxed text-ink-2">Here is a sample day. Mark an allergen and watch the meals change.</p>

      <div role="group" aria-label="I avoid" className="mt-7 flex flex-wrap gap-2">
        {allergens.map((a) => (
          <button key={a} type="button" className="choice" aria-pressed={avoid.has(a)} onClick={() => toggle(a)}>
            {a}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-4 flex min-h-6 flex-wrap items-center gap-x-4 text-sm tabular-nums text-ink-2">
        {avoid.size === 0
          ? `Nothing avoided. The day is ${sum("kcal").toLocaleString("en-US")} kcal.`
          : `${swappedCount} of ${day.length} meals swapped. The day is now ${sum("kcal").toLocaleString("en-US")} kcal.`}
        {avoid.size > 0 && (
          <button type="button" className="link font-medium" onClick={() => setAvoid(new Set())}>Clear all</button>
        )}
      </p>

      <div className="panel mt-6 grid overflow-clip lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div
          className="flex flex-col gap-1 border-b border-line p-2 sm:p-3 lg:border-b-0 lg:border-r"
          role="tablist"
          aria-orientation="vertical"
          aria-label="Meals in the sample day"
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const next = (idx + step + day.length) % day.length;
            setIdx(next);
            e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
          }}
        >
          {day.map((m, i) => (
            <button
              key={m.type}
              id={`meal-tab-${i}`}
              role="tab"
              aria-selected={i === idx}
              aria-controls="sample-meal"
              tabIndex={i === idx ? 0 : -1}
              onClick={() => setIdx(i)}
              className={`flex flex-1 items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-left transition-colors duration-200 ${
                i === idx ? "bg-accent-soft" : "hover:bg-sunken"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-sm text-ink-2">{m.type}, {m.time}</span>
                <span key={m.name} className="tick mt-0.5 block font-semibold leading-snug">{m.name}</span>
                {m.swappedFrom && <span className="mt-0.5 block text-sm text-ink-2 line-through">{m.swappedFrom}</span>}
              </span>
              <span className="shrink-0 text-sm tabular-nums text-ink-2">{m.kcal} kcal</span>
            </button>
          ))}
        </div>

        <div id="sample-meal" role="tabpanel" aria-labelledby={`meal-tab-${idx}`} className="min-w-0 p-6 sm:p-9">
          <div key={meal.name} className="tick">
            <div className="flex items-start justify-between gap-6">
              <div>
                <h3 className="display text-[clamp(1.75rem,3vw,2.5rem)]">{meal.name}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-ink-2">{meal.desc}</p>
              </div>
              <Bloom protein={meal.protein} carbs={meal.carbs} fat={meal.fat} scale={78} className="hidden size-36 shrink-0 sm:block" />
            </div>

            <div className="mt-7 flex flex-wrap items-end gap-x-10 gap-y-4">
              <p><span className="display text-4xl">{meal.kcal}</span> <span className="text-sm text-ink-2">kcal</span></p>
              <MacroKey protein={meal.protein} carbs={meal.carbs} fat={meal.fat} className="min-w-60" />
            </div>

            <h4 className="mt-8 text-sm text-ink-2">Ingredients</h4>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 font-medium">
              {meal.ingredients.map((ing) => <li key={ing}>{ing}</li>)}
            </ul>

            <p className="mt-6 text-sm text-ink-2">
              {meal.swappedFrom
                ? `Swapped in because ${meal.swappedFrom} contains ${meal.hit.join(", ").toLowerCase()}.`
                : meal.contains.length
                ? `Contains ${meal.contains.join(", ").toLowerCase()}.`
                : "Contains none of the allergens above."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
