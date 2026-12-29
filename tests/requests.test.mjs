import assert from "node:assert/strict";
import test from "node:test";
import { readJsonObject } from "../lib/request-body.ts";
import { checkRateLimit } from "../lib/rate-limit.ts";

test("only accept JSON objects and enforce the byte limit without a length header", async () => {
  const read = (body, limit) => readJsonObject(new Request("https://example.test", {
    method: "POST", body,
  }), limit);
  for (const body of ["null", "[]", "{", "42"]) {
    assert.equal((await read(body, 10)).status, 400);
  }
  const body = '{"name":"అ"}';
  assert.equal((await read(body, body.length)).status, 413);
  assert.equal((await read(body, Buffer.byteLength(body))).status, 200);
});

test("overflow traffic stays limited and existing clients keep their quota", () => {
  for (let i = 0; i < 5000; i++) {
    assert.ok(checkRateLimit(`orders:${i}`, 2, 60000).allowed);
  }
  assert.ok(checkRateLimit("orders:first", 1, 60000).allowed);
  assert.equal(checkRateLimit("orders:second", 1, 60000).allowed, false);
  assert.ok(checkRateLimit("orders:1", 2, 60000).allowed);
  assert.ok(checkRateLimit("support:second", 1, 60000).allowed);
});
