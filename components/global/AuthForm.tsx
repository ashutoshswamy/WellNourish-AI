"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignIn, SignUp } from "@clerk/nextjs";
import { Bloom } from "@/components/global/Bloom";

const copy = {
  "sign-in": {
    heading: "Welcome back.",
    sub: "Your plan, recipes and grocery list are right where you left them.",
  },
  "sign-up": {
    heading: "Your week of meals starts here.",
    sub: "Free to start. No credit card.",
  },
};

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const t = copy[mode];

  return (
    <div className="grid flex-1 items-stretch gap-6 py-10 md:py-14 lg:grid-cols-2">
      <section className="rise flex flex-col justify-between gap-10 rounded-panel bg-accent-soft p-8 md:p-12">
        <div>
          <h1 className="display h-page max-w-md">{t.heading}</h1>
          <p className="mt-4 max-w-sm text-ink-2">{t.sub}</p>
        </div>
        <Bloom protein={140} carbs={230} fat={80} className="mx-auto hidden w-full max-w-sm lg:block" />
      </section>

      <section className="rise flex items-center justify-center">
        {/* transferable={false}: an unknown Google account must go through sign-up, where age and terms are confirmed */}
        {mode === "sign-in" ? <SignIn transferable={false} /> : <GatedSignUp />}
      </section>
    </div>
  );
}

/** Asks for age and terms before showing Clerk's sign-up; the answer is stored on the new user. */
function GatedSignUp() {
  const pathname = usePathname();
  const [isAdult, setIsAdult] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [accepted, setAccepted] = useState(false);

  // Deeper paths are Clerk's own steps (email code, Google callback), which can arrive on a fresh page load
  if (accepted || pathname !== "/sign-up") {
    return (
      <SignUp
        unsafeMetadata={accepted ? { legal_acceptance: { is_adult: true, terms_version: "1.0", privacy_version: "1.0" } } : undefined}
      />
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setAccepted(true);
      }}
      className="flex w-full max-w-sm flex-col gap-5"
    >
      <h2 className="text-lg font-semibold">Before you create an account</h2>
      <label className="flex items-start gap-2 text-sm text-ink-2">
        <input type="checkbox" required checked={isAdult} onChange={(e) => setIsAdult(e.target.checked)} className="mt-0.5" />
        I am 18 or older.
      </label>
      <label className="flex items-start gap-2 text-sm text-ink-2">
        <input type="checkbox" required checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5" />
        <span>I accept the <Link href="/terms" className="link">Terms of Service</Link> and <Link href="/privacy" className="link">Privacy Policy</Link>.</span>
      </label>
      <button type="submit" className="btn btn-primary h-12 w-full">Continue</button>
      <p className="text-center text-sm text-ink-2">
        Already have an account? <Link href="/sign-in" className="link font-semibold">Sign in</Link>
      </p>
    </form>
  );
}
