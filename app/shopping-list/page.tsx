import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getPlan, sql } from "@/lib/db";
import Link from "next/link";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { ShoppingListClient } from "@/components/shopping/ShoppingListClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Grocery Shopping List",
  description:
    "View the auto-generated grocery shopping list for your active 7-day meal plan.",
};

export const dynamic = "force-dynamic";

export default async function ShoppingListPage() {
  const { userId } = await auth.protect();

  const activePlan = await getPlan(userId);
  if (!activePlan) redirect("/dashboard");

  let items: { id: string; item_name: string; is_checked: boolean }[] = [];
  try {
    items = (await sql`
      select id, item_name, is_checked from shopping_items
      where user_id = ${userId} and plan_id = ${activePlan.id} order by id`) as typeof items;
  } catch (err) {
    console.error("Shopping list fetch error:", err);
  }

  return (
    <div className="mx-auto w-full max-w-2xl py-10 md:py-14">
      <Link href="/plan" className="rise inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeftIcon className="size-4" /> Weekly plan
      </Link>
      <h1 className="rise display mt-4 h-page">Grocery list</h1>
      <p className="rise mt-2 text-ink-2">Everything for this week&apos;s meals. Tick items off as you shop.</p>

      <ShoppingListClient initialItems={items} />
    </div>
  );
}
