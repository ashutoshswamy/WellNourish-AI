"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRightStartOnRectangleIcon, Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { Logo } from "@/components/global/Logo";
import { ThemeToggle } from "@/components/global/ThemeToggle";
import { useClerk, useUser } from "@clerk/nextjs";

const appLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/plan", label: "Plan" },
  { href: "/shopping-list", label: "Groceries" },
  { href: "/history", label: "History" },
  { href: "/profile", label: "Profile" },
];

export function Navbar() {
  const { isSignedIn } = useUser();
  const { signOut } = useClerk();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu on navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const linkClass = (href: string) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      pathname.startsWith(href) ? "bg-accent-soft text-accent" : "text-ink-2 hover:bg-sunken hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-paper">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          <ThemeToggle className="mr-1" />
          {isSignedIn ? (
            <>
              {appLinks.map((l) => (
                <Link key={l.href} href={l.href} className={linkClass(l.href)} aria-current={pathname.startsWith(l.href) ? "page" : undefined}>
                  {l.label}
                </Link>
              ))}
              <button onClick={() => signOut()} className="btn btn-secondary ml-2 size-11 px-0" aria-label="Sign out">
                <ArrowRightStartOnRectangleIcon className="size-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="rounded-full px-4 py-2 text-sm font-medium text-ink-2 hover:bg-sunken hover:text-ink">
                Sign in
              </Link>
              <Link href="/sign-up" className="btn btn-primary h-11">
                Build my plan
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            onClick={() => setOpen(!open)}
            className="btn btn-secondary size-11 px-0"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <XMarkIcon className="size-5" /> : <Bars3Icon className="size-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="menu-in border-t border-line bg-paper px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-1" onClick={() => setOpen(false)}>
            {isSignedIn ? (
              <>
                {appLinks.map((l) => (
                  <Link key={l.href} href={l.href} className={`${linkClass(l.href)} py-3`}>
                    {l.label}
                  </Link>
                ))}
                <button onClick={() => signOut()} className="btn btn-secondary mt-3 w-full">
                  <ArrowRightStartOnRectangleIcon className="size-4" /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/sign-in" className="btn btn-secondary w-full">Sign in</Link>
                <Link href="/sign-up" className="btn btn-primary mt-2 w-full">Build my plan</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
