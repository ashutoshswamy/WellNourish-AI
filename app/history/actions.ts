"use server";

import { auth } from "@clerk/nextjs/server";
import { deletePlan } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function deletePlanAction(planId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  try {
    if (!(await deletePlan(userId, planId))) return { success: false, error: "Plan not found" };
  } catch (err) {
    console.error("Delete plan error:", err);
    return { success: false, error: "Failed to delete plan" };
  }

  revalidatePath("/history");
  revalidatePath("/dashboard");
  return { success: true };
}
