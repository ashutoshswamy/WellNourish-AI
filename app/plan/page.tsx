import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getPlan } from "@/lib/db";
import Link from "next/link";
import { ArrowLeftIcon, ArrowPathIcon, ShoppingCartIcon } from "@heroicons/react/24/outline";
import { PlanClient } from "@/components/plan/PlanClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Meal Plan Details",
  description:
    "View the detailed recipes, nutrition information, and portions for your 7-day meal plan.",
};

export const dynamic = "force-dynamic";

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { userId } = await auth.protect();

  const activePlan = await getPlan(userId, (await searchParams).id);
  if (!activePlan) redirect("/dashboard");

  return (
    <div className="py-10 md:py-14">
      <Link href="/dashboard" className="rise inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeftIcon className="size-4" /> Dashboard
      </Link>
      <header className="rise mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display h-page">Your weekly menu</h1>
          <p className="mt-2 text-ink-2">
            Generated{" "}
            {new Date(activePlan.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/shopping-list" className="btn btn-secondary">
            <ShoppingCartIcon className="size-4" /> Grocery list
          </Link>
          <Link href="/dashboard" className="btn btn-secondary">
            <ArrowPathIcon className="size-4" /> New plan
          </Link>
        </div>
      </header>

      <PlanClient plan={activePlan} />
    </div>
  );
}
