"use client";

import { useState } from "react";
import { ACTIVITY_MULTIPLIERS, maintenanceCalories, type ActivityLevel } from "@/lib/calories";
import { DOT_KCAL, seed } from "@/lib/macros";

const sliders = [
  { key: "age", label: "Age", unit: "years", min: 18, max: 80 },
  { key: "weight_kg", label: "Weight", unit: "kg", min: 40, max: 140 },
  { key: "height_cm", label: "Height", unit: "cm", min: 140, max: 205 },
] as const;

// Enough dots for the highest total the sliders can reach (4,932 kcal)
const MAX = 494;
const half = Math.sqrt(MAX) + 1;
const points = Array.from({ length: MAX }, (_, i) => seed(i).map((v) => v.toFixed(2)));

/** The same formula the app uses to set a real target, open for anyone to try. */
export function Calculator() {
  const [body, setBody] = useState({ age: 32, weight_kg: 72, height_cm: 172 });
  const [gender, setGender] = useState<"Male" | "Female">("Female");
  const [activity, setActivity] = useState<ActivityLevel>("Moderate");
  const kcal = Math.round(maintenanceCalories({ ...body, gender, activity_level: activity }));
  const dots = Math.round(kcal / DOT_KCAL);

  return (
    <section id="your-target" className="grid scroll-mt-24 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
      <div className="relative mx-auto aspect-square w-full max-w-[22rem] lg:max-w-[30rem]">
        <svg aria-hidden viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`} className="size-full">
          <g className="bloom-turn">
            {points.map(([x, y], i) => (
              <circle key={i} className="calc-dot" data-off={i >= dots || undefined} cx={x} cy={y} r={0.62} fill="var(--accent)" />
            ))}
          </g>
        </svg>
        <p className="absolute left-1/2 top-1/2 grid size-32 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full bg-paper text-center">
          <output className="display text-4xl" htmlFor="age weight_kg height_cm">{kcal.toLocaleString("en-US")}</output>
          <span className="mt-1 text-sm text-ink-2">kcal a day</span>
        </p>
      </div>

      <div>
        <h2 className="reveal display h-section">A target from your own numbers.</h2>
        <p className="mt-4 max-w-md leading-relaxed text-ink-2">
          Move the sliders to see what holds your weight steady. Your goal then moves it up or down.
        </p>

        <div className="mt-8 max-w-lg">
          {sliders.map((s) => (
            <div key={s.key}>
              <div className="flex items-baseline justify-between">
                <label htmlFor={s.key} className="text-sm font-medium text-ink-2">{s.label}</label>
                <span className="font-semibold tabular-nums">
                  {body[s.key]} <span className="text-sm font-normal text-ink-2">{s.unit}</span>
                </span>
              </div>
              <input
                id={s.key}
                type="range"
                className="slider"
                min={s.min}
                max={s.max}
                value={body[s.key]}
                aria-valuetext={`${body[s.key]} ${s.unit}`}
                style={{ "--fill": `${((body[s.key] - s.min) / (s.max - s.min)) * 100}%` } as React.CSSProperties}
                onChange={(e) => setBody({ ...body, [s.key]: e.target.valueAsNumber })}
              />
            </div>
          ))}

          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Sex">
            {(["Female", "Male"] as const).map((g) => (
              <button key={g} type="button" className="choice" aria-pressed={gender === g} onClick={() => setGender(g)}>{g}</button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Activity level">
            {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((a) => (
              <button key={a} type="button" className="choice" aria-pressed={activity === a} onClick={() => setActivity(a)}>
                {a.charAt(0) + a.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <p className="mt-5 text-sm text-ink-3">An estimate from the Mifflin-St Jeor equation, not medical advice.</p>
        </div>
      </div>
    </section>
  );
}
