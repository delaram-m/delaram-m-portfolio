import { test } from "node:test";
import assert from "node:assert/strict";
import { experienceEndDate } from "./experience-dates.ts";

test("an ongoing November 2026 role spans to the current month", () => {
  assert.deepEqual(
    experienceEndDate([2026, 11], undefined, true, new Date("2026-12-12T18:03:00Z")),
    [2026, 12],
  );
  assert.deepEqual(
    experienceEndDate([2026, 11], undefined, true, new Date("2027-01-10T00:00:00Z")),
    [2027, 1],
  );
});

test("existing single-month roles remain single-month", () => {
  assert.deepEqual(experienceEndDate([2025, 4], undefined, false), [2025, 4]);
});

test("a supplied end date remains unchanged", () => {
  assert.deepEqual(experienceEndDate([2024, 9], [2026, 4], false), [2026, 4]);
});