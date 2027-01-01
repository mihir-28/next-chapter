/** Runs every hour and sends the reminders whose chosen hour it is where that person lives. */
import type { Config } from "@netlify/functions";
import { pushesNow } from "../../src/lib/reminders.ts";
import { allDevices, removeKey, sender, type Send } from "../reminder-store.ts";

export async function remind(now: Date, send: Send) {
  const counts = { sent: 0, gone: 0, failed: 0 };
  await Promise.all((await allDevices()).map(async ({ key, device }) => {
    for (const push of pushesNow(device, now)) {
      try {
        const result = await send(device.address, push);
        counts[result] += 1;
        if (result === "gone") return void (await removeKey(key));
      } catch (error) {
        counts.failed += 1;
        console.error("Push failed:", (error as { statusCode?: number }).statusCode ?? (error as Error).message);
      }
    }
  }));
  return counts;
}

export default async function handler() {
  console.log("Reminders:", JSON.stringify(await remind(new Date(), await sender())));
}

export const config: Config = { schedule: "@hourly" };
