// The pages of the calendar of DatePicker.jsx. Dates are "2026-12-30".

import { addDays, dayNumber, parseISODate, toISODate, weekdayOf } from "./liturgy.js";

// The same day some months later, or earlier; the last of its month where
// that one is shorter: a month after January 31 is February 28.
export function addMonths(iso, months) {
  const [year, month, day] = iso.split("-").map(Number);
  const first = dayNumber(year, month + months, 1);
  const last = dayNumber(year, month + months + 1, 0);
  return toISODate(Math.min(first + day - 1, last));
}

// The six weeks that hold the month of a date, as lists of seven dates; those
// of the months beside it fill the first and the last. Always six, so that
// the calendar keeps its height. `firstWeekday`: 0 for Sunday, 1 for Monday.
export function monthWeeks(iso, firstWeekday) {
  const first = `${iso.slice(0, 8)}01`;
  const start = addDays(first, -((weekdayOf(parseISODate(first)) - firstWeekday + 7) % 7));
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => toISODate(parseISODate(start) + 7 * week + day)),
  );
}

export function isSunday(iso) {
  return weekdayOf(parseISODate(iso)) === 0;
}
