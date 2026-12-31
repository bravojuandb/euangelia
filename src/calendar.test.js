import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonths, isSunday, monthWeeks } from "./calendar.js";

test("a month later is the same day, or the last of a shorter month", () => {
  assert.equal(addMonths("2026-12-30", 1), "2027-01-30");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonths("2026-03-31", -1), "2026-02-28");
  assert.equal(addMonths("2028-02-29", 12), "2029-02-28");
  assert.equal(addMonths("2026-01-15", -12), "2025-01-15");
});

test("a month is six whole weeks, from Monday or from Sunday", () => {
  const weeks = monthWeeks("2026-12-30", 1);
  assert.equal(weeks.length, 6);
  assert.ok(weeks.every((week) => week.length === 7 && isSunday(week[6])));
  assert.equal(weeks[0][0], "2026-11-30");
  assert.equal(weeks[0][1], "2026-12-01");
  assert.equal(weeks[5][6], "2027-01-10");
  // The month begins on the first day of the week, and none is lost.
  assert.equal(monthWeeks("2027-02-10", 1)[0][0], "2027-02-01");
  assert.equal(monthWeeks("2026-02-10", 0)[0][0], "2026-02-01");
  assert.ok(monthWeeks("2026-12-30", 0).every((week) => isSunday(week[0])));
});

test("the calendar reaches the first and the last day offered", () => {
  assert.equal(monthWeeks("1583-01-01", 1)[0][5], "1583-01-01");
  assert.ok(monthWeeks("9999-12-31", 1).flat().includes("9999-12-31"));
});
