import {
  COLUMN_IDS,
  FALLBACK_VERNACULAR,
  FONT_SCALES,
  FORMER_VERNACULAR_IDS,
  GOSPEL_IDS,
  VERNACULARS,
} from "./config.js";
import { parseISODate, todayISO } from "./liturgy.js";

// The two ways of reading: a whole Gospel, or the Gospel of the day.
export const VIEWS = ["reader", "daily"];
export const FIRST_DAILY_DATE = "1583-01-01";
export const LAST_DAILY_DATE = "9999-12-31";

const STORAGE_KEY = "euangelia:settings";

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private browsing or storage disabled: settings last for this visit only.
  }
}

// The first of the browser's languages, in the reader's order of preference,
// that has a translation here.
function browserVernacular() {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const language of languages) {
    const code = language?.toLowerCase().split("-")[0];
    const match = VERNACULARS.find((vernacular) => vernacular.lang === code);
    if (match) {
      return match.id;
    }
  }
  return FALLBACK_VERNACULAR;
}

export function loadSettings() {
  return readerSettings(readStorage(), browserVernacular());
}

// Check each setting separately so that an old or hand-edited value leaves
// the reader's other choices intact.
export function readerSettings(stored, defaultVernacular) {
  const columns = Array.isArray(stored.columns)
    ? COLUMN_IDS.filter((id) => stored.columns.includes(id))
    : [];
  const id = stored.vernacular;
  const vernacular = typeof id === "string" ? (FORMER_VERNACULAR_IDS[id] ?? id) : null;
  return {
    gospel: GOSPEL_IDS.includes(stored.gospel) ? stored.gospel : "john",
    vernacular: VERNACULARS.some((v) => v.id === vernacular) ? vernacular : defaultVernacular,
    columns: columns.length ? columns : COLUMN_IDS,
    fontScale: FONT_SCALES.includes(stored.fontScale) ? stored.fontScale : 1,
    welcomed: stored.welcomed === true,
    view: VIEWS.includes(stored.view) ? stored.view : "reader",
    catena: stored.catena === true,
  };
}

// Where the reader left off in a Gospel, kept apart from the settings: it
// changes as the page scrolls. { gospel, chapter, verse }.
const PLACE_KEY = "euangelia:place";

// `place` null: the reader was at the head of the Gospel, before its text.
export function saveReadingPlace(place) {
  try {
    if (place) {
      localStorage.setItem(PLACE_KEY, JSON.stringify(place));
    } else {
      localStorage.removeItem(PLACE_KEY);
    }
  } catch {
    // Private browsing or storage disabled: the place is not kept.
  }
}

// The place left off in `gospel`, if that is the Gospel last read:
// { chapter, verse }, or null.
export function loadReadingPlace(gospel) {
  try {
    return readingPlace(JSON.parse(localStorage.getItem(PLACE_KEY)), gospel);
  } catch {
    return null;
  }
}

// A stored place, checked: an old or hand-edited value is no place at all.
export function readingPlace(stored, gospel) {
  const number = (value) => Number.isInteger(value) && value > 0 && value < 1000;
  return stored?.gospel === gospel && number(stored.chapter) && number(stored.verse)
    ? { chapter: stored.chapter, verse: stored.verse }
    : null;
}

export function isDailyDate(date) {
  return date >= FIRST_DAILY_DATE && date <= LAST_DAILY_DATE && parseISODate(date) !== null;
}

// The languages a translation is offered in: "es", "de", "en" …
const LANGUAGES = new Set(VERNACULARS.map((vernacular) => vernacular.lang));

// The address names the place being read: "#john", "#john/3" or "#john/3/16";
// or the day whose Gospel is read: "#today" or "#2026-11-24". A language may
// come first, "#de/john/3": the pages of each chapter open the reader so, in
// their own language, whatever translation the reader last chose; it comes
// back as `lang`.
export function parseLocation(hash) {
  const [first, ...rest] = hash.replace(/^#/, "").split("/");
  if (LANGUAGES.has(first) && rest.length) {
    const place = parsePlace(rest.join("/"));
    return place && { ...place, lang: first };
  }
  return parsePlace([first, ...rest].join("/"));
}

function parsePlace(text) {
  if (text === "today") {
    return { daily: true, date: null };
  }
  if (isDailyDate(text)) {
    return { daily: true, date: text };
  }
  const [gospel, chapter, verse] = text.split("/");
  if (!GOSPEL_IDS.includes(gospel)) {
    return null;
  }
  const number = (part) => (/^[1-9]\d{0,2}$/.test(part ?? "") ? Number(part) : null);
  const chapterNumber = number(chapter);
  return {
    gospel,
    chapter: chapterNumber,
    verse: chapterNumber ? number(verse) : null,
  };
}

// Keep the day's reading in this history entry. "Read it in context" opens
// a new entry, so Back can restore the choice without changing shared links.
export function rememberDailyReading(date, index) {
  history.replaceState({ ...history.state, dailyReading: { date, index } }, "");
}

export function readerLocation(hash, state, today = todayISO()) {
  const saved = state?.dailyReading;
  // The reader can open on today's Gospel from the saved view, with no hash.
  const place = !hash && isDailyDate(saved?.date) ? { daily: true, date: null } : parseLocation(hash);
  // Today may have changed while the reader was in the full Gospel.
  if (!place?.daily || saved?.date !== (place.date ?? today)) {
    return place;
  }
  const { index } = saved;
  return Number.isInteger(index) && index >= 0 ? { ...place, option: index } : place;
}

// Sent on the window when the page writes its own address. replaceState,
// unlike a link or the back button, fires no "hashchange"; analytics.js
// listens for both.
export const LOCATION_CHANGE = "euangelia:locationchange";

function replaceLocation(hash) {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new Event(LOCATION_CHANGE));
}

// The translation to read in a language: the one chosen if it is in that
// language, or else the language's first.
export function vernacularInLanguage(lang, current) {
  const chosen = VERNACULARS.find((vernacular) => vernacular.id === current);
  return chosen?.lang === lang ? current : VERNACULARS.find((vernacular) => vernacular.lang === lang).id;
}

export function writeLocation(gospel, chapter = null, verse = null) {
  const parts = [gospel, chapter, chapter ? verse : null].filter((part) => part != null);
  replaceLocation(`#${parts.join("/")}`);
}

// `date` null is today, whichever day that is when the page is opened.
export function writeDailyLocation(date) {
  replaceLocation(`#${date ?? "today"}`);
}
