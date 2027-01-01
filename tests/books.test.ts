import { test } from "node:test";
import assert from "node:assert/strict";
import { daysLeft, dueInfo, findBooks, formatDate, isDone, moveTo, paceText, readingQueue, reviewQueue, stageOf, toCsv, todayStr, type ARC } from "../src/lib/books.ts";

const TODAY = "2027-01-01";
const book = (data: Partial<ARC> = {}): ARC => ({
  id: "1", title: "Book", author: "Writer", deadline: "2027-01-04", readingStatus: "To Read", reviewStatus: "Not Started",
  ownerId: "me", createdAt: null, updatedAt: null, ...data,
});

test("a book due today is due today in every time zone", () => {
  const before = process.env.TZ;
  for (const zone of ["America/Los_Angeles", "America/New_York", "Europe/London", "Asia/Kolkata", "Pacific/Auckland"]) {
    process.env.TZ = zone;
    assert.equal(daysLeft(todayStr()), 0, zone);
    assert.equal(formatDate("2027-01-04", "long", TODAY), "4 January", zone);
  }
  assert.equal(formatDate("2026-12-28", "short", TODAY), "28 Dec");
  assert.equal(formatDate("2026-03-02", "long", TODAY), "2 March 2026");
  process.env.TZ = before;
});

test("days are counted across daylight saving, months and leap years", () => {
  assert.equal(daysLeft("2027-03-15", "2027-03-13"), 2);
  assert.equal(daysLeft("2028-03-01", "2028-02-28"), 2);
  assert.equal(daysLeft("2026-12-31", TODAY), -1);
  assert.equal(daysLeft("", TODAY), Infinity);
});

test("a finished book with no review is still due", () => {
  const late = book({ readingStatus: "Finished", reviewStatus: "Drafted", deadline: "2026-12-31" });
  assert.equal(stageOf(late), "to-review");
  assert.deepEqual(dueInfo(late, TODAY), { days: -1, tone: "late", label: "1 day late" });
});

test("sending the review meets the deadline", () => {
  const sent = book({ readingStatus: "Finished", reviewStatus: "Submitted", deadline: "2026-12-01" });
  assert.equal(isDone(sent), true);
  assert.equal(dueInfo(sent, TODAY).tone, "done");
});

test("labels for dates ahead", () => {
  assert.equal(dueInfo(book({ deadline: TODAY }), TODAY).label, "Due today");
  assert.equal(dueInfo(book({ deadline: "2027-01-02" }), TODAY).label, "1 day left");
  assert.equal(dueInfo(book({ deadline: "2027-01-08" }), TODAY).tone, "soon");
  assert.equal(dueInfo(book({ deadline: "2027-01-09" }), TODAY).tone, "ok");
  assert.equal(dueInfo(book({ deadline: "" }), TODAY).label, "No date");
});

test("pace", () => {
  const reading = { readingStatus: "Currently Reading" as const, progress: 64 };
  assert.equal(paceText(book(reading), TODAY), "12% a day to finish in time");
  assert.equal(paceText(book({ ...reading, deadline: TODAY }), TODAY), "36% to read today");
  assert.equal(paceText(book({ ...reading, deadline: "2026-12-01" }), TODAY), "36% left to read");
});

test("what to read next: pinned, then due soonest, then already started", () => {
  const books = [
    book({ id: "later", deadline: "2027-01-15" }),
    book({ id: "nearly-done", deadline: "2027-01-02", readingStatus: "Currently Reading", progress: 95 }),
    book({ id: "same-day", deadline: "2027-01-02" }),
    book({ id: "late", deadline: "2026-12-20" }),
    book({ id: "no-date", deadline: "" }),
    book({ id: "finished", deadline: "2026-12-01", readingStatus: "Finished" }),
  ];
  assert.deepEqual(readingQueue(books).map((b) => b.id), ["late", "nearly-done", "same-day", "later", "no-date"]);
  assert.equal(readingQueue([...books, book({ id: "pin", deadline: "2027-06-01", pinned: true })])[0].id, "pin");
  assert.deepEqual(reviewQueue(books).map((b) => b.id), ["finished"]);
});

test("moving a book reaches every stage and keeps what was typed", () => {
  const start = book({ readingStatus: "Currently Reading", progress: 40, rating: 4, notes: "Keep", goodreadsUrl: "https://x" });
  for (const stage of ["to-read", "reading", "to-review", "sent", "posted", "dnf"] as const) {
    const moved = { ...start, ...moveTo(start, stage, TODAY) };
    assert.equal(stageOf(moved), stage);
    assert.deepEqual([moved.progress, moved.rating, moved.notes, moved.goodreadsUrl], [40, 4, "Keep", "https://x"]);
    assert.equal(stageOf({ ...moved, ...moveTo(moved, "reading", TODAY) }), "reading");
  }
  assert.equal(moveTo(start, "to-review", TODAY).dateFinished, TODAY);
  assert.equal(moveTo(book({ dateFinished: "2026-12-28" }), "sent", TODAY).dateFinished, "2026-12-28");
  assert.equal(moveTo(book({ readingStatus: "Finished", progress: 100 }), "reading", TODAY).progress, 0);
});

test("search, filter and order", () => {
  const books = [
    book({ id: "done", readingStatus: "Finished", reviewStatus: "Published", deadline: "2026-01-01" }),
    book({ id: "b", title: "Quiet Wolves", deadline: "2027-02-01" }),
    book({ id: "a", author: "Orla Wolfe", deadline: "2027-01-10" }),
  ];
  assert.deepEqual(findBooks(books, {}).map((b) => b.id), ["a", "b", "done"]);
  assert.deepEqual(findBooks(books, { sort: "furthest" }).map((b) => b.id), ["b", "a", "done"]);
  assert.deepEqual(findBooks(books, { search: " WOL " }).map((b) => b.id), ["a", "b"]);
  assert.deepEqual(findBooks(books, { stage: "posted" }).map((b) => b.id), ["done"]);
});

test("spreadsheet export quotes text and disarms formulas", () => {
  const row = toCsv([book({ title: 'Say "hi", now', notes: "=HYPERLINK(1)" })]).split("\r\n")[1];
  assert.match(row, /^"Say ""hi"", now"/);
  assert.match(row, /"'=HYPERLINK\(1\)"/);
});

test("feedback opens a filled-in GitHub issue", async () => {
  const { describeSystem, issueUrl } = await import("../src/lib/feedback.ts");
  assert.equal(describeSystem("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0"), "Edge on Windows");
  const url = new URL(issueUrl("https://github.com/a/b", { id: "1", kind: "idea", title: "A & B", what: "More\nlines", about: { version: "2", system: "x" } }));
  assert.deepEqual([url.pathname, url.searchParams.get("title"), url.searchParams.get("labels")], ["/a/b/issues/new", "A & B", "enhancement"]);
});
