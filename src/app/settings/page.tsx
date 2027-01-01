"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Card, Dialog, Field, fieldInput, PageTitle, primaryButton, quietButton, Select } from "@/components/ui";
import { deleteAccount, explainAuthError, hasUnsentChanges, logOut, useAuth, usesPassword } from "@/context/AuthContext";
import { useDatabase } from "@/context/DatabaseContext";
import { toCsv, todayStr } from "@/lib/books";
import { isNative, shareFile } from "@/lib/native";
import { pushSupport, reminderHour, sendTestReminder, turnOffReminders, turnOnReminders } from "@/lib/push";
import { siteConfig } from "@/lib/siteConfig";
import { getTheme, setTheme, type ThemeChoice } from "@/lib/theme";

const hourLabel = (hour: number) => new Date(2000, 0, 1, hour).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const CANNOT = {
  blocked: "Notifications are blocked for this site. Allow them in your browser's site settings, then come back here.",
  install: "On an iPhone or iPad, add Next Chapter to your Home Screen first. Tap Share, then Add to Home Screen, and open it from there.",
  no: "This browser can't show notifications. Try Chrome, Edge, Firefox or Safari.",
};

function Reminders() {
  const { user } = useAuth();
  const { arcs } = useDatabase();
  const [support, setSupport] = useState<ReturnType<typeof pushSupport> | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  // Only the browser knows these, so they are read after the first paint.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const can = pushSupport(); setSupport(can); if (can === "yes") setHour(reminderHour()); }, []);

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error("Reminders failed:", error);
      toast.error("That didn't work", { description: "Check your connection and try again." });
    } finally {
      setBusy(false);
      setSupport(pushSupport());
      setHour(pushSupport() === "yes" ? reminderHour() : null);
    }
  };
  const turnOn = (at: number) => attempt(async () => {
    if (await turnOnReminders(user!, arcs, at)) toast(`Reminders on, around ${hourLabel(at)}`);
    else toast("Reminders stay off", { description: isNative ? "Allow notifications for Next Chapter in your phone's settings." : "Notifications were not allowed." });
  });

  return (
    <Card>
      <h2 className="display text-[28px]">Reminders</h2>
      <p className="mt-3 text-[18px] leading-relaxed text-soft">A notification three days before a review is due, the day before, on the day, and the day after if you missed it.</p>
      <div className="mt-6 space-y-3">
        {support && support !== "yes" ? <p className="rounded-[24px] bg-bg p-5 text-[17px] leading-relaxed">{CANNOT[support]}</p>
          : hour === null ? <button onClick={() => void turnOn(9)} disabled={busy || !support} className={primaryButton}>{busy ? "One moment..." : "Turn on reminders"}</button> : (
            <>
              <Select aria-label="Time of day" value={hour} disabled={busy} onChange={(event) => void turnOn(Number(event.target.value))}>
                {Array.from({ length: 24 }, (_, item) => <option key={item} value={item}>Around {hourLabel(item)}</option>)}
              </Select>
              <button onClick={() => void attempt(async () => { await sendTestReminder(user!); toast("Sent. It should show up in a moment."); })} disabled={busy} className={quietButton}>Send me a test</button>
              <button onClick={() => void attempt(async () => { await turnOffReminders(user!); toast("Reminders off"); })} disabled={busy} className="h-14 w-full text-[17px] font-semibold text-soft">Turn off on this device</button>
            </>
          )}
      </div>
    </Card>
  );
}

function Theme() {
  const [theme, choose] = useState<ThemeChoice | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => choose(getTheme()), []);
  return (
    <Card>
      <h2 className="display text-[28px]">Appearance</h2>
      <div role="group" aria-label="Theme" className="mt-5 grid grid-cols-3 gap-2 rounded-full bg-bg p-2">
        {(["system", "light", "dark"] as const).map((item) => <button key={item} aria-pressed={theme === item} onClick={() => { setTheme(item); choose(item); }} className={`h-12 rounded-full text-[17px] font-semibold capitalize transition ${theme === item ? "bg-text text-bg" : "text-soft"}`}>{item === "system" ? "Auto" : item}</button>)}
      </div>
    </Card>
  );
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const withPassword = usesPassword(user!);
  return (
    <Dialog title="Delete your account?" onClose={onClose}>
      <form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        const password = String(new FormData(event.currentTarget).get("password") ?? "");
        setBusy(true);
        setError("");
        try { await deleteAccount(password); } catch (reason) { console.error("Deleting failed:", reason); setError(explainAuthError(reason)); setBusy(false); }
      }}>
        <p className="text-[18px] leading-relaxed text-soft">Every book, note and rating will be gone for good. {withPassword ? "Enter your password to confirm." : "Google will ask you to confirm it's you."}</p>
        {withPassword && <Field label="Password" className="bg-bg!"><input name="password" type="password" required autoComplete="current-password" className={fieldInput} /></Field>}
        {error && <p role="alert" className="text-[17px] font-semibold text-late">{error}</p>}
        <button disabled={busy} className={`${primaryButton} bg-late! text-bg!`}>{busy ? "Deleting..." : "Delete everything"}</button>
        <button type="button" onClick={onClose} className={quietButton}>Keep my account</button>
      </form>
    </Dialog>
  );
}

const row = "flex min-h-14 w-full items-center justify-between gap-4 text-left text-[18px] font-semibold";

export default function SettingsPage() {
  const { user } = useAuth();
  const { arcs } = useDatabase();
  const [open, setOpen] = useState<"delete" | "unsent" | null>(null);
  const [leaving, setLeaving] = useState(false);

  const exportBooks = () => {
    const name = `next-chapter-${todayStr()}.csv`;
    if (isNative) return void shareFile(name, toCsv(arcs)).catch((error) => { console.error("Sharing failed:", error); toast.error("Couldn't share the file"); });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([toCsv(arcs)], { type: "text/csv" }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const signOut = async () => {
    setLeaving(true);
    if (await hasUnsentChanges()) { setLeaving(false); return setOpen("unsent"); }
    await logOut();
  };

  return (
    <>
      <title>Settings | Next Chapter</title>
      <PageTitle title="Settings" />
      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-5"><Reminders /><Theme /></div>
        <div className="space-y-5">
          <Card>
            <h2 className="display mb-3 text-[28px]">Your books</h2>
            <button onClick={exportBooks} disabled={arcs.length === 0} className={`${row} disabled:opacity-50`}>Save as a spreadsheet <span className="font-normal text-soft">{arcs.length} {arcs.length === 1 ? "book" : "books"}</span></button>
          </Card>
          <Card>
            <h2 className="display mb-3 text-[28px]">Help</h2>
            {[["Send feedback", "/feedback"], ["Privacy policy", "/privacy"], ["Terms", "/terms"]].map(([label, href]) => <Link key={href} href={href} className={row}>{label}<ChevronRight className="size-5 text-soft" /></Link>)}
          </Card>
          <Card>
            <h2 className="display text-[28px]">Account</h2>
            <p className="mt-2 mb-5 truncate text-[17px] text-soft">{user?.email}</p>
            <button onClick={() => void signOut()} disabled={leaving} className={quietButton}>{leaving ? "Signing out..." : "Sign out"}</button>
            <button onClick={() => setOpen("delete")} className="mt-2 h-14 w-full text-[17px] font-semibold text-late">Delete account</button>
          </Card>
          <p className="pb-4 text-center text-[15px] text-soft">Next Chapter {siteConfig.version}</p>
        </div>
      </div>

      {open === "delete" && <DeleteAccount onClose={() => setOpen(null)} />}
      {open === "unsent" && (
        <Dialog title="Some changes aren't saved online yet" onClose={() => setOpen(null)}>
          <p className="mb-7 text-[18px] leading-relaxed text-soft">Signing out now would lose them. Connect to the internet first, and they save by themselves.</p>
          <div className="space-y-3">
            <button onClick={() => setOpen(null)} className={primaryButton}>Stay signed in</button>
            <button onClick={() => void logOut()} className={`${quietButton} text-late!`}>Sign out and lose them</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
