import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BlobsServer } from "@netlify/blobs/server";
import type { ARC } from "../src/lib/books.ts";
import { clock, pushFor, pushesNow, readAddress, readSchedule, remindersFor, type Push } from "../src/lib/reminders.ts";

const reminder = { id: "one", title: "Quiet Wolves", date: "2027-01-04", read: false };
const address = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: "p", auth: "a" } };

test("reminds three days before, the day before, on the day and once after", () => {
  const days = ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05", "2027-01-06"];
  assert.deepEqual(days.map((day) => pushFor(reminder, day)?.title ?? null), [null, "Review due in 3 days", null, "Review due tomorrow", "Review due today", "Review was due yesterday", null]);
  assert.match(pushFor({ ...reminder, read: true }, "2027-01-04")!.body, /All that is left is the review/);
});

test("uses the hour and the date where the person is", () => {
  // 03:30 in the afternoon UTC on the 3rd is already the 4th in Auckland.
  const now = new Date("2027-01-03T15:30:00Z");
  assert.deepEqual(clock("Pacific/Auckland", now), { today: "2027-01-04", hour: 4 });
  assert.deepEqual(clock("America/Los_Angeles", now), { today: "2027-01-03", hour: 7 });
  assert.equal(clock("UTC", new Date("2027-01-03T00:10:00Z")).hour, 0);
  const schedule = { timeZone: "Asia/Kolkata", hour: 9, reminders: [reminder] };
  const sentAt = Array.from({ length: 24 }, (_, hour) => pushesNow(schedule, new Date(Date.UTC(2027, 0, 4, hour))).length);
  assert.equal(sentAt.reduce((sum, number) => sum + number, 0), 1, "exactly once in a day");
  assert.equal(sentAt[4], 1, "09:30 in India");
});

test("only books that still need something", () => {
  const book = (data: Partial<ARC>): ARC => ({ id: "x", title: "T", author: "A", deadline: "2999-01-01", readingStatus: "To Read", reviewStatus: "Not Started", ownerId: "me", createdAt: null, updatedAt: null, ...data });
  const books = [book({ id: "a" }), book({ id: "b", readingStatus: "Finished" }), book({ id: "c", reviewStatus: "Submitted" }), book({ id: "d", readingStatus: "DNF" }), book({ id: "e", deadline: "2001-01-01" }), book({ id: "f", deadline: "" })];
  assert.deepEqual(remindersFor(books).map(({ id, read }) => [id, read]), [["a", false], ["b", true]]);
});

test("refuses addresses that are not a browser's push service", () => {
  assert.ok(readAddress(address));
  for (const endpoint of ["http://fcm.googleapis.com/x", "https://evil.example/x", "https://fcm.googleapis.com.evil.example/x", "https://fcm.googleapis.com:8443/x", "https://user@127.0.0.1/", "nope"]) assert.equal(readAddress({ ...address, endpoint }), null, endpoint);
  assert.equal(readAddress(null), null);
});

test("refuses broken schedules", () => {
  const good = { timeZone: "Asia/Kolkata", hour: 9, reminders: [reminder] };
  assert.deepEqual(readSchedule(good), good);
  for (const bad of [null, { ...good, timeZone: "Mars/Base" }, { ...good, hour: 24 }, { ...good, hour: 9.5 }, { ...good, reminders: [{ ...reminder, date: "soon" }] }, { ...good, reminders: Array(201).fill(reminder) }]) assert.equal(readSchedule(bad), null);
});

// From here on: the real functions against a local copy of Netlify's storage, with a pretend Firebase and no real pushes.
let server: BlobsServer, directory: string;
const realFetch = globalThis.fetch;
before(async () => {
  directory = await mkdtemp(join(tmpdir(), "nc-blobs-"));
  server = new BlobsServer({ directory, token: "test" });
  const { port } = await server.start() as { port: number };
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: "test", siteID: "site" })).toString("base64");
  globalThis.fetch = async (input, init) => {
    if (!String(input).includes("identitytoolkit")) return realFetch(input, init);
    const { idToken } = JSON.parse(String(init?.body));
    return idToken.startsWith("token-of-") ? Response.json({ users: [{ localId: idToken.split("-")[2] }] }) : Response.json({}, { status: 400 });
  };
});
after(async () => {
  globalThis.fetch = realFetch;
  await server.stop();
  await rm(directory, { recursive: true, force: true });
});

test("the functions: turn on, remind, turn off, forget", async () => {
  const { default: push } = await import("../netlify/functions/push.mts");
  const { remind } = await import("../netlify/functions/remind.mts");
  const post = async (who: string | null, body: unknown) => (await push(new Request("https://site/.netlify/functions/push", { method: "POST", body: JSON.stringify(body), headers: who ? { authorization: `Bearer token-of-${who}-${"x".repeat(20)}` } : {} }))).status;
  const on = (endpoint = address.endpoint) => ({ action: "on", address: { ...address, endpoint }, schedule: { timeZone: "UTC", hour: 9, reminders: [reminder] } });
  const run = async (result: "sent" | "gone" = "sent") => { const sent: Push[] = []; const counts = await remind(new Date("2027-01-04T09:00:00Z"), async (_, item) => { sent.push(item); return result; }); return { sent, counts }; };

  const keys = await Promise.all([1, 2, 3].map(async () => (await (await push(new Request("https://site/x"))).json()).key));
  assert.equal(new Set(keys).size, 1, "one key pair, even when asked at the same moment");

  assert.equal(await post(null, on()), 401);
  assert.equal(await post("ana", { ...on(), address: { ...address, endpoint: "https://evil.example" } }), 400);
  assert.equal(await post("ana", on()), 200);
  assert.equal(await post("ana", on()), 200);
  assert.deepEqual((await run()).sent.map((item) => item.title), ["Review due today"], "the same device is kept once");

  assert.equal(await post("ben", { action: "off", address }), 200);
  assert.equal((await run()).sent.length, 1, "someone else cannot turn it off");
  assert.equal(await post("ana", { action: "off", address }), 200);
  assert.equal((await run()).sent.length, 0);

  await post("ana", on());
  await post("ana", on(`${address.endpoint}2`));
  await post("ben", on(`${address.endpoint}3`));
  assert.equal(await post("ana", { action: "forget-account" }), 200);
  assert.equal((await run()).sent.length, 1, "only the other account is left");
  assert.equal((await run("gone")).counts.gone, 1);
  assert.equal((await run()).sent.length, 0, "a dropped device is removed");
});

test("a phone plans every moment still to come, in its own time", async () => {
  const { planReminders } = await import("../src/lib/reminders.ts");
  const plan = planReminders([reminder, { ...reminder, id: "two", date: "2027-01-03" }], 9, new Date(2027, 0, 2, 9, 30));
  assert.deepEqual(plan.map(({ at, push }) => [at.getDate(), at.getHours(), push.tag, push.title]), [
    [3, 9, "one", "Review due tomorrow"], [3, 9, "two", "Review due today"], [4, 9, "one", "Review due today"], [4, 9, "two", "Review was due yesterday"], [5, 9, "one", "Review was due yesterday"],
  ]);
  assert.equal(planReminders(Array(200).fill({ ...reminder, date: "2027-06-01" }), 9, new Date(2027, 0, 1)).length, 200);
});
