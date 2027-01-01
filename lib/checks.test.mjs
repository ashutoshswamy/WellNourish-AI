// Run: node --test lib
import test from "node:test";
import assert from "node:assert/strict";
import { dailyCalorieTarget, maintenanceCalories } from "./calories.ts";
import { planDay } from "./plan-day.ts";

test("calorie target never goes below the floor", () => {
  const small = { age: 60, gender: "Female", weight_kg: 50, height_cm: 155, activity_level: "Sedentary", health_goal: "Lose Weight", weekly_goal: "1kg" };
  assert.deepEqual(dailyCalorieTarget(small), { target: 1200, raised: true });
  assert.deepEqual(dailyCalorieTarget({ ...small, gender: "Male" }), { target: 1500, raised: true });

  const big = { ...small, age: 30, gender: "Male", weight_kg: 90, height_cm: 185, activity_level: "Active" };
  const hold = Math.round(maintenanceCalories(big));
  assert.deepEqual(dailyCalorieTarget(big), { target: hold - 1000, raised: false });
  assert.equal(dailyCalorieTarget({ ...big, health_goal: "Gain Muscle" }).target, hold + 250);
  assert.equal(dailyCalorieTarget({ ...big, health_goal: "Maintain" }).target, hold);
});

test("plan day follows the calendar, not 24-hour blocks", () => {
  const made = new Date(2026, 11, 30, 23, 50).toISOString();
  assert.equal(planDay(made, new Date(2026, 11, 30, 23, 59)), 1);
  assert.equal(planDay(made, new Date(2026, 11, 31, 0, 5)), 2);
  assert.equal(planDay(made, new Date(2027, 0, 5, 12)), 7);
  assert.equal(planDay(made, new Date(2027, 0, 6, 12)), 8);
  assert.equal(planDay("2026-12-30T23:50:00Z", new Date("2026-12-31T00:05:00Z"), true), 2);
});
