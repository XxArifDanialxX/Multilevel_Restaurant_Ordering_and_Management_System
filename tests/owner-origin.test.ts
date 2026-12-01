import assert from "node:assert/strict";
import { test } from "node:test";
import { isOwnerSameOriginRequest } from "../lib/owner-auth";

function request(headers: Record<string, string>) {
  return new Request("http://0.0.0.0:3000/api/admin/auth/login", { method: "POST", headers });
}

test("accepts a browser login through Docker's internal address", () => {
  assert.equal(isOwnerSameOriginRequest(request({
    host: "localhost:3000",
    origin: "http://localhost:3000",
    "sec-fetch-site": "same-origin",
  })), true);
});

test("accepts the public host supplied by a reverse proxy", () => {
  assert.equal(isOwnerSameOriginRequest(request({
    host: "web:3000",
    "x-forwarded-host": "restaurant.example",
    "x-forwarded-proto": "https",
    origin: "https://restaurant.example",
  })), true);
});

test("rejects cross-site and malformed origins", () => {
  assert.equal(isOwnerSameOriginRequest(request({
    host: "localhost:3000",
    origin: "https://other.example",
    "sec-fetch-site": "cross-site",
  })), false);
  assert.equal(isOwnerSameOriginRequest(request({ host: "localhost:3000", origin: "null", "sec-fetch-site": "same-origin" })), false);
  assert.equal(isOwnerSameOriginRequest(request({ host: "localhost:3000", origin: "https://other.example" })), false);
});

test("accepts a missing Origin only with browser same-origin metadata", () => {
  assert.equal(isOwnerSameOriginRequest(request({ host: "localhost:3000", "sec-fetch-site": "same-origin" })), true);
  assert.equal(isOwnerSameOriginRequest(request({ host: "localhost:3000" })), false);
});
