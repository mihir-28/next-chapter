import type { User } from "firebase/auth";
import type { ARC } from "./books";
import { allowNotifications, clearPhoneReminders, isNative, scheduleOnPhone, testOnPhone } from "./native";
import { remindersFor } from "./reminders";
import { siteConfig } from "./siteConfig";

// The Android app runs on its own local address.
const ENDPOINT = `${isNative ? siteConfig.url : ""}/.netlify/functions/push`;
const HOUR = "reminder-hour";

/** What this device can do. iPhones only allow notifications for apps on the Home Screen. */
export function pushSupport(): "yes" | "blocked" | "install" | "no" {
  if (isNative) return "yes";
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return Notification.permission === "denied" ? "blocked" : "yes";
  return /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "install" : "no";
}

/** The chosen hour while reminders are on for this device, otherwise null. */
export function reminderHour(): number | null {
  const saved = localStorage.getItem(HOUR);
  return saved === null || (!isNative && Notification.permission !== "granted") ? null : Number(saved);
}

async function call(user: User, body: object) {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${await user.getIdToken()}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Reminders answered ${response.status}`);
}

const currentAddress = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null;

async function subscribe() {
  const registration = await navigator.serviceWorker.ready;
  const response = await fetch(ENDPOINT);
  if (!response.ok) throw new Error(`Reminders answered ${response.status}`);
  const { key } = await response.json();
  const bytes = Uint8Array.from(atob(key.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));
  const old = await registration.pushManager.getSubscription();
  // A subscription made with another key cannot be used.
  if (old && !new Uint8Array(old.options.applicationServerKey ?? new ArrayBuffer(0)).every((byte, index) => byte === bytes[index])) await old.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
}

const scheduleFor = (books: ARC[], hour: number) => ({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, hour, reminders: remindersFor(books) });

/** Returns false when the person says no to notifications. */
export async function turnOnReminders(user: User, books: ARC[], hour: number): Promise<boolean> {
  if (isNative) {
    if (!(await allowNotifications())) return false;
    await scheduleOnPhone(remindersFor(books), hour);
    localStorage.setItem(HOUR, String(hour));
    return true;
  }
  if ((await Notification.requestPermission()) !== "granted") return false;
  const address = await subscribe();
  await call(user, { action: "on", address, schedule: scheduleFor(books, hour) });
  localStorage.setItem(HOUR, String(hour));
  return true;
}

/** Sends the current books again, after one was added, moved or changed. */
export async function updateReminders(user: User, books: ARC[]) {
  const hour = reminderHour();
  if (isNative) return hour === null ? undefined : scheduleOnPhone(remindersFor(books), hour);
  const address = hour === null ? null : await currentAddress();
  if (hour !== null && address) await call(user, { action: "on", address, schedule: scheduleFor(books, hour) });
}

export async function turnOffReminders(user: User) {
  if (isNative) {
    localStorage.removeItem(HOUR);
    return clearPhoneReminders();
  }
  const address = "serviceWorker" in navigator ? await currentAddress() : null;
  localStorage.removeItem(HOUR);
  if (!address) return;
  // Unsubscribing alone stops them, even if the call fails.
  await address.unsubscribe();
  await call(user, { action: "off", address });
}

export async function sendTestReminder(user: User) {
  if (isNative) return testOnPhone();
  await call(user, { action: "test", address: await currentAddress() });
}

/** Also for reminders that this account turned on in a browser. */
export const forgetReminders = (user: User) => call(user, { action: "forget-account" });
