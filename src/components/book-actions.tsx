"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useDatabase } from "@/context/DatabaseContext";
import { moveTo, progressOf, stageLabel, stageOf, type ARC, type Stage } from "@/lib/books";
import { celebrate } from "./Celebrate";
import { closeDialog, Dialog, primaryButton, quietButton } from "./ui";

/** Every change that one tap makes can be undone with one tap. */
export function useBookActions() {
  const { arcs, updateARC } = useDatabase();

  const change = (book: ARC, patch: Partial<ARC>, message: string) => {
    const before = Object.fromEntries(Object.keys(patch).map((key) => [key, book[key as keyof ARC]]));
    void updateARC(book.id, patch);
    toast(message, { action: { label: "Undo", onClick: () => void updateARC(book.id, before) } });
  };

  return {
    move: (book: ARC, stage: Stage) => {
      if (stage === stageOf(book)) return;
      if (stage === "posted") celebrate();
      change(book, moveTo(book, stage), stage === "posted" ? "Review posted. Well done!" : `Moved to ${stageLabel(stage)}`);
    },
    pin: (book: ARC) => {
      if (!book.pinned) arcs.filter((other) => other.pinned).forEach((other) => void updateARC(other.id, { pinned: false }));
      void updateARC(book.id, { pinned: !book.pinned });
      toast(book.pinned ? "Back to picking by date" : "This one is next");
    },
    setProgress: (book: ARC, progress: number) => {
      if (progress >= 100) celebrate();
      if (progress >= 100) return change(book, moveTo(book, "to-review"), "Finished! Next, write the review.");
      change(book, { ...(stageOf(book) === "reading" ? {} : moveTo(book, "reading")), progress }, `${progress}% read`);
    },
  };
}

export function ProgressDialog({ book, onClose }: { book: ARC; onClose: () => void }) {
  const { setProgress } = useBookActions();
  const [value, setValue] = useState(progressOf(book));
  const save = (progress: number, inside: Element) => { setProgress(book, progress); closeDialog(inside); };
  return (
    <Dialog title="How far are you?" onClose={onClose}>
      <form onSubmit={(event) => { event.preventDefault(); save(value, event.currentTarget); }}>
        <label className="display flex items-baseline justify-center text-[84px]">
          <span className="sr-only">Percent read</span>
          <input type="number" inputMode="numeric" min={0} max={100} value={value} onFocus={(event) => event.target.select()} onChange={(event) => setValue(Math.min(100, Math.max(0, Math.round(Number(event.target.value)))))} className="field-sizing-content min-w-[0.6em] max-w-[2.2em] appearance-none bg-transparent text-right outline-none [&::-webkit-inner-spin-button]:appearance-none" />
          <span className="text-[44px] text-soft">%</span>
        </label>
        <input type="range" aria-label="Percent read" min={0} max={100} value={value} onChange={(event) => setValue(Number(event.target.value))} className="my-7 h-8 w-full" />
        <div className="space-y-3">
          <button className={primaryButton}>{value >= 100 ? "I finished it" : "Save"}</button>
          {value < 100 && <button type="button" onClick={(event) => save(100, event.currentTarget)} className={quietButton}>I finished it</button>}
        </div>
      </form>
    </Dialog>
  );
}
