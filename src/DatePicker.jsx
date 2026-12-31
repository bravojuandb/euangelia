import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { addMonths, isSunday, monthWeeks } from "./calendar.js";
import { addDays, parseISODate, weekdayOf } from "./liturgy.js";
import { LITURGY, longDate, monthTitle, weekdayLabels } from "./liturgyText.js";
import { FIRST_DAILY_DATE, isDailyDate, LAST_DAILY_DATE } from "./settings.js";

// Where the calendar below takes the place of the browser's (.date-button in
// App.css). On touch screens the system's own is better under a finger.
const DESKTOP = "(hover: hover) and (pointer: fine)";

// The week begins on Sunday in English, and on Monday in the other languages.
const firstWeekdayOf = (lang) => (lang === "en" ? 0 : 1);

const withinRange = (iso) =>
  iso < FIRST_DAILY_DATE ? FIRST_DAILY_DATE : iso > LAST_DAILY_DATE ? LAST_DAILY_DATE : iso;

function Turn({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      className="calendar-turn"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

// A month at a time, with the date read and today marked, and the Sundays in
// red, as calendars print them. The arrow keys go from day to day, Home and
// End to the ends of the week, and Page Up and Page Down from month to month,
// or from year to year with Shift.
function Calendar({ lang, date, today, onChoose, onClose }) {
  const words = LITURGY[lang];
  const ref = useRef(null);
  // The day the keyboard is on; its month is the one shown.
  const [cursor, setCursor] = useState(date);
  const firstWeekday = firstWeekdayOf(lang);
  const month = cursor.slice(0, 7);
  const turn = (months) => setCursor(withinRange(addMonths(cursor, months)));
  const isFirst = month === FIRST_DAILY_DATE.slice(0, 7);
  const isLast = month === LAST_DAILY_DATE.slice(0, 7);

  const focusDay = () => ref.current.querySelector('.calendar-day[tabindex="0"]').focus();
  useEffect(() => focusDay(), []);

  function onKeyDown(event) {
    if (event.key === "Escape") {
      // Answered here: the commentary open under it stays (App.jsx).
      event.preventDefault();
      onClose(true);
      return;
    }
    if (!event.target.closest(".calendar-day") || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const weekday = (weekdayOf(parseISODate(cursor)) - firstWeekday + 7) % 7;
    const months = event.shiftKey ? 12 : 1;
    const next = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -weekday),
      End: () => addDays(cursor, 6 - weekday),
      PageUp: () => addMonths(cursor, -months),
      PageDown: () => addMonths(cursor, months),
    }[event.key]?.();
    if (next) {
      event.preventDefault();
      if (isDailyDate(next)) {
        flushSync(() => setCursor(next));
        focusDay();
      }
    }
  }

  return (
    <div
      ref={ref}
      className="calendar"
      role="dialog"
      aria-label={words.calendar}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="calendar-header">
        <Turn label={words.previousYear} disabled={isFirst} onClick={() => turn(-12)}>
          «
        </Turn>
        <Turn label={words.previousMonth} disabled={isFirst} onClick={() => turn(-1)}>
          ‹
        </Turn>
        <p className="calendar-title" aria-live="polite">
          {monthTitle(lang, cursor)}
        </p>
        <Turn label={words.nextMonth} disabled={isLast} onClick={() => turn(1)}>
          ›
        </Turn>
        <Turn label={words.nextYear} disabled={isLast} onClick={() => turn(12)}>
          »
        </Turn>
      </div>
      <table role="grid" aria-label={monthTitle(lang, cursor)}>
        <thead>
          <tr>
            {weekdayLabels(lang, firstWeekday).map(({ short, long }) => (
              <th key={long} scope="col" abbr={long}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(cursor, firstWeekday).map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                <td key={day} role="gridcell" aria-selected={day === date}>
                  {isDailyDate(day) && (
                    <button
                      type="button"
                      className={`calendar-day${isSunday(day) ? " is-sunday" : ""}${
                        day.startsWith(month) ? "" : " is-outside"
                      }`}
                      tabIndex={day === cursor ? 0 : -1}
                      aria-label={longDate(lang, day)}
                      aria-current={day === today ? "date" : undefined}
                      onClick={() => onChoose(day)}
                    >
                      {Number(day.slice(8))}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// The date being read: a field to type it in, and a calendar to choose it.
export function DatePicker({ lang, date, today, onGoTo }) {
  const words = LITURGY[lang];
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const [open, setOpen] = useState(false);

  // `back`: whether the keyboard returns to the button that opened it.
  function close(back) {
    setOpen(false);
    if (back) {
      buttonRef.current.focus();
    }
  }

  const onPointerDown = useEffectEvent((event) => {
    if (!ref.current.contains(event.target)) {
      close(false);
    }
  });
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const listener = (event) => onPointerDown(event);
    document.addEventListener("pointerdown", listener);
    return () => document.removeEventListener("pointerdown", listener);
  }, [open]);

  return (
    <span
      ref={ref}
      className="date-field"
      onBlur={(event) => {
        // The Tab key has left it.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <input
        className="reference-input date-input"
        type="date"
        min={FIRST_DAILY_DATE}
        max={LAST_DAILY_DATE}
        aria-label={words.date}
        value={date}
        onChange={(event) => {
          if (isDailyDate(event.target.value)) {
            onGoTo(event.target.value);
          }
        }}
        // To type a date is to leave the calendar.
        onFocus={() => setOpen(false)}
        // The click and the keys that would open the browser's calendar.
        onClick={(event) => {
          if (window.matchMedia(DESKTOP).matches) {
            event.preventDefault();
          }
        }}
        onKeyDown={(event) => {
          const opens = event.key === "F4" || event.key === " " || (event.altKey && event.key === "ArrowDown");
          if (opens && window.matchMedia(DESKTOP).matches) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      />
      <button
        ref={buttonRef}
        type="button"
        className="date-button"
        aria-label={words.calendar}
        title={words.calendar}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M4 6.5h16v13.5H4zM4 10.5h16M8.5 3.5v4.5M15.5 3.5v4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <Calendar
          lang={lang}
          date={date}
          today={today}
          onChoose={(day) => {
            close(true);
            onGoTo(day);
          }}
          onClose={close}
        />
      )}
    </span>
  );
}
