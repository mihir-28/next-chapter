"use client";

import { useEffect, useState } from "react";

const EVENT = "celebrate";
const COLOURS = ["#FFD25A", "#5E32E4", "#BBA2FF"];

/** For finishing a book and posting a review. */
export const celebrate = () => window.dispatchEvent(new Event(EVENT));

/** A few bookmarks fall past. Nothing to click, and nothing for a screen reader: the message says it already. */
export default function Celebrate() {
  const [run, setRun] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const start = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setRun(Date.now());
      clearTimeout(timer);
      timer = setTimeout(() => setRun(0), 2600);
    };
    window.addEventListener(EVENT, start);
    return () => { clearTimeout(timer); window.removeEventListener(EVENT, start); };
  }, []);
  if (!run) return null;
  return (
    <div key={run} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {Array.from({ length: 22 }, (_, index) => {
        // Looks random and differs every time, without a random number while drawing
        const spread = Math.floor(Math.abs(Math.sin(run + index * 12.9898)) * 43758.5453) % 97;
        return (
          <svg key={index} viewBox="0 0 24 66" className="falling absolute -top-16 w-4" style={{ left: `${(index * 4.5 + spread * 0.04) % 98}%`, animationDelay: `${spread * 5}ms`, animationDuration: `${1300 + spread * 7}ms`, "--turn": `${spread * 4 - 190}deg` } as React.CSSProperties}>
            <path fill={COLOURS[index % 3]} d="M0 0h24v66L12 55.5 0 66Z" />
          </svg>
        );
      })}
    </div>
  );
}
