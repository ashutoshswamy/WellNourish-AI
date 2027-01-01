import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { deletePlan, getPlan, listPlans } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const planId = new URL(req.url).searchParams.get("id");
    if (planId) {
      const plan = await getPlan(userId, planId);
      if (!plan) return new NextResponse("Plan not found", { status: 404 });
      return NextResponse.json({ plan });
    }

    const [activePlan, recentPlans] = await Promise.all([getPlan(userId), listPlans(userId, 10)]);
    return NextResponse.json({ activePlan: activePlan ?? null, recentPlans });
  } catch (err) {
    console.error("Plans API GET error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const planId = new URL(req.url).searchParams.get("id");
    if (!planId) return new NextResponse("Missing plan id", { status: 400 });

    if (!(await deletePlan(userId, planId))) return new NextResponse("Plan not found", { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Plans API error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
