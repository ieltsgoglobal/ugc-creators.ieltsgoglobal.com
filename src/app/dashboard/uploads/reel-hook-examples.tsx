"use client";

import { useState } from "react";

const reelIds = [
  "DZP62sTIm2P",
  "DeZciRRo5K2",
  "Da2w9tCJNe_",
  "Db_P_Lgz2d_",
  "DWoYrOgEsrZ",
  "DZepZrUyuzY",
] as const;

export function ReelHookExamples() {
  const [selectedReel, setSelectedReel] = useState<number | null>(null);

  return (
    <details className="border border-border bg-background/60 px-4 py-3 sm:px-5"
      onToggle={(event) => {
        const isOpen = event.currentTarget.open;
        setSelectedReel((current) => isOpen ? current ?? 0 : null);
      }}>
      <summary className="cursor-pointer font-semibold">Reel hook examples</summary>
      <div className="mt-3 space-y-4">
        <p className="text-sm text-muted-foreground">
          Watch the first few seconds for the hook. Use the opening as inspiration and create your own script, visuals, and delivery.
        </p>
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {reelIds.map((reelId, index) => (
            <li key={reelId} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2 text-sm">
              <button type="button" aria-pressed={selectedReel === index}
                onClick={() => setSelectedReel(index)}
                className="px-1 py-1 font-medium hover:underline aria-pressed:text-primary">
                Preview Reel {index + 1}
              </button>
              <a href={`https://www.instagram.com/reel/${reelId}/`} target="_blank" rel="noopener noreferrer"
                aria-label={`Open Reel ${index + 1} on Instagram`}
                className="text-muted-foreground underline underline-offset-4">
                Open on Instagram
              </a>
            </li>
          ))}
        </ul>
        {selectedReel !== null && (
          <iframe key={selectedReel} title={`Instagram Reel ${selectedReel + 1}`}
            src={`https://www.instagram.com/reel/${reelIds[selectedReel]}/embed/`}
            className="mx-auto block h-[620px] w-full max-w-sm border border-border"
            allowFullScreen />
        )}
      </div>
    </details>
  );
}
