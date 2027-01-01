"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowLeft, ChevronDown, X } from "lucide-react";
import type { Tone } from "@/lib/books";

export const primaryButton = "flex min-h-16 w-full items-center justify-center gap-2.5 rounded-full bg-act px-7 text-[19px] font-bold text-on-act transition active:scale-[0.98] disabled:opacity-50";
export const quietButton = "flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-raised px-6 text-[17px] font-semibold text-text transition active:scale-[0.98] disabled:opacity-50";
export const roundButton = "grid size-12 shrink-0 place-items-center rounded-full bg-card text-text transition hover:bg-raised active:scale-95";
export const textLink = "font-semibold text-act";

export const TONE_TEXT: Record<Tone, string> = { late: "text-late", soon: "text-soon", ok: "text-ok", done: "text-soft" };

export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section className={`rounded-[28px] bg-card p-6 lg:p-7 ${className}`} {...props} />;
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <h1 className="display text-[40px] lg:text-[46px]">{title}</h1>
      {children}
    </div>
  );
}

export function BackButton({ href, close, label = "Back" }: { href: string; close?: boolean; label?: string }) {
  const Icon = close ? X : ArrowLeft;
  return <Link href={href} aria-label={label} className={roundButton}><Icon className="size-[22px]" /></Link>;
}

/** A field with its label inside, big enough to tap anywhere. */
export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 cursor-text rounded-[24px] bg-card px-6 py-5 focus-within:outline-3 focus-within:outline-act ${className}`}>
      <span className="block text-[15px] text-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[15px] text-soft">{hint}</span>}
    </label>
  );
}
export const fieldInput = "mt-1 block w-full min-w-0 appearance-none bg-transparent text-[19px] font-semibold text-text outline-none placeholder:font-normal placeholder:text-soft/70";

export function Select({ className = "", children, ...props }: React.ComponentProps<"select">) {
  return (
    <span className={`relative block ${className}`}>
      <select className="h-14 w-full appearance-none truncate rounded-full bg-raised pr-12 pl-6 text-[17px] font-semibold text-text [&>option]:bg-card" {...props}>{children}</select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-5 size-5 -translate-y-1/2 text-soft" />
    </span>
  );
}

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-raised">
      <div className="h-full rounded-full bg-act transition-[width] duration-700" style={{ width: `${value}%` }} />
    </div>
  );
}

/** A native dialog: it traps focus and closes with Escape by itself. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) ref.current?.close(); }}
      className="rise w-[calc(100%-32px)] max-w-md rounded-[32px] bg-card text-text"
    >
      <div className="p-7">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 className="display text-[30px]">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className={`${roundButton} -mt-1 -mr-1 bg-raised`}><X className="size-[22px]" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-5">
      <div className="h-12 w-1/2 rounded-full bg-card" />
      <div className="h-56 rounded-[28px] bg-card" />
      <div className="h-56 rounded-[28px] bg-card" />
    </div>
  );
}
