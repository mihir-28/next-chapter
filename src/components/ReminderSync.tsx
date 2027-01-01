"use client";

import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useDatabase } from "@/context/DatabaseContext";
import { pushSupport, reminderHour, updateReminders } from "@/lib/push";
import { remindersFor } from "@/lib/reminders";

const SENT = "reminders-sent";

/** Keeps the reminders in step with the books, on devices where they are on. */
export default function ReminderSync() {
  const { user } = useAuth();
  const { arcs, loading, failed } = useDatabase();

  useEffect(() => {
    if (!user || loading || failed || pushSupport() !== "yes" || reminderHour() === null) return;
    const current = `${user.uid} ${Intl.DateTimeFormat().resolvedOptions().timeZone} ${JSON.stringify(remindersFor(arcs))}`;
    if (localStorage.getItem(SENT) === current) return;
    // Waits for a pause in the changes. If it fails, for example offline, the next change or visit tries again.
    const timer = setTimeout(() => void updateReminders(user, arcs).then(() => localStorage.setItem(SENT, current), () => {}), 3000);
    return () => clearTimeout(timer);
  }, [user, arcs, loading, failed]);

  return null;
}
