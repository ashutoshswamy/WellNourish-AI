"use client";

import { useSyncExternalStore } from "react";
import { planDay } from "./plan-day";

// A tab left open overnight moves on when the reader comes back to it
const subscribe = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};

/** Today's day of the plan. Renders in UTC on the server, then corrects to the reader's own calendar. */
export const usePlanDay = (createdAt: string) =>
  useSyncExternalStore(
    subscribe,
    () => planDay(createdAt, new Date()),
    () => planDay(createdAt, new Date(), true),
  );
