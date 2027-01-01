// Run with: npm run test:rules. Talks to the local emulator only, never to real data.
import { test } from "node:test";
import assert from "node:assert/strict";

const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.ok(host, "Start this through the emulator: npm run test:rules");
const base = `http://${host}/v1/projects/demo-next-chapter/databases/(default)/documents`;
const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const as = (uid) => uid ? { authorization: `Bearer ${part({ alg: "none" })}.${part({ sub: uid, user_id: uid, aud: "demo-next-chapter", iss: "https://securetoken.google.com/demo-next-chapter", iat: 1, exp: 9999999999 })}.` } : {};
const call = async (uid, path, method = "GET", body) => (await fetch(base + path, { method, headers: { "content-type": "application/json", ...as(uid) }, body: body && JSON.stringify(body) })).status;
const book = (ownerId) => ({ fields: { ownerId: { stringValue: ownerId }, title: { stringValue: "Book" } } });
const list = (uid, owner) => call(uid, ":runQuery", "POST", { structuredQuery: { from: [{ collectionId: "arcs" }], ...(owner && { where: { fieldFilter: { field: { fieldPath: "ownerId" }, op: "EQUAL", value: { stringValue: owner } } } }) } });

test("each account can only reach its own books", async () => {
  assert.equal(await call("ana", "/arcs?documentId=one", "POST", book("ana")), 200);
  assert.equal(await call("ana", "/arcs/one"), 200);
  assert.equal(await call("ben", "/arcs/one"), 403);
  assert.equal(await call(null, "/arcs/one"), 403);
  assert.equal(await call("ben", "/arcs/one", "PATCH", book("ben")), 403);
  assert.equal(await call("ben", "/arcs/one", "DELETE"), 403);
  assert.equal(await call("ben", "/arcs?documentId=two", "POST", book("ana")), 403);
  assert.equal(await list("ana", "ana"), 200);
  assert.equal(await list("ben", "ana"), 403);
  assert.equal(await list("ben"), 403);
});
