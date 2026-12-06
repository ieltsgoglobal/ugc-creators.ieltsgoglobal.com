"use client";

import { useActionState } from "react";

export function ConfirmProfileAction({ action, label, confirmation }: {
  action: () => Promise<string | null>;
  label: string;
  confirmation?: string;
}) {
  const [error, submit, pending] = useActionState(async () => {
    try {
      return await action();
    } catch {
      return "Could not save the change. Try again.";
    }
  }, null);

  return (
    <form action={submit} onSubmit={(event) => {
      if (confirmation && !window.confirm(confirmation)) event.preventDefault();
    }}>
      <button type="submit" disabled={pending} className="text-sm font-semibold underline underline-offset-4 disabled:opacity-50">
        {pending ? "Saving…" : label}
      </button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
