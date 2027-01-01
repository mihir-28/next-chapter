/** Turns reminders on and off for one device: /.netlify/functions/push */
import { readAddress, readSchedule } from "../../src/lib/reminders.ts";
import { pushKeys, removeAccount, removeDevice, saveDevice, sender } from "../reminder-store.ts";

// The Android app calls from its own local address.
const APP = { "access-control-allow-origin": "https://localhost", "access-control-allow-headers": "authorization, content-type" };
const answer = (status: number, body: object = {}) => Response.json(body, { status, headers: { "cache-control": "no-store", ...APP } });

/** Asks Firebase who sent this. Nobody can change another account's reminders. */
async function whoIs(request: Request): Promise<string | null> {
  const idToken = /^Bearer (\S{20,4000})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!idToken) return null;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken }), signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const { users } = (await response.json()) as { users?: { localId?: string }[] };
  return users?.[0]?.localId ?? null;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method === "GET") return answer(200, { key: (await pushKeys()).publicKey });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: APP });
  if (request.method !== "POST") return answer(405);

  const text = await request.text();
  if (text.length > 120_000) return answer(413);
  let body: { action?: string; address?: unknown; schedule?: unknown };
  try { body = JSON.parse(text) ?? {}; } catch { return answer(400); }

  const uid = await whoIs(request);
  if (!uid) return answer(401);

  if (body.action === "forget-account") {
    await removeAccount(uid);
    return answer(200);
  }
  const address = readAddress(body.address);
  if (!address) return answer(400);
  if (body.action === "off") {
    await removeDevice(uid, address.endpoint);
    return answer(200);
  }
  if (body.action === "test") {
    const send = await sender();
    const result = await send(address, { title: "Reminders work", body: "You will hear from Next Chapter before a review is due.", url: "/settings", tag: "test" });
    return answer(result === "sent" ? 200 : 410);
  }
  const schedule = readSchedule(body.schedule);
  if (body.action !== "on" || !schedule) return answer(400);
  await saveDevice(uid, { address, ...schedule });
  return answer(200);
}
