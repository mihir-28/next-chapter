"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { ChevronRight, Plus, Settings } from "lucide-react";
import { ProgressDialog, useBookActions } from "@/components/book-actions";
import BookCover from "@/components/BookCover";
import BookRow from "@/components/BookRow";
import Logo from "@/components/Logo";
import { Bar, Card, primaryButton, roundButton, textLink, TONE_TEXT } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { CARD } from "@/lib/motion";
import { useDatabase } from "@/context/DatabaseContext";
import { dueInfo, formatDate, paceText, progressOf, readingQueue, reviewQueue, stageOf } from "@/lib/books";

const count = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;

export default function HomePage() {
  const { arcs } = useDatabase();
  const { user } = useAuth();
  const { move } = useBookActions();
  const [updating, setUpdating] = useState(false);

  const [next, ...queue] = readingQueue(arcs);
  const reviews = reviewQueue(arcs);
  const due = next && dueInfo(next);
  const reading = next && stageOf(next) === "reading";
  const name = user?.displayName?.split(" ")[0];
  const summary = [next && `${count(queue.length + 1, "book", "books")} to read`, reviews.length > 0 && `${count(reviews.length, "review", "reviews")} to write`].filter(Boolean).join(", ");

  return (
    <>
      <title>Home | Next Chapter</title>
      <header className="mb-8 flex items-center justify-between lg:hidden">
        <Logo className="w-12" />
        <Link href="/settings" transitionTypes={["right"]} aria-label="Settings" className={roundButton}><Settings className="size-[22px]" /></Link>
      </header>
      <header className="mb-9 hidden items-center justify-between lg:flex">
        <div>
          <p className="display text-[46px]">{name ? `Hello, ${name}` : "Hello"}</p>
          <p className="mt-2 text-[19px] text-soft">{summary ? `${summary}.` : "Nothing waiting for you."}</p>
        </div>
        <Link href="/add" transitionTypes={["up"]} className={`${primaryButton} w-auto! shrink-0`}><Plus className="size-6" strokeWidth={2.6} /> Add a book</Link>
      </header>

      <div className="grid grid-cols-1 gap-9 lg:grid-cols-5 lg:items-start lg:gap-5">
        <section aria-label="Read next" className="lg:col-span-3 lg:rounded-[28px] lg:bg-card lg:p-9">
          {next && due ? (
            <>
              <Link href={`/book?id=${next.id}`} transitionTypes={["forward"]} className="flex gap-6 transition active:opacity-80 lg:gap-9">
                <span className="relative w-[40%] max-w-[250px] shrink-0">
                  <BookCover id={next.id} title={next.title} author={next.author} coverUrl={next.coverUrl} className="w-full" />
                  <svg key={next.id} viewBox="0 0 24 66" aria-hidden="true" className="absolute -top-2.5 right-[9%] w-[17%]"><path className="drop" fill="#FFD25A" d="M0 0h24v66L12 55.500 0 66Z" /></svg>
                </span>
                <span className="min-w-0 flex-1 self-center">
                  <span className="inline-block rounded-full bg-gold px-4 py-1.5 text-[15px] font-bold text-plum">Read next</span>
                  <h1 className={`display mt-4 wrap-break-word ${next.title.length > 34 ? "text-[26px] lg:text-[40px]" : "text-[34px] lg:text-[54px]"}`}>{next.title}</h1>
                  <span className="mt-2.5 block text-[17px] text-soft lg:text-[19px]">{next.author}</span>
                  <span className={`mt-5 block text-[19px] font-bold lg:mt-8 lg:text-[24px] ${TONE_TEXT[due.tone]}`}>{due.label}</span>
                  {next.deadline && <span className="text-base text-soft">Review due {formatDate(next.deadline)}</span>}
                </span>
              </Link>
              <div className="mt-8">
                <Bar value={progressOf(next)} label="Read so far" />
                <div className="mt-3.5 mb-7 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[17px]">
                  <span><b>{progressOf(next)}%</b> read</span>
                  <span className="text-soft">{paceText(next)}</span>
                </div>
                <button onClick={() => reading ? setUpdating(true) : move(next, "reading")} className={primaryButton}>{reading ? "Update progress" : "Start reading"}</button>
              </div>
            </>
          ) : (
            <div className="py-6">
              <h1 className="display text-[44px] lg:text-[54px]">{arcs.length === 0 ? "Add your first book." : reviews.length > 0 ? "Time to write." : "All caught up."}</h1>
              <p className="mt-4 mb-8 max-w-md text-[19px] leading-relaxed text-soft">
                {arcs.length === 0 ? "Put in an advance copy and the date its review is due. Next Chapter tells you what to read, and how much each day."
                  : reviews.length > 0 ? "You have read everything on your list. Your reviews are waiting below." : "Nothing left to read or review. Enjoy it, or add the next one."}
              </p>
              <Link href="/add" transitionTypes={["up"]} className={primaryButton}><Plus className="size-6" strokeWidth={2.6} /> Add a book</Link>
            </div>
          )}
        </section>

        <div className="space-y-5 lg:col-span-2">
          {reviews.length > 0 && (
            <Card>
              <h2 className="display mb-4 text-[26px]">Reviews to write</h2>
              <div className="space-y-2">{reviews.slice(0, 4).map((book) => <ViewTransition key={book.id} default={CARD}><div><BookRow book={book} note={book.dateFinished ? `Finished ${formatDate(book.dateFinished, "short")}` : book.author} /></div></ViewTransition>)}</div>
              {reviews.length > 4 && <Link href="/library?stage=to-review" transitionTypes={["right"]} className={`mt-4 flex h-11 items-center gap-1 text-[17px] ${textLink}`}>See all {reviews.length} <ChevronRight className="size-5" /></Link>}
            </Card>
          )}
          {queue.length > 0 && (
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="display text-[26px]">Coming up</h2>
                <Link href="/library" transitionTypes={["right"]} className={`flex h-11 items-center gap-1 text-[17px] ${textLink}`}>See all <ChevronRight className="size-5" /></Link>
              </div>
              <div className="space-y-2">{queue.slice(0, 4).map((book) => <ViewTransition key={book.id} default={CARD}><div><BookRow book={book} note={stageOf(book) === "reading" ? `${progressOf(book)}% read` : "Not started"} /></div></ViewTransition>)}</div>
            </Card>
          )}
        </div>
      </div>
      {updating && next && <ProgressDialog book={next} onClose={() => setUpdating(false)} />}
    </>
  );
}
