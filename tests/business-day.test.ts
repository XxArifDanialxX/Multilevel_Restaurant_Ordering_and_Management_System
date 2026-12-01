import assert from "node:assert/strict";
import test from "node:test";
import { businessDateOffset } from "../lib/business-day";

test("Malaysian business date changes at 6:00 AM", () => {
  assert.equal(businessDateOffset(0, Date.parse("2026-11-15T21:59:59Z")), "2026-11-15");
  assert.equal(businessDateOffset(0, Date.parse("2026-11-15T22:00:00Z")), "2026-11-16");
});

test("seven-day trend starts six business dates before today", () => {
  const now = Date.parse("2026-11-15T22:00:00Z");
  assert.equal(businessDateOffset(6, now), "2026-11-10");
});
