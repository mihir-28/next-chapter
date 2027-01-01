/** The rules the whole app depends on: where a book is, when it is due, and what to read next. */

export type ReadingStatus = "To Read" | "Currently Reading" | "Finished" | "DNF";
export type ReviewStatus = "Not Started" | "Drafted" | "Submitted" | "Published";

export interface ARC {
  id: string;
  title: string;
  author: string;
  deadline: string; // YYYY-MM-DD
  readingStatus: ReadingStatus;
  reviewStatus: ReviewStatus;

  coverUrl?: string;
  releaseDate?: string; // YYYY-MM-DD
  dateReceived?: string; // YYYY-MM-DD
  dateFinished?: string; // YYYY-MM-DD
  progress?: number; // 0-100
  notes?: string;
  rating?: number; // 0-5
  reviewLink?: string;
  goodreadsUrl?: string;
  storygraphUrl?: string;
  amazonUrl?: string;
  /** Chosen by hand to be read next. */
  pinned?: boolean;

  ownerId: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type NewARCData = Omit<ARC, "id" | "ownerId" | "createdAt" | "updatedAt">;

/** One path, kept in the two saved status fields so older books need no conversion. */
export type Stage = "to-read" | "reading" | "to-review" | "sent" | "posted" | "dnf";

export const STAGES: { id: Stage; label: string }[] = [
  { id: "to-read", label: "To read" },
  { id: "reading", label: "Reading" },
  { id: "to-review", label: "To review" },
  { id: "sent", label: "Sent" },
  { id: "posted", label: "Posted" },
  { id: "dnf", label: "Did not finish" },
];

export const stageLabel = (stage: Stage) => STAGES.find((item) => item.id === stage)!.label;

type Statuses = Pick<ARC, "readingStatus" | "reviewStatus">;

export function stageOf(book: Statuses): Stage {
  if (book.readingStatus === "DNF") return "dnf";
  if (book.reviewStatus === "Published") return "posted";
  if (book.reviewStatus === "Submitted") return "sent";
  if (book.readingStatus === "Finished") return "to-review";
  return book.readingStatus === "Currently Reading" ? "reading" : "to-read";
}

/** Once the review is sent, the deadline is met. */
export const isDone = (book: Statuses) => ["sent", "posted", "dnf"].includes(stageOf(book));

const pad = (value: number) => String(value).padStart(2, "0");
export const dateStr = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const todayStr = () => dateStr(new Date());

/** Day number of a YYYY-MM-DD date. Never goes through the local time zone, which shifted dates in the US. */
function dayNumber(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? Date.UTC(+match[1], +match[2] - 1, +match[3]) / 86_400_000 : NaN;
}

/** Whole days from today to the date. Negative once it has passed, Infinity without a date. */
export function daysLeft(date: string, today = todayStr()): number {
  const days = dayNumber(date) - dayNumber(today);
  return Number.isNaN(days) ? Infinity : days;
}

export type Tone = "late" | "soon" | "ok" | "done";

export function dueInfo(book: Statuses & Pick<ARC, "deadline">, today = todayStr()): { days: number; tone: Tone; label: string } {
  const days = daysLeft(book.deadline, today);
  if (isDone(book)) return { days, tone: "done", label: stageLabel(stageOf(book)) };
  if (days === Infinity) return { days, tone: "ok", label: "No date" };
  if (days < 0) return { days, tone: "late", label: `${-days} ${days === -1 ? "day" : "days"} late` };
  if (days === 0) return { days, tone: "soon", label: "Due today" };
  return { days, tone: days <= 7 ? "soon" : "ok", label: days === 1 ? "1 day left" : `${days} days left` };
}

export function progressOf(book: Statuses & Pick<ARC, "progress">): number {
  return book.readingStatus === "Finished" ? 100 : Math.min(100, Math.max(0, book.progress || 0));
}

/** "12% a day to finish in time" */
export function paceText(book: Statuses & Pick<ARC, "deadline" | "progress">, today = todayStr()): string {
  const left = 100 - progressOf(book);
  const days = daysLeft(book.deadline, today);
  if (left === 0) return "All read";
  if (days < 0 || days === Infinity) return `${left}% left to read`;
  if (days === 0) return `${left}% to read today`;
  return `${Math.ceil(left / days)}% a day to finish in time`;
}

const added = (book: ARC) => book.createdAt?.getTime() ?? 0;
const byDeadline = (a: ARC, b: ARC) => {
  const x = daysLeft(a.deadline, "2000-01-01");
  const y = daysLeft(b.deadline, "2000-01-01");
  return x === y ? 0 : x - y;
};

/** Books still to be read, the one to read next first: pinned, then due soonest, then already started. */
export function readingQueue(books: ARC[]): ARC[] {
  return books
    .filter((book) => ["to-read", "reading"].includes(stageOf(book)))
    .sort((a, b) =>
      Number(!!b.pinned) - Number(!!a.pinned) ||
      byDeadline(a, b) ||
      progressOf(b) - progressOf(a) ||
      added(a) - added(b));
}

export const reviewQueue = (books: ARC[]) => books.filter((book) => stageOf(book) === "to-review").sort(byDeadline);

/** What to save when a book moves. Keeps everything else, so nothing typed is ever lost. */
export function moveTo(book: ARC, stage: Stage, today = todayStr()): Partial<ARC> {
  const reviewNotSent: ReviewStatus = ["Submitted", "Published"].includes(book.reviewStatus) ? "Not Started" : book.reviewStatus;
  const finished = { readingStatus: "Finished" as const, dateFinished: book.dateFinished || today, pinned: false };
  switch (stage) {
    case "to-read": return { readingStatus: "To Read", reviewStatus: reviewNotSent };
    // A finished book was saved as 100%. Reading it again starts over.
    case "reading": return { readingStatus: "Currently Reading", reviewStatus: reviewNotSent, ...((book.progress || 0) >= 100 && { progress: 0 }) };
    case "to-review": return { ...finished, reviewStatus: reviewNotSent };
    case "sent": return { ...finished, reviewStatus: "Submitted" };
    case "posted": return { ...finished, reviewStatus: "Published" };
    case "dnf": return { readingStatus: "DNF", pinned: false };
  }
}

export type Sort = "nearest" | "furthest" | "release" | "added";

export function findBooks(books: ARC[], { search = "", stage = "all", sort = "nearest" }: { search?: string; stage?: Stage | "all"; sort?: Sort }): ARC[] {
  const text = search.trim().toLowerCase();
  const order: Record<Sort, (a: ARC, b: ARC) => number> = {
    nearest: byDeadline,
    furthest: (a, b) => byDeadline(b, a),
    release: (a, b) => (a.releaseDate || "9999").localeCompare(b.releaseDate || "9999"),
    added: (a, b) => added(b) - added(a),
  };
  return books
    .filter((book) => (stage === "all" || stageOf(book) === stage) && `${book.title}\n${book.author}`.toLowerCase().includes(text))
    // Books that still need something come first.
    .sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || order[sort](a, b));
}

/** "4 January", with the year when it is more than half a year away. */
export function formatDate(date: string | undefined, month: "long" | "short" = "long", today = todayStr()): string {
  if (!date || Number.isNaN(dayNumber(date))) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month, timeZone: "UTC",
    ...(Math.abs(daysLeft(date, today)) > 180 && { year: "numeric" }),
  }).format(dayNumber(date) * 86_400_000);
}

const COLUMNS: [string, (book: ARC) => unknown][] = [
  ["Title", (b) => b.title], ["Author", (b) => b.author], ["Stage", (b) => stageLabel(stageOf(b))], ["Review due", (b) => b.deadline],
  ["Progress %", progressOf], ["Rating", (b) => b.rating || ""], ["Release date", (b) => b.releaseDate], ["Received", (b) => b.dateReceived],
  ["Finished", (b) => b.dateFinished], ["Notes", (b) => b.notes], ["Review", (b) => b.reviewLink], ["Goodreads", (b) => b.goodreadsUrl],
  ["StoryGraph", (b) => b.storygraphUrl], ["Amazon", (b) => b.amazonUrl],
];

/** A spreadsheet file. Text that a spreadsheet would run as a formula is made harmless. */
export function toCsv(books: ARC[]): string {
  const cell = (value: unknown) => {
    const text = String(value ?? "");
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  return "\uFEFF" + [COLUMNS.map(([name]) => cell(name)), ...books.map((book) => COLUMNS.map(([, read]) => cell(read(book))))].map((row) => row.join(",")).join("\r\n");
}
