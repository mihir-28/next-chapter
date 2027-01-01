import type { useRouter } from "next/navigation";

/**
 * Which way a move goes. Deeper is forward, tabs follow their place in the menu,
 * and a screen with one job rises like a sheet. The looks are in globals.css.
 */
export type Move = "forward" | "back" | "right" | "left" | "up" | "down";
const MOVES: Move[] = ["forward", "back", "right", "left", "up", "down"];

const classes = (end: "in" | "out") => ({ ...Object.fromEntries(MOVES.map((move) => [move, `${move}-${end}`])), default: `fade-${end}` }) as Record<string, string> & { default: string };
export const PAGE_IN = classes("in");
export const PAGE_OUT = classes("out");

/** Marks changes to the books, so cards glide then, and not while changing pages. */
export const BOOKS_CHANGED = "books";
export const CARD = { [BOOKS_CHANGED]: "card", default: "none" };

/** A cover travels into its book and back. Between tabs, a whole shelf flying at once is too much. */
export const COVER = { left: "none", right: "none", default: "cover" };

const SHEETS = ["/add", "/edit", "/feedback"];

// Where the person came from. The browser's own "back" cannot be animated, so the app's buttons walk this instead.
let trail: string[] = [];
export function remember(address: string) {
  const path = (item?: string) => item?.split("?")[0];
  if (trail.at(-1) === address) return;
  if (path(trail.at(-1)) === path(address)) trail[trail.length - 1] = address; // Only a filter changed
  else if (trail.at(-2) === address) trail.pop();
  else trail = [...trail, address].slice(-30);
}

export function goBack(router: ReturnType<typeof useRouter>, otherwise: string) {
  const here = (trail.at(-1) ?? "").split("?")[0];
  // Never back into a form that was just left.
  const target = trail.slice(0, -1).findLast((address) => !SHEETS.includes(address.split("?")[0])) ?? otherwise;
  router.push(target, { transitionTypes: [SHEETS.includes(here) ? "down" : "back"] });
}
