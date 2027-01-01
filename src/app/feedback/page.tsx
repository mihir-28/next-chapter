"use client";

import { useState } from "react";
import { BackButton, Field, fieldInput, primaryButton } from "@/components/ui";
import { describeSystem, issueUrl } from "@/lib/feedback";
import { siteConfig } from "@/lib/siteConfig";

export default function FeedbackPage() {
  const [kind, setKind] = useState<"problem" | "idea">("problem");

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title")).trim();
    const what = String(form.get("what")).trim();
    const about = `Next Chapter ${siteConfig.version}, ${describeSystem(navigator.userAgent)}`;
    const email = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "email";
    if (email) window.location.href = `mailto:${siteConfig.email}?subject=${encodeURIComponent(`Next Chapter: ${title}`)}&body=${encodeURIComponent(`${what}\n\n${about}`)}`;
    else window.open(issueUrl(siteConfig.repository, { kind, title, what, about }), "_blank", "noopener");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <title>Feedback | Next Chapter</title>
      <BackButton href="/settings" />
      <h1 className="display pt-5 text-[40px]">Tell us</h1>
      <p className="pb-4 text-[19px] leading-relaxed text-soft">What went wrong, or what would make this better?</p>
      <div role="group" aria-label="Kind" className="grid grid-cols-2 gap-3">
        {(["problem", "idea"] as const).map((item) => <button key={item} type="button" aria-pressed={kind === item} onClick={() => setKind(item)} className={`h-14 rounded-full text-[17px] font-semibold transition ${kind === item ? "bg-text text-bg" : "bg-card"}`}>{item === "problem" ? "A problem" : "An idea"}</button>)}
      </div>
      <Field label="In a few words"><input name="title" required maxLength={120} placeholder={kind === "problem" ? "The cover doesn't save" : "Sort by publisher"} className={fieldInput} /></Field>
      <Field label="Tell us more"><textarea name="what" required rows={6} maxLength={4000} placeholder={kind === "problem" ? "What did you do, and what happened?" : "How would you use it?"} className={`${fieldInput} resize-none text-[18px]! font-normal! leading-relaxed`} /></Field>
      <p className="px-2 py-2 text-base leading-relaxed text-soft">GitHub issues are public, so leave out anything private. Your app version and browser are added. You need a GitHub account, or you can send an email.</p>
      <button value="github" className={primaryButton}>Continue on GitHub</button>
      <button value="email" className="h-14 w-full text-[17px] font-semibold text-act">Send as email instead</button>
    </form>
  );
}
