/** Who is reminded of what, and when. Shared by the app and the hourly Netlify function. */
import { dateStr, daysLeft, stageOf, type ARC } from "./books.ts";

export interface Reminder {
  id: string;
  title: string;
  /** Review date, YYYY-MM-DD */
  date: string;
  /** Read already, so only the review is missing */
  read: boolean;
}

export interface Schedule {
  timeZone: string;
  /** Hour of the day, 0-23, in that time zone */
  hour: number;
  reminders: Reminder[];
}

export interface Push {
  title: string;
  body: string;
  url: string;
  tag: string;
}

/** Books whose review is still due. */
export const remindersFor = (books: ARC[]): Reminder[] => books
  .filter((book) => ["to-read", "reading", "to-review"].includes(stageOf(book)) && daysLeft(book.deadline) >= -1 && daysLeft(book.deadline) !== Infinity)
  .sort((a, b) => a.deadline.localeCompare(b.deadline))
  .slice(0, 200)
  .map((book) => ({ id: book.id, title: book.title.slice(0, 200), date: book.deadline, read: stageOf(book) === "to-review" }));

/** Three days before, the day before, on the day, and once when it has passed. */
export function pushFor(reminder: Reminder, today: string): Push | null {
  const when = { 3: "Review due in 3 days", 1: "Review due tomorrow", 0: "Review due today", [-1]: "Review was due yesterday" }[daysLeft(reminder.date, today)];
  if (!when) return null;
  return { title: when, body: reminder.read ? `${reminder.title}. All that is left is the review.` : reminder.title, url: `/book?id=${encodeURIComponent(reminder.id)}`, tag: reminder.id };
}

export function clock(timeZone: string, now: Date): { today: string; hour: number } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map(({ type, value }) => [type, value]));
  return { today: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function pushesNow(schedule: Schedule, now: Date): Push[] {
  const { today, hour } = clock(schedule.timeZone, now);
  if (hour !== schedule.hour) return [];
  return schedule.reminders.map((reminder) => pushFor(reminder, today)).filter((push) => push !== null);
}

export interface PushAddress {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

// Only the browsers' own push services, so the function can never be aimed at another server.
const PUSH_SERVICES = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w-]+\.notify\.windows\.com)$/;

export function readAddress(value: unknown): PushAddress | null {
  const { endpoint, keys } = (value ?? {}) as Partial<PushAddress>;
  if (typeof endpoint !== "string" || endpoint.length > 2000 || typeof keys?.p256dh !== "string" || typeof keys.auth !== "string" || keys.p256dh.length > 200 || keys.auth.length > 100) return null;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.port || !PUSH_SERVICES.test(url.hostname)) return null;
  } catch {
    return null;
  }
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

/** Checks everything that comes from outside. */
export function readSchedule(value: unknown): Schedule | null {
  const { timeZone, hour, reminders } = (value ?? {}) as Partial<Schedule>;
  if (typeof timeZone !== "string" || timeZone.length > 64 || !Number.isInteger(hour) || hour! < 0 || hour! > 23 || !Array.isArray(reminders) || reminders.length > 200) return null;
  try { clock(timeZone, new Date()); } catch { return null; }
  const clean: Reminder[] = [];
  for (const item of reminders as Partial<Reminder>[]) {
    if (typeof item?.id !== "string" || item.id.length > 128 || typeof item.title !== "string" || item.title.length > 200 || typeof item.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return null;
    clean.push({ id: item.id, title: item.title, date: item.date, read: item.read === true });
  }
  return { timeZone, hour: hour!, reminders: clean };
}

/** For phones that schedule their own: every moment still to come, soonest first. Android allows 500 alarms for an app. */
export function planReminders(reminders: Reminder[], hour: number, now: Date, most = 200): { at: Date; push: Push }[] {
  return reminders
    .flatMap((reminder) => [-3, -1, 0, 1].map((offset) => {
      const [year, month, day] = reminder.date.split("-").map(Number);
      const at = new Date(year, month - 1, day + offset, hour);
      return { at, push: pushFor(reminder, dateStr(at))! };
    }))
    .filter(({ at }) => at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, most);
}
