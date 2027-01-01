"use client";

import Link from "next/link";
import { useState } from "react";
import { BackButton, Field, fieldInput, primaryButton, quietButton } from "@/components/ui";
import { aboutLine, describeSystem, issueUrl, sendFeedback, type Feedback } from "@/lib/feedback";
import { siteConfig } from "@/lib/siteConfig";

export default function FeedbackPage() {
  const [kind, setKind] = useState<Feedback["kind"]>("problem");
  const [id, setId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<{ message: string; feedback: Feedback } | null>(null);
  const [sent, setSent] = useState<{ number: number; url: string } | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const feedback: Feedback = { id, kind, title: String(form.get("title")).trim(), what: String(form.get("what")).trim(), about: { version: siteConfig.version, system: describeSystem(navigator.userAgent) } };
    setBusy(true);
    setFailed(null);
    try {
      setSent(await sendFeedback(siteConfig.feedbackRelay, feedback));
    } catch (error) {
      console.error("Feedback failed:", error);
      // Our own answers are sentences. The browser's are not.
      const message = navigator.onLine && error instanceof Error && error.constructor === Error ? error.message : "Couldn't send it. Check your connection.";
      setFailed({ message, feedback });
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="pt-10">
        <title>Thank you | Next Chapter</title>
        <h1 className="display text-[44px]">Thank you!</h1>
        <p className="mt-4 mb-9 text-[19px] leading-relaxed text-soft">Your message is issue {sent.number}. You can follow what happens with it on GitHub.</p>
        <div className="space-y-3">
          <a href={sent.url} target="_blank" rel="noopener noreferrer" className={primaryButton}>See it on GitHub</a>
          <button onClick={() => { setSent(null); setId(crypto.randomUUID()); }} className={quietButton}>Send something else</button>
          <Link href="/settings" className="flex h-14 items-center justify-center text-[17px] font-semibold text-act">Back to settings</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <title>Feedback | Next Chapter</title>
      <BackButton href="/settings" />
      <h1 className="display pt-5 text-[40px]">Tell us</h1>
      <p className="pb-4 text-[19px] leading-relaxed text-soft">What went wrong, or what would make this better?</p>
      <div role="group" aria-label="Kind" className="grid grid-cols-2 gap-3">
        {(["problem", "idea"] as const).map((item) => <button key={item} type="button" aria-pressed={kind === item} onClick={() => setKind(item)} className={`h-14 rounded-full text-[17px] font-semibold transition ${kind === item ? "bg-text text-bg" : "bg-card"}`}>{item === "problem" ? "A problem" : "An idea"}</button>)}
      </div>
      <Field label="In a few words"><input name="title" required maxLength={120} placeholder={kind === "problem" ? "The cover doesn't save" : "Sort by publisher"} className={fieldInput} /></Field>
      <Field label="Tell us more"><textarea name="what" required rows={6} maxLength={4000} placeholder={kind === "problem" ? "What did you do, and what happened?" : "How would you use it?"} className={`${fieldInput} resize-none text-[18px]! font-normal! leading-relaxed`} /></Field>
      <p className="px-2 py-2 text-base leading-relaxed text-soft">This becomes a public issue on GitHub, so leave out anything private. Your app version and browser are added, and nothing from your account.</p>
      {failed && (
        <div role="alert" className="rounded-[24px] bg-card p-6">
          <p className="text-[18px] font-semibold text-late">{failed.message}</p>
          <p className="mt-2 text-[17px] text-soft">Try again, or send it another way:</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <a href={issueUrl(siteConfig.repository, failed.feedback)} target="_blank" rel="noopener noreferrer" className={quietButton}>Open on GitHub</a>
            <a href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(`Next Chapter: ${failed.feedback.title}`)}&body=${encodeURIComponent(`${failed.feedback.what}\n\n${aboutLine(failed.feedback)}`)}`} className={quietButton}>Send an email</a>
          </div>
        </div>
      )}
      <button disabled={busy} className={primaryButton}>{busy ? "Sending..." : "Send"}</button>
    </form>
  );
}
