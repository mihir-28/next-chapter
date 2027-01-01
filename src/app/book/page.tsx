"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Bookmark, Check, ExternalLink, Pencil, Star } from "lucide-react";
import { ProgressDialog, useBookActions } from "@/components/book-actions";
import BookCover from "@/components/BookCover";
import { BackButton, Bar, Card, closeDialog, Dialog, Loading, primaryButton, quietButton, roundButton, Select, TONE_TEXT } from "@/components/ui";
import { useDatabase } from "@/context/DatabaseContext";
import { dueInfo, formatDate, paceText, progressOf, STAGES, stageOf, type ARC, type Stage } from "@/lib/books";

const STEPS: { stage: Stage; label: string }[] = [
  { stage: "reading", label: "Read it" },
  { stage: "to-review", label: "Write and send the review" },
  { stage: "sent", label: "Post it" },
];
const NEXT: Partial<Record<Stage, [string, Stage]>> = {
  "to-read": ["Start reading", "reading"],
  "to-review": ["I sent the review", "sent"],
  sent: ["I posted it", "posted"],
  dnf: ["Pick it up again", "reading"],
};

const isWebLink = (link?: string): link is string => /^https?:\/\//i.test(link ?? "");

function BookDetails({ book }: { book: ARC }) {
  const { deleteARC, updateARC } = useDatabase();
  const { move, pin } = useBookActions();
  const router = useRouter();
  const [open, setOpen] = useState<"progress" | "delete" | null>(null);

  const stage = stageOf(book);
  const due = dueInfo(book);
  const step = ["reading", "to-review", "sent", "posted"].indexOf(stage);
  const next = NEXT[stage];
  const links = [["Your review", book.reviewLink], ["Goodreads", book.goodreadsUrl], ["StoryGraph", book.storygraphUrl], ["Amazon", book.amazonUrl]].filter((link): link is [string, string] => isWebLink(link[1]));
  const facts = [["Released", book.releaseDate], ["Received", book.dateReceived], ["Finished", book.dateFinished]].filter((fact) => fact[1]);

  return (
    <>
      <title>{`${book.title} | Next Chapter`}</title>
      <div className="mb-8 flex items-center gap-3">
        <BackButton href="/library" label="Back to library" />
        <span className="flex-1" />
        {(stage === "to-read" || stage === "reading") && <button onClick={() => pin(book)} aria-pressed={!!book.pinned} aria-label="Read this one next" title="Read this one next" className={`${roundButton} ${book.pinned ? "bg-gold! text-plum!" : ""}`}><Bookmark key={String(!!book.pinned)} className={`size-[22px] ${book.pinned ? "pop" : ""}`} fill={book.pinned ? "currentColor" : "none"} /></button>}
        <Link href={`/edit?id=${book.id}`} transitionTypes={["up"]} aria-label="Edit" className={roundButton}><Pencil className="size-5" /></Link>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5 lg:items-start">
        <div className="lg:col-span-2 lg:rounded-[28px] lg:bg-card lg:p-9">
          <div className="mb-3 flex items-end gap-6 lg:mb-0 lg:block">
            <BookCover id={book.id} title={book.title} author={book.author} coverUrl={book.coverUrl} className="w-[38%] max-w-[260px] lg:w-[70%]" />
            <div className="min-w-0 flex-1 lg:mt-8">
              <h1 className={`display wrap-break-word ${book.title.length > 34 ? "text-[28px]" : "text-[36px]"} lg:text-[44px]`}>{book.title}</h1>
              <p className="mt-2.5 text-[18px] text-soft">{book.author}</p>
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-3">
          <Card>
            <p className="text-base text-soft">Review due</p>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="display text-[38px]">{formatDate(book.deadline) || "No date"}</p>
              <p className={`text-[19px] font-bold ${TONE_TEXT[due.tone]}`}>{due.label}</p>
            </div>
            {stage === "reading" && (
              <div className="mt-7">
                <Bar value={progressOf(book)} label="Read so far" />
                <p className="mt-3.5 flex flex-wrap justify-between gap-x-4 text-[17px]"><span><b>{progressOf(book)}%</b> read</span><span className="text-soft">{paceText(book)}</span></p>
              </div>
            )}
            <div className="mt-7">
              {stage === "reading" ? <button onClick={() => setOpen("progress")} className={primaryButton}>Update progress</button>
                : next && <button onClick={() => move(book, next[1])} className={primaryButton}>{next[0]}</button>}
            </div>
          </Card>

          <Card>
            {stage !== "dnf" && (
              <ol className="mb-7 space-y-5">
                {STEPS.map(({ label }, index) => {
                  const done = step > index;
                  return (
                    <li key={label} className={`flex items-center gap-4 text-[18px] font-semibold ${done || step === index ? "" : "text-soft"}`}>
                      <span className={`grid size-9 shrink-0 place-items-center rounded-full border-[3px] ${done ? "border-act bg-act text-on-act" : step === index ? "border-act" : "border-raised"}`}>{done && <Check className="pop size-5" strokeWidth={3} />}</span>
                      {label}{done && <span className="sr-only"> (done)</span>}
                    </li>
                  );
                })}
              </ol>
            )}
            <Select aria-label="Move this book to" value={stage} onChange={(event) => move(book, event.target.value as Stage)}>
              {STAGES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </Select>
          </Card>

          {["to-review", "sent", "posted"].includes(stage) && (
            <Card>
              <h2 className="display text-[26px]">Your rating</h2>
              <div role="group" aria-label="Your rating" className="mt-4 -ml-2 flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} onClick={() => void updateARC(book.id, { rating: star === book.rating ? 0 : star })} aria-label={`${star} ${star === 1 ? "star" : "stars"}`} aria-pressed={star === book.rating} className="grid h-13 w-13 place-items-center">
                    <Star key={String(star <= (book.rating || 0))} className={`size-9 ${star <= (book.rating || 0) ? "pop fill-gold text-gold" : "text-soft"}`} style={{ animationDelay: `${star * 45}ms` }} strokeWidth={1.8} />
                  </button>
                ))}
              </div>
            </Card>
          )}

          {book.notes && <Card><h2 className="display mb-3 text-[26px]">Your notes</h2><p className="text-[18px] leading-relaxed wrap-anywhere whitespace-pre-wrap">{book.notes}</p></Card>}

          {(links.length > 0 || facts.length > 0) && (
            <Card className="space-y-4 text-[18px]">
              {facts.map(([label, date]) => <p key={label} className="flex justify-between gap-4"><span className="text-soft">{label}</span><span className="font-semibold">{formatDate(date)}</span></p>)}
              {links.map(([label, link]) => <a key={label} href={link} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between font-semibold text-act">{label}<ExternalLink className="size-5" /></a>)}
            </Card>
          )}

          <button onClick={() => setOpen("delete")} className="h-14 w-full text-[17px] font-semibold text-late">Delete this book</button>
        </div>
      </div>

      {open === "progress" && <ProgressDialog book={book} onClose={() => setOpen(null)} />}
      {open === "delete" && (
        <Dialog title="Delete this book?" onClose={() => setOpen(null)}>
          <p className="mb-7 text-[18px] leading-relaxed text-soft">{book.title}, its notes and its rating will be gone for good.</p>
          <div className="space-y-3">
            <button onClick={() => { void deleteARC(book.id); router.replace("/library", { transitionTypes: ["back"] }); }} className={`${primaryButton} bg-late! text-bg!`}>Delete</button>
            <button onClick={(event) => closeDialog(event.currentTarget)} className={quietButton}>Keep it</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function BookFromLink() {
  const id = useSearchParams().get("id");
  const book = useDatabase().arcs.find((item) => item.id === id);
  if (book) return <BookDetails key={book.id} book={book} />;
  return (
    <Card className="mt-10">
      <h1 className="display text-[34px]">This book isn&apos;t here</h1>
      <p className="mt-3 mb-8 text-[19px] text-soft">It may have been deleted, or it belongs to another account.</p>
      <Link href="/library" className={primaryButton}>Go to your library</Link>
    </Card>
  );
}

export default function BookPage() {
  return <Suspense fallback={<Loading />}><BookFromLink /></Suspense>;
}
