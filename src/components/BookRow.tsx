import Link from "next/link";
import { dueInfo, type ARC } from "@/lib/books";
import BookCover from "./BookCover";
import { TONE_TEXT } from "./ui";

export default function BookRow({ book, note }: { book: ARC; note: string }) {
  const due = dueInfo(book);
  return (
    <Link href={`/book?id=${book.id}`} transitionTypes={["forward"]} className="-mx-2 flex items-center gap-4 rounded-[20px] p-2 transition hover:bg-raised/60 active:opacity-70">
      <BookCover id={book.id} title={book.title} author={book.author} coverUrl={book.coverUrl} className="w-14" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[18px] leading-snug font-semibold">{book.title}</span>
        <span className="mt-1 block truncate text-[15px] text-soft">{note}</span>
      </span>
      <span className={`shrink-0 text-base font-bold ${TONE_TEXT[due.tone]}`}>{due.label}</span>
    </Link>
  );
}
