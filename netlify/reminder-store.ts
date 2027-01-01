import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { generateVAPIDKeys, sendNotification } from "web-push";
import type { Push, PushAddress, Schedule } from "../src/lib/reminders.ts";

export interface Device extends Schedule {
  address: PushAddress;
}

const devices = () => getStore({ name: "reminder-devices", consistency: "strong" });
const settings = () => getStore({ name: "reminder-settings", consistency: "strong" });
const CONTACT = "https://nextchapter-app.mihirnagda.in";

/** The pair of keys that proves pushes come from this site. Made once, on first use, and never leaves Netlify. */
export async function pushKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const saved = await settings().get("keys", { type: "json" });
  if (saved) return saved;
  // onlyIfNew: if two requests race, the first pair wins and both read it back.
  await settings().setJSON("keys", generateVAPIDKeys(), { onlyIfNew: true });
  return settings().get("keys", { type: "json" });
}

const keyOf = (uid: string, endpoint: string) => `${uid}/${createHash("sha256").update(endpoint).digest("hex")}`;

export const saveDevice = (uid: string, device: Device) => devices().setJSON(keyOf(uid, device.address.endpoint), device);
export const removeDevice = (uid: string, endpoint: string) => devices().delete(keyOf(uid, endpoint));
export async function removeAccount(uid: string) {
  const { blobs } = await devices().list({ prefix: `${uid}/` });
  await Promise.all(blobs.map(({ key }) => devices().delete(key)));
}

export async function allDevices(): Promise<{ key: string; device: Device }[]> {
  const { blobs } = await devices().list();
  const found = await Promise.all(blobs.map(async ({ key }) => ({ key, device: (await devices().get(key, { type: "json" })) as Device | null })));
  return found.filter((item): item is { key: string; device: Device } => item.device !== null);
}
export const removeKey = (key: string) => devices().delete(key);

export type Send = (address: PushAddress, push: Push) => Promise<"sent" | "gone">;

export async function sender(): Promise<Send> {
  const keys = await pushKeys();
  return async (address, push) => {
    try {
      await sendNotification(address, JSON.stringify(push), { vapidDetails: { subject: CONTACT, ...keys }, TTL: 12 * 60 * 60, urgency: "normal", timeout: 8000 });
      return "sent";
    } catch (error) {
      // The browser dropped this address: reminders were blocked or the app was removed.
      if ([404, 410].includes((error as { statusCode?: number }).statusCode ?? 0)) return "gone";
      throw error;
    }
  };
}
