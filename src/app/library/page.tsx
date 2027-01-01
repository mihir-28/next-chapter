"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { startTransition, Suspense, useState, ViewTransition } from "react";
import { Columns3, LayoutGrid, Plus, Search, X } from "lucide-react";
import { useBookActions } from "@/components/book-actions";
import BookCover from "@/components/BookCover";
import { Loading, PageTitle, primaryButton, quietButton, roundButton, Select, TONE_TEXT } from "@/components/ui";
import { CARD, PAGE_IN, PAGE_OUT } from "@/lib/motion";
import { useDatabase } from "@/context/DatabaseContext";
import { dueInfo, findBooks, progressOf, STAGES, stageOf, type ARC, type Sort, type Stage } from "@/lib/books";

const status = (book: ARC) => stageOf(book) === "reading" ? `${progressOf(book)}% read` : STAGES.find((stage) => stage.id === stageOf(book))!.label;

function Grid({ books }: { books: ARC[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] lg:gap-x-7 lg:gap-y-10">
      {books.map((book) => {
        const due = dueInfo(book);
        return (
          <li key={book.id}>
            <Link href={`/book?id=${book.id}`} transitionTypes={["forward"]} className="block transition active:opacity-80">
              <BookCover id={book.id} title={book.title} author={book.author} coverUrl={book.coverUrl} className={`w-full ${due.tone === "done" ? "opacity-60" : ""}`} />
              <span className="mt-4 line-clamp-2 text-[18px] leading-snug font-semibold">{book.title}</span>
              <span className="mt-1 block truncate text-[15px] text-soft">{due.tone === "done" ? book.author : status(book)}</span>
              <span className={`mt-0.5 block text-base font-bold ${TONE_TEXT[due.tone]}`}>{due.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Board({ books }: { books: ARC[] }) {
  const { move } = useBookActions();
  const [over, setOver] = useState<Stage | null>(null);
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 lg:snap-proximity items-start gap-4 overflow-x-auto px-5 pb-4">
      {STAGES.map(({ id, label }) => {
        const column = books.filter((book) => stageOf(book) === id);
        return (
          <section
            key={id}
            aria-label={label}
            onDragOver={(event) => { event.preventDefault(); setOver(id); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(null); }}
            onDrop={(event) => {
              event.preventDefault();
              setOver(null);
              const book = books.find((item) => item.id === event.dataTransfer.getData("text/plain"));
              if (book) move(book, id);
            }}
            className={`w-[min(320px,calc(100vw-76px))] shrink-0 snap-start snap-always rounded-[28px] bg-card p-4 ${over === id ? "outline-3 outline-act" : ""}`}
          >
            <h2 className="display flex items-center justify-between px-2 pt-2 pb-5 text-[24px]">{label}<span className="font-sans text-[17px] font-semibold tracking-normal text-soft">{column.length}</span></h2>
            <ul className="space-y-3">
              {column.map((book) => {
                const due = dueInfo(book);
                return (
                  <ViewTransition key={book.id} default={CARD}><li draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", book.id)} className="rounded-[22px] bg-bg p-4">
                    <Link href={`/book?id=${book.id}`} transitionTypes={["forward"]} draggable={false} className="flex gap-4">
                      <BookCover id={book.id} title={book.title} author={book.author} coverUrl={book.coverUrl} className="w-14" />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-[17px] leading-snug font-semibold">{book.title}</span>
                        <span className={`mt-1 block text-[15px] font-bold ${TONE_TEXT[due.tone]}`}>{due.tone === "done" ? book.author : due.label}</span>
                      </span>
                    </Link>
                    <Select aria-label={`Move ${book.title} to`} value={id} onChange={(event) => move(book, event.target.value as Stage)} className="mt-4">
                      {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
                    </Select>
                  </li></ViewTransition>
                );
              })}
              {column.length === 0 && <li className="rounded-[22px] bg-bg px-5 py-8 text-center text-base text-soft">No books here</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Library() {
  const { arcs } = useDatabase();
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [sort, setSort] = useState<Sort>("nearest");

  const board = params.get("view") === "board";
  const stage = STAGES.find((item) => item.id === params.get("stage"))?.id ?? "all";
  const show = (next: { view?: string; stage?: string }) => router.replace(`/library?${new URLSearchParams(next)}`, { scroll: false });
  const books = findBooks(arcs, { search, stage: board ? "all" : stage, sort });

  return (
    <>
      <title>Library | Next Chapter</title>
      <PageTitle title="Library">
        <div className="flex gap-3">
          <button onClick={() => { setSearching(!searching); setSearch(""); }} aria-label={searching ? "Close search" : "Search"} aria-expanded={searching} className={roundButton}>{searching ? <X className="size-[22px]" /> : <Search className="size-[22px]" />}</button>
          <button onClick={() => show(board ? {} : { view: "board" })} aria-label={board ? "Show covers" : "Show board"} className={roundButton}>{board ? <LayoutGrid className="size-[22px]" /> : <Columns3 className="size-[22px]" />}</button>
          <Link href="/add" transitionTypes={["up"]} className={`${primaryButton} hidden min-h-12! w-auto! text-[17px]! lg:flex`}><Plus className="size-5" strokeWidth={2.6} /> Add a book</Link>
        </div>
      </PageTitle>

      {searching && <input autoFocus type="search" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search by title or author" placeholder="Title or author" className="rise mt-6 h-16 w-full rounded-full bg-card px-7 text-[19px] font-semibold outline-none placeholder:font-normal placeholder:text-soft focus:outline-3 focus:outline-act" />}

      {arcs.length === 0 ? (
        <div className="mt-10 rounded-[28px] bg-card p-8 lg:p-12">
          <h2 className="display text-[34px]">No books yet</h2>
          <p className="mt-3 mb-8 text-[19px] text-soft">Add your first advance copy and it shows up here.</p>
          <Link href="/add" transitionTypes={["up"]} className={primaryButton}>Add a book</Link>
        </div>
      ) : board ? <ViewTransition key="board" enter={PAGE_IN} exit={PAGE_OUT} default="none"><div className="mt-8"><Board books={books} /></div></ViewTransition> : (
        <>
          <div className="no-scrollbar -mx-5 mt-7 flex gap-2.5 overflow-x-auto px-5 py-1">
            {[{ id: "all" as const, label: "All" }, ...STAGES].map(({ id, label }) => {
              const number = id === "all" ? arcs.length : arcs.filter((book) => stageOf(book) === id).length;
              if (number === 0 && id !== stage) return null;
              return <button key={id} onClick={() => show(id === "all" ? {} : { stage: id })} aria-pressed={id === stage} className={`h-12 shrink-0 rounded-full px-5 text-[17px] font-semibold transition ${id === stage ? "bg-text text-bg" : "bg-card hover:bg-raised"}`}>{label} <span className="opacity-65">{number}</span></button>;
            })}
          </div>
          <Select aria-label="Order" value={sort} onChange={(event) => { const order = event.target.value as Sort; startTransition(() => setSort(order)); }} className="mt-5 mb-8 max-w-[270px]">
            <option value="nearest">Due soonest</option>
            <option value="furthest">Due latest</option>
            <option value="release">Release date</option>
            <option value="added">Newest added</option>
          </Select>
          {books.length > 0 ? <ViewTransition key={`${stage} ${sort}`} enter={PAGE_IN} exit={PAGE_OUT} default="none"><div><Grid books={books} /></div></ViewTransition> : (
            <div className="rounded-[28px] bg-card p-8 text-center">
              <p className="mb-6 text-[19px]">{search ? <>Nothing found for &ldquo;{search}&rdquo;.</> : "No books here."}</p>
              <button onClick={() => { setSearch(""); setSearching(false); show({}); }} className={quietButton}>Show all books</button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function LibraryPage() {
  return <Suspense fallback={<Loading />}><Library /></Suspense>;
}
