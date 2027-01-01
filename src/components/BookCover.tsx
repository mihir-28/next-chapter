"use client";

import { useState, ViewTransition } from "react";
import { COVER } from "@/lib/motion";

// A drawn cover for books without one: background, shape, text.
const COLOURS = [["#0F5C5B", "#F3B49B", "#FDF1E4"], ["#F2B8C6", "#9C1F4B", "#4A0E26"], ["#22305E", "#F7D774", "#FFF7DF"], ["#D9E3DC", "#2F5D46", "#16352A"], ["#B8431D", "#FFE3B8", "#FFF6E8"], ["#3A1F4D", "#A7D08C", "#F0F7E8"]];
const SHAPES = [
  "M23 78a27 27 0 1 0 54 0a27 27 0 1 0-54 0Z",
  "M0 88c20-26 38-26 54-6s30 14 46-8v76H0Z",
  "M24 118V82a26 26 0 0 1 52 0v36Z",
  "M58 50a26 26 0 1 0 17 40 22 22 0 0 1-17-40Z",
  "M14 62h72v9H14ZM14 80h72v9H14ZM14 98h72v9H14Z",
  "M50 52c30 18 30 48 0 66-30-18-30-48 0-66Z",
];

function hash(text: string) {
  let value = 0;
  for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) >>> 0;
  return value;
}

/** With the book's `id`, the cover travels between screens that show the same book. */
export default function BookCover({ id, ...cover }: CoverProps & { id?: string }) {
  return id ? <ViewTransition name={`cover-${id}`} share={COVER} default="none"><Cover {...cover} /></ViewTransition> : <Cover {...cover} />;
}

interface CoverProps {
  title: string;
  author: string;
  coverUrl?: string;
  className?: string;
}

/** Give it a width. Text on a drawn cover scales with it. */
function Cover({ title, author, coverUrl, className = "" }: CoverProps) {
  const [broken, setBroken] = useState<string>();
  const frame = `@container relative aspect-[2/3] shrink-0 overflow-hidden rounded-[6%/4%] ${className}`;

  if (coverUrl && coverUrl !== broken) {
    // Covers come from any site or from the device, so the Next image service cannot handle them.
    // eslint-disable-next-line @next/next/no-img-element
    return <div className={`${frame} bg-raised`}><img src={coverUrl} alt="" loading="lazy" onError={() => setBroken(coverUrl)} className="size-full object-cover" /></div>;
  }

  const seed = hash(title);
  const [background, shape, ink] = COLOURS[seed % COLOURS.length];
  const art = SHAPES[hash(author + title) % SHAPES.length];
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  return (
    <div aria-hidden="true" className={frame} style={{ background, color: ink }}>
      <svg viewBox="0 0 100 150" className="absolute inset-0 size-full" fill={shape}><path d={art} /></svg>
      <p className="display absolute inset-x-[9%] top-[6%] line-clamp-3 pb-[0.15em] leading-[1.06] wrap-break-word" style={{ fontSize: `${Math.min(12.5, 128 / longest)}cqw` }}>{title}</p>
      <p className="absolute inset-x-[9%] bottom-[5%] truncate text-[7.2cqw] font-semibold" style={{ color: art === SHAPES[1] ? background : ink }}>{author}</p>
    </div>
  );
}
