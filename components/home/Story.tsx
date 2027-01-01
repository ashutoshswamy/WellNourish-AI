"use client";

import { useEffect, useRef, useState } from "react";
import { MacroKey } from "@/components/global/Bloom";
import { DOT_KCAL, macroDots, seed, type Grams } from "@/lib/macros";

// Sample targets. 4P + 4C + 9F equals kcal exactly, so the dots always add up.
const goals: ({ label: string; kcal: number } & Grams)[] = [
  { label: "Lose fat", kcal: 1800, protein: 160, carbs: 155, fat: 60 },
  { label: "Maintain", kcal: 2200, protein: 140, carbs: 230, fat: 80 },
  { label: "Gain muscle", kcal: 2800, protein: 200, carbs: 320, fat: 80 },
];
const MAX = 280;

const meals = [
  { name: "Breakfast", upTo: 0.22, x: 0.26, y: 0.23 },
  { name: "Lunch", upTo: 0.54, x: 0.74, y: 0.23 },
  { name: "Snack", upTo: 0.67, x: 0.26, y: 0.72 },
  { name: "Dinner", upTo: 1, x: 0.74, y: 0.72 },
];
// Golden-ratio steps spread every macro evenly across the four meals
const mealOf = (i: number) => {
  const t = (i * 0.618034) % 1;
  return meals.findIndex((m) => t < m.upTo);
};

const groceries = ["Chicken thighs, 1.2 kg", "Salmon fillets, 4", "Greek yogurt, 1 kg", "Baby spinach, 2 bags", "Quinoa, 500 g", "Sweet potatoes, 6"];
const TICKED = 2;
const rowY = (row: number) => 0.1 + row * 0.155;

const captions = ["One dot is 10 kcal", "One dot is 10 kcal", "One dot is 70 kcal", "Sample grocery list"];

// Distance from the centre and dot size, inside to outside
const RING = [[0.276, 0.0095], [0.318, 0.0118], [0.364, 0.0141], [0.414, 0.0164], [0.468, 0.0187]];

type Target = { x: number; y: number; r: number };

/** Where each of the n dots belongs in a stage, in a unit square. */
function layout(stage: number, n: number): Target[] {
  const taken = new Array(7).fill(0);
  return Array.from({ length: n }, (_, i) => {
    if (stage === 1) {
      const m = mealOf(i);
      const [sx, sy] = seed(taken[m]++);
      return { x: meals[m].x + sx * 0.0215, y: meals[m].y + sy * 0.0215, r: 0.0138 };
    }
    if (stage === 2) {
      const day = i % 7;
      const k = Math.floor(i / 7);
      return { x: 0.08 + day * 0.14 + ((k % 3) - 1) * 0.036, y: 0.72 - Math.floor(k / 3) * 0.036, r: 0.0145 };
    }
    if (stage === 3) {
      const row = i % 6;
      const k = Math.floor(i / 6);
      if (k < 12) {
        const [sx, sy] = row < TICKED ? seed(k).map((v) => v * 0.0085) : [Math.cos((k / 12) * 2 * Math.PI) * 0.028, Math.sin((k / 12) * 2 * Math.PI) * 0.028];
        return { x: 0.05 + sx, y: rowY(row) + sy, r: row < TICKED ? 0.0085 : 0.0058 };
      }
      const onLine = Math.ceil((n - row) / 6) - 12;
      return { x: 0.13 + ((k - 12) / Math.max(onLine - 1, 1)) * 0.85, y: rowY(row) + 0.075, r: 0.0042 };
    }
    // A ring of spokes filled clockwise from the top, so each macro is an arc as long as its share of the day
    const ring = i % RING.length;
    const angle = (Math.floor(i / RING.length) / Math.ceil(n / RING.length)) * 2 * Math.PI - Math.PI / 2 + ring * 0.05;
    const [dist, r] = RING[ring];
    return { x: 0.5 + Math.cos(angle) * dist, y: 0.5 + Math.sin(angle) * dist, r };
  });
}

export function Story({ children }: { children: React.ReactNode }) {
  const [goalIdx, setGoalIdx] = useState(1);
  const [stage, setStage] = useState(0);
  const goal = goals[goalIdx];
  const dots = goal.kcal / DOT_KCAL;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beatsRef = useRef<HTMLDivElement>(null);
  // What the animation loop should be heading for; refreshed without restarting it
  const scene = useRef({ stage, goal, targets: layout(0, dots), wake: () => {} });

  useEffect(() => {
    scene.current.stage = stage;
    scene.current.goal = goal;
    scene.current.targets = layout(stage, dots);
    scene.current.wake();
  }, [stage, goal, dots]);

  // The beat crossing a line 60% down the screen sets the stage
  useEffect(() => {
    const beats = [...(beatsRef.current?.querySelectorAll<HTMLElement>(".beat") ?? [])];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setStage(beats.indexOf(e.target as HTMLElement))),
      { rootMargin: "-60% 0px -39% 0px" },
    );
    beats.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const p = Array.from({ length: MAX }, () => ({ x: 0.5, y: 0.5, r: 0, vx: 0, vy: 0 }));
    const pointer = { x: -1, y: -1 };
    let size = 0;
    let colors: string[] = [];
    let frame = 0;
    let last = 0;
    let clock = 0;
    let visible = false;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      clock += dt;
      const { stage, goal, targets } = scene.current;
      const n = macroDots(goal);
      const snap = still.matches;
      const turn = snap ? 0 : clock * 0.04;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);

      ctx.clearRect(0, 0, size, size);
      for (let i = 0; i < MAX; i++) {
        const d = p[i];
        const to = targets[i];
        let tx = to?.x ?? d.x;
        let ty = to?.y ?? d.y;
        let tr = to?.r ?? 0;

        if (!snap) {
          if (clock < i * 0.0035) continue; // the opening: dots arrive from the centre outwards
          if (to && stage === 0) {
            const ox = tx - 0.5;
            const oy = ty - 0.5;
            tx = 0.5 + ox * cos - oy * sin;
            ty = 0.5 + ox * sin + oy * cos;
            // A swell that travels round the ring
            tr *= 1 + 0.16 * Math.sin(clock * 1.2 - Math.atan2(oy, ox) * 2);
          } else if (to && stage < 3) {
            tr *= 1 + 0.07 * Math.sin(clock * 1.6 + i);
          }
          const px = tx - pointer.x;
          const py = ty - pointer.y;
          const dist = Math.hypot(px, py) || 1;
          if (pointer.x >= 0 && dist < 0.16) {
            const push = (0.16 - dist) * 0.45;
            tx += (px / dist) * push;
            ty += (py / dist) * push;
          }
          // Springs of slightly different stiffness, so a regroup flows instead of sliding as a block
          const k = 46 + (i % 9) * 7;
          const c = 1.75 * Math.sqrt(k);
          d.vx += ((tx - d.x) * k - d.vx * c) * dt;
          d.vy += ((ty - d.y) * k - d.vy * c) * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.r += (tr - d.r) * Math.min(dt * 8, 1);
        } else {
          d.x = tx;
          d.y = ty;
          d.r = tr;
        }

        if (d.r < 0.0005) continue;
        // On the grocery list the dots are pen strokes, not macros
        ctx.fillStyle = colors[stage === 3 || i < n.protein ? 0 : i < n.protein + n.carbs ? 1 : 2];
        ctx.beginPath();
        ctx.arc(d.x * size, d.y * size, d.r * size, 0, 7);
        ctx.fill();
      }
      frame = visible && !snap ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      if (frame || !visible || !size) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    scene.current.wake = wake;

    const readColors = () => {
      const css = getComputedStyle(canvas);
      colors = ["--protein", "--carbs", "--fat"].map((v) => css.getPropertyValue(v).trim());
      wake();
    };
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      size = canvas.clientWidth;
      canvas.width = canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wake();
    });
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - box.left) / box.width;
      pointer.y = (e.clientY - box.top) / box.height;
    };
    const leave = () => {
      pointer.x = pointer.y = -1;
    };

    readColors();
    ro.observe(canvas);
    io.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    window.addEventListener("themechange", readColors);
    dark.addEventListener("change", readColors);
    still.addEventListener("change", wake);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      window.removeEventListener("themechange", readColors);
      dark.removeEventListener("change", readColors);
      still.removeEventListener("change", wake);
    };
  }, []);

  const perMeal = meals.map((_, m) => Array.from({ length: dots }, (_, i) => mealOf(i)).filter((x) => x === m).length * DOT_KCAL);

  return (
    <section className="grid sideways:grid-cols-2 sideways:gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-12">
      <div className="sticky top-16 z-10 sideways:order-2 sideways:mx-0 sideways:self-start sideways:px-0 -mx-4 flex flex-col items-center bg-paper px-4 pb-4 pt-2 sm:-mx-6 sm:px-6 lg:order-2 lg:mx-0 lg:min-h-[calc(100svh-4rem)] lg:self-start lg:bg-transparent lg:px-0 lg:py-4">
        <div className="flex w-full flex-col items-center lg:flex-1 lg:justify-center lg:rounded-panel lg:bg-accent-soft lg:p-8">
        <div className="@container relative aspect-square w-[min(100%,30svh)] sideways:w-[min(100%,calc(100svh-11rem))] lg:w-[clamp(13rem,calc(100svh-22rem),100%)]">
          <canvas ref={canvasRef} aria-hidden className="size-full" />
          <div aria-hidden className="pointer-events-none text-[0.6875rem] font-medium leading-tight sm:text-sm">
            <div className="stage-labels" data-on={stage === 0}>
              <p className="inset-0 grid place-content-center text-center">
                <span key={goal.kcal} className="tick display block text-[15cqw] leading-none tabular-nums">{goal.kcal.toLocaleString("en-US")}</span>
                <span className="mt-[1.5cqw] text-[max(0.75rem,3.5cqw)] font-normal text-ink-2">kcal a day</span>
              </p>
            </div>
            <div className="stage-labels" data-on={stage === 1}>
              {meals.map((m, i) => (
                <p key={m.name} className="w-1/2 text-center" style={{ left: `${(m.x - 0.25) * 100}%`, top: `${(m.y + 0.215) * 100}%` }}>
                  {m.name} <span className="tabular-nums text-ink-2">{perMeal[i]}</span>
                </p>
              ))}
            </div>
            <div className="stage-labels" data-on={stage === 2}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                <p key={d} className="w-[14%] text-center text-ink-2" style={{ left: `${1 + i * 14}%`, top: "76%" }}>
                  {d}
                </p>
              ))}
            </div>
            <div className="stage-labels" data-on={stage === 3}>
              {groceries.map((g, i) => (
                <p key={g} className={`-mt-[0.6em] sm:text-base ${i < TICKED ? "text-ink-2 line-through" : ""}`} style={{ left: "13%", top: `${rowY(i) * 100}%` }}>
                  {g}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2 w-full max-w-md lg:mt-5">
          <MacroKey {...goal} className="hidden lg:grid" />
          <div role="group" aria-label="Sample goal" className="flex justify-center gap-1 rounded-full bg-sunken p-1 lg:mt-5 lg:bg-surface">
            {goals.map((g, i) => (
              <button key={g.label} type="button" className="choice flex-1 whitespace-nowrap px-2 max-[20rem]:px-1 max-[20rem]:text-xs sideways:text-xs not-aria-pressed:not-hover:bg-transparent" aria-pressed={i === goalIdx} onClick={() => setGoalIdx(i)}>
                {g.label}
              </button>
            ))}
          </div>
          <p key={stage} className="tick mt-2 text-center text-xs text-ink-2 lg:mt-4 lg:text-sm">
            {/* The ring shows the total itself */}
            {stage > 0 && `${goal.kcal.toLocaleString("en-US")} kcal a day. `}
            {captions[stage]}.
          </p>
        </div>
        </div>
      </div>

      <div ref={beatsRef} className="sideways:order-1 lg:order-1">
        {children}
      </div>
    </section>
  );
}
