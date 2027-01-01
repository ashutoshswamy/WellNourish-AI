import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getMetrics, getPlan, listPlans, listWeights } from "@/lib/db";
import Link from "next/link";
import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import { dailyCalorieTarget } from "@/lib/calories";

import { GenerateButton } from "@/components/dashboard/GenerateButton";
import { NextPlanButton, TodayDots, TodayMenu } from "@/components/dashboard/Today";
import { WeightTrend } from "@/components/dashboard/WeightTrend";
import { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Dashboard",
  description: "View and manage your AI-generated meal plans and health metrics.",
};

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { userId } = await auth.protect();

  const [user, metrics, activePlan, recentPlans, weights] = await Promise.all([
    currentUser(),
    getMetrics(userId),
    getPlan(userId),
    listPlans(userId, 3),
    listWeights(userId),
  ]);

  if (!metrics) redirect("/profile");

  const today = activePlan && { days: activePlan.plan_days, createdAt: activePlan.created_at };

  const heightM = metrics.height_cm / 100;
  const bmi = (metrics.weight_kg / (heightM * heightM)).toFixed(1);

  const firstName = user?.firstName;

  return (
    <div className="py-10 md:py-14">
      <header className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display h-page">Hello{firstName ? `, ${firstName}` : ""}.</h1>
          <p className="mt-2 text-ink-2">
            {activePlan ? `Your current plan started ${fmtDate(activePlan.start_date)}.` : "No active plan yet. Generate one to fill your week."}
          </p>
        </div>
        <Link href="/profile" className="btn btn-secondary">
          Edit profile
        </Link>
      </header>

      {/* Targets strip */}
      <dl className="rise panel mt-8 grid grid-cols-2 divide-line sm:grid-cols-3 md:grid-cols-4 md:divide-x [&>div]:p-4 sm:[&>div]:p-5">
        <div className="col-span-2 border-b border-line sm:col-span-3 md:col-span-1 md:border-b-0">
          <dt className="text-sm text-ink-2">Daily target</dt>
          <dd className="display mt-1 text-4xl">
            {metrics.daily_calorie_target ? Number(metrics.daily_calorie_target).toLocaleString("en-US") : "-"}
            <span className="ml-1.5 text-sm font-normal tracking-normal text-ink-2">kcal</span>
          </dd>
          {dailyCalorieTarget(metrics).raised && (
            <dd className="mt-1.5 text-sm text-ink-2">Raised to a safe minimum. Your chosen pace would go lower.</dd>
          )}
        </div>
        <Stat label="Weight" value={`${metrics.weight_kg} kg`} />
        <Stat label="Goal" value={metrics.health_goal} />
        <Stat label="Weekly pace" value={metrics.weekly_goal} />
      </dl>

      <div className="rise mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          {today ? (
            <TodayMenu {...today} />
          ) : (
            <section className="panel p-6 md:p-7">
              <h2 className="text-lg font-semibold">Your week starts here</h2>
              <div className="mt-6 rounded-xl bg-sunken p-6 md:p-8">
                <p className="max-w-sm text-ink-2">
                  We&apos;ll turn your targets into seven days of meals, recipes and a grocery list. Takes under a minute.
                </p>
                <GenerateButton className="mt-5 max-w-xs" />
              </div>
            </section>
          )}

          <WeightTrend logs={weights} goal={metrics.target_weight} />

          {recentPlans.length > 0 && (
            <section className="panel p-6 md:p-7">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Recent plans</h2>
                <Link href="/history" className="-my-3 py-3 text-sm font-semibold">
                  View all
                </Link>
              </div>
              <ul className="mt-3 divide-y divide-line">
                {recentPlans.map((plan) => (
                  <li key={plan.id}>
                    <Link href={`/plan?id=${plan.id}`} className="group flex items-center justify-between gap-4 py-3.5">
                      <span className="min-w-0">
                        <span className="block font-medium group-hover:underline">Weekly meal plan</span>
                        <span className="text-sm text-ink-3">{fmtDate(plan.created_at)}</span>
                      </span>
                      {plan.status === "active" && (
                        <span className="badge">Active</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          {today && <TodayDots {...today} />}

          <section className="panel p-6">
            <h2 className="text-lg font-semibold">Body</h2>
            <dl className="mt-3 divide-y divide-line text-sm">
              <Row label="BMI" value={bmi} />
              <Row label="Height" value={`${metrics.height_cm} cm`} />
              <Row label="Activity" value={metrics.activity_level} />
            </dl>
            {metrics.allergies && (
              <div className="mt-4 rounded-xl bg-danger-soft p-3.5 text-sm">
                <p className="font-semibold text-danger">Allergies</p>
                <p className="mt-0.5 text-ink">{metrics.allergies}</p>
              </div>
            )}
          </section>

          {today && (
            <section className="flex flex-col gap-3">
              <Link href="/shopping-list" className="btn btn-secondary w-full">
                <ShoppingCartIcon className="size-4" /> Grocery list
              </Link>
              <NextPlanButton {...today} />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-1 text-base font-semibold leading-snug wrap-anywhere sm:text-lg">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-ink-2">{label}</dt>
      <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
    </div>
  );
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
