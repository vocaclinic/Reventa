"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/** Slow scrolling list of the workflows we support, with a pause control (WCAG 2.2.2). */
export function WorkflowTicker({ terms }: { terms: string[] }) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex items-center gap-3">
      <p className="sr-only">Workflows we support: {terms.join(", ")}.</p>
      <div aria-hidden="true" className="mask-fade-x flex min-w-0 flex-1 overflow-hidden">
        <div
          className={cn(
            "animate-marquee flex shrink-0 items-center gap-10 pr-10 motion-reduce:animate-none",
            paused && "[animation-play-state:paused]",
          )}
        >
          {[...terms, ...terms].map((term, index) => (
            <span key={`${term}-${index}`} className="flex items-center gap-10 whitespace-nowrap">
              <span className="font-display text-xl text-royal-700/85 italic">{term}</span>
              <span className="h-1.5 w-1.5 rotate-45 bg-gold-400" />
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play workflow ticker" : "Pause workflow ticker"}
        aria-pressed={paused}
        className="mr-3 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-royal-700/75 ring-1 ring-royal-700/15 transition hover:text-royal-700 hover:ring-royal-700/40 motion-reduce:hidden sm:mr-5"
      >
        {paused ? <Play aria-hidden="true" className="h-3.5 w-3.5" /> : <Pause aria-hidden="true" className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
