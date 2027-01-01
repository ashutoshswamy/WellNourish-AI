import Link from "next/link";
import { Metadata } from "next";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { Bloom } from "@/components/global/Bloom";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="grid flex-1 items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
      <div>
        <h1 className="rise display text-[clamp(2.5rem,5vw,4.25rem)]">
          This page isn&rsquo;t on the menu.
        </h1>
        <p className="rise mt-5 max-w-md text-lg leading-relaxed text-ink-2">
          The link may be old or mistyped. Your plans and grocery list are safe.
        </p>
        <div className="rise mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">
            <ArrowLeftIcon className="size-4" /> Back to home
          </Link>
          <Link href="/dashboard" className="btn btn-secondary">
            Go to dashboard
          </Link>
        </div>
      </div>

      <Bloom protein={140} carbs={230} fat={80} className="mx-auto w-full max-w-sm lg:max-w-md" />
    </div>
  );
}
