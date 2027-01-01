import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getMetrics, sql } from "@/lib/db";
import { z } from "zod";
import { dailyCalorieTarget } from "@/lib/calories";

const userMetricsSchema = z.object({
  age: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : Number(val)),
    z.number().int().min(18, "Must be at least 18").max(120)
  ),
  gender: z.enum(["Male", "Female", "Other"]),
  weight_kg: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : Number(val)),
    z.number().positive("Must be greater than 0")
  ),
  height_cm: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : Number(val)),
    z.number().positive("Must be greater than 0")
  ),
  target_weight: z.preprocess(
    (val) => (val === "" || val == null ? null : Number(val)),
    z.number().positive("Must be greater than 0").nullable().optional()
  ),
  activity_level: z.enum([
    "Sedentary",
    "Light",
    "Moderate",
    "Active",
    "Very Active",
  ]),
  health_goal: z.enum(["Lose Weight", "Maintain", "Gain Muscle"]),
  weekly_goal: z.enum(["0.25kg", "0.5kg", "1kg", "Maintain"]),
  cuisine_preferences: z.string().optional().nullable(),
  diet_preferences: z.string().optional().nullable(),
  allergies: z.string().optional().nullable(),
  injuries: z.string().optional().nullable(),
});

export async function GET() {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  return NextResponse.json({ metrics: (await getMetrics(userId)) ?? null });
}

export async function POST(req: Request) {
  try {
    const user = await currentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "You must be signed in." },
        { status: 401 }
      );
    }

    const rawData = await req.json();
    const validation = userMetricsSchema.safeParse(rawData);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Invalid data",
          message: "Please check your inputs and try again.",
          details: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = validation.data;
    const userId = user.id;

    try {
      // Sign-up's age/terms answer lives in client-writable Clerk metadata, so the first copy saved here is kept for good
      const legal = user.unsafeMetadata.legal_acceptance;
      const legalAcceptance = legal
        ? JSON.stringify({ ...legal, accepted_at: new Date(user.createdAt).toISOString() })
        : null;
      await sql`
        insert into profiles (user_id, email, full_name, avatar_url, legal_acceptance)
        values (${userId}, ${user.primaryEmailAddress?.emailAddress ?? null}, ${user.fullName}, ${user.imageUrl}, ${legalAcceptance}::jsonb)
        on conflict (user_id) do update set
          email = excluded.email,
          full_name = excluded.full_name,
          avatar_url = excluded.avatar_url,
          legal_acceptance = coalesce(profiles.legal_acceptance, excluded.legal_acceptance),
          updated_at = now()`;
    } catch (profileError) {
      console.error("Profile upsert error:", profileError);
      return NextResponse.json(
        {
          error: "Profile synchronization failed",
          message: "Failed to create or update your profile in the database.",
        },
        { status: 500 }
      );
    }

    // Save user metrics
    const daily_calorie_target = dailyCalorieTarget(data).target;

    try {
      await sql`
        insert into user_metrics (
          user_id, age, gender, weight_kg, height_cm, target_weight, activity_level, health_goal, weekly_goal,
          daily_calorie_target, cuisine_preferences, diet_preferences, allergies, injuries
        ) values (
          ${userId}, ${data.age}, ${data.gender}, ${data.weight_kg}, ${data.height_cm}, ${data.target_weight || null},
          ${data.activity_level}, ${data.health_goal}, ${data.weekly_goal}, ${daily_calorie_target},
          ${data.cuisine_preferences || null}, ${data.diet_preferences || null}, ${data.allergies || null}, ${data.injuries || null}
        )
        on conflict (user_id) do update set
          age = excluded.age,
          gender = excluded.gender,
          weight_kg = excluded.weight_kg,
          height_cm = excluded.height_cm,
          target_weight = excluded.target_weight,
          activity_level = excluded.activity_level,
          health_goal = excluded.health_goal,
          weekly_goal = excluded.weekly_goal,
          daily_calorie_target = excluded.daily_calorie_target,
          cuisine_preferences = excluded.cuisine_preferences,
          diet_preferences = excluded.diet_preferences,
          allergies = excluded.allergies,
          injuries = excluded.injuries,
          updated_at = now()`;
    } catch (metricsError) {
      console.error("Metrics upsert error:", metricsError);
      return NextResponse.json(
        { error: "Failed to save metrics", message: "Please try again." },
        { status: 500 }
      );
    }

    // Log weight for trend tracking (non-blocking)
    try {
      await sql`
        insert into weight_logs (user_id, logged_at, weight)
        values (${userId}, ${new Date().toISOString().split("T")[0]}, ${data.weight_kg})
        on conflict (user_id, logged_at) do update set weight = excluded.weight`;
    } catch (weightLogError) {
      console.warn("Weight log warning (non-fatal):", weightLogError);
    }

    return NextResponse.json({ success: true, daily_calorie_target });
  } catch (err) {
    console.error("User metrics pipeline failed:", err);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
