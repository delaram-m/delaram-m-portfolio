import { test } from "node:test";
import assert from "node:assert/strict";
import { experienceEndDate, experienceTimelineYears } from "./experience-dates.ts";

test("a timeline ending with December 2026 does not show a 2027 boundary", () => {
  assert.deepEqual(experienceTimelineYears(2022 * 12, 2027 * 12), [2022, 2023, 2024, 2025, 2026]);
});

test("2027 is included only when the timeline contains months in 2027", () => {
  assert.deepEqual(experienceTimelineYears(2026 * 12, 2027 * 12 + 1), [2026, 2027]);
});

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