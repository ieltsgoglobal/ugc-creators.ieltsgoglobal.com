"use client";

import { useState, useTransition } from "react";

export function InstagramUploadCheckbox({ checked, saveAction }: {
  checked: boolean;
  saveAction: (checked: boolean) => Promise<boolean>;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function saveStatus(nextChecked: boolean) {
    setError("");
    startTransition(async () => {
      try {
        if (await saveAction(nextChecked)) return;
      } catch {
        // Keep the last saved value visible when the request fails.
      }
      setError("Could not save the Instagram status.");
    });
  }

  return (
    <div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={checked} disabled={isPending}
          onChange={(event) => saveStatus(event.currentTarget.checked)} />
        Uploaded to Instagram
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
