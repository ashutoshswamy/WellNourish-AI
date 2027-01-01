"use client";

import { useState } from "react";
import { useClerk, useReverification } from "@clerk/nextjs";
import { isReverificationCancelledError } from "@clerk/nextjs/errors";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

const PHRASE = "delete";

export function DeleteAccount() {
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Opens Clerk's identity check when the server asks for one, then retries
  const deleteAccount = useReverification(async (): Promise<{ deleted?: boolean; message?: string }> =>
    (await fetch("/api/account", { method: "DELETE" })).json(),
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || typed.trim().toLowerCase() !== PHRASE) return;
    setBusy(true);
    setError(null);
    try {
      const result = await deleteAccount();
      if (!result?.deleted) throw new Error(result?.message);
    } catch (err) {
      if (!isReverificationCancelledError(err)) {
        setError("Your account could not be deleted. " + ((err instanceof TypeError ? "" : (err as Error).message) || "Check your connection and try again."));
      }
      setBusy(false);
      return;
    }
    // The account is gone, so Clerk may refuse the sign-out call; leave either way
    await signOut().catch(() => {});
    window.location.assign("/");
  }

  return (
    <section className="rise mx-auto grid w-full max-w-4xl gap-6 border-t border-line py-8 md:grid-cols-[14rem_1fr] md:gap-10" aria-labelledby="delete-account">
      <div>
        <h2 id="delete-account" className="text-lg font-semibold">
          Delete account
        </h2>
        <p className="mt-1 text-sm text-ink-2">Permanent. We can&apos;t bring anything back.</p>
      </div>

      {open ? (
        <form onSubmit={onSubmit}>
          <p className="max-w-prose text-ink-2">
            This erases your profile, health metrics, weight history, meal plans, grocery lists and sign-in account.
          </p>
          <label htmlFor="confirm-delete" className="field-label mt-5">
            Type {PHRASE} to confirm
          </label>
          <input
            id="confirm-delete"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            disabled={busy}
            className="field max-w-xs"
          />
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy || typed.trim().toLowerCase() !== PHRASE}
              aria-busy={busy}
              className="btn bg-danger text-paper disabled:opacity-50"
            >
              {busy && <ArrowPathIcon className="size-4 animate-spin" />}
              {busy ? "Deleting…" : "Delete my account"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setTyped("");
                setError(null);
              }}
              className="btn btn-secondary"
            >
              Keep my account
            </button>
          </div>
        </form>
      ) : (
        <div>
          <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary text-danger">
            Delete account
          </button>
        </div>
      )}
    </section>
  );
}
