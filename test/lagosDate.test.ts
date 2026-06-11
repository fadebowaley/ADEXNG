import test from "node:test";
import assert from "node:assert/strict";
import { getDateRange, getLagosDateString, getMonthRange, getWeekRange, shiftDateString } from "../src/utils/lagosDate";

test("getLagosDateString respects Lagos business date", () => {
  const lateUtc = new Date("2026-06-10T23:30:00.000Z");
  assert.equal(getLagosDateString(lateUtc), "2026-06-11");
});

test("getWeekRange returns Monday to Sunday", () => {
  const week = getWeekRange("2026-06-11");
  assert.deepEqual(week, { start: "2026-06-08", end: "2026-06-14" });
});

test("shiftDateString and getDateRange stay in YYYY-MM-DD sequence", () => {
  assert.equal(shiftDateString("2026-06-30", 1), "2026-07-01");
  assert.deepEqual(getDateRange("2026-06-08", "2026-06-10"), [
    "2026-06-08",
    "2026-06-09",
    "2026-06-10",
  ]);
});

test("getMonthRange returns the full month bounds", () => {
  assert.deepEqual(getMonthRange("2026-02-03"), {
    start: "2026-02-01",
    end: "2026-02-28",
  });
});
