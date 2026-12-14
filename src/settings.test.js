import assert from "node:assert/strict";
import { test } from "node:test";
import { COLUMN_IDS } from "./config.js";
import {
  parseLocation,
  readerLocation,
  readerSettings,
  readingPlace,
  vernacularInLanguage,
} from "./settings.js";

test("invalid saved columns restore all three texts and keep the other settings", () => {
  const settings = {
    gospel: "luke",
    vernacular: "torres-amat",
    fontScale: 1.2,
    welcomed: true,
    view: "daily",
    catena: true,
  };
  for (const columns of [undefined, null, false, 1, "greek", { greek: true }, [], ["unknown"]]) {
    assert.deepEqual(readerSettings({ ...settings, columns }, "arndt"), {
      ...settings,
      columns: COLUMN_IDS,
    });
  }
});

test("saved columns keep the known texts once each, in reading order", () => {
  const columns = ["latin", null, "unknown", "greek", "latin"];
  assert.deepEqual(readerSettings({ columns }, "arndt").columns, ["greek", "latin"]);
  assert.deepEqual(readerSettings({ columns: ["latin"] }, "arndt").columns, ["latin"]);
});

test("only a translation id can name a former translation", () => {
  for (const vernacular of [{ toString: null }, ["spanish"], null, "unknown"]) {
    assert.equal(readerSettings({ vernacular }, "arndt").vernacular, "arndt");
  }
  assert.equal(readerSettings({ vernacular: "spanish" }, "arndt").vernacular, "torres-amat");
  assert.equal(readerSettings({ vernacular: "kjv" }, "arndt").vernacular, "douay-rheims");
});

test("the place left off in the Gospel last read", () => {
  assert.deepEqual(readingPlace({ gospel: "john", chapter: 3, verse: 16 }, "john"), {
    chapter: 3,
    verse: 16,
  });
});

test("no place in another Gospel, or from an old or hand-edited value", () => {
  assert.equal(readingPlace({ gospel: "mark", chapter: 3, verse: 16 }, "john"), null);
  assert.equal(readingPlace(null, "john"), null);
  assert.equal(readingPlace("john/3/16", "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: "3", verse: 16 }, "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: 0, verse: 16 }, "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: 3, verse: 1.5 }, "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: 3 }, "john"), null);
});

test("an address names a place, or a day, and may begin with a language", () => {
  assert.deepEqual(parseLocation("#john/3/16"), { gospel: "john", chapter: 3, verse: 16 });
  assert.deepEqual(parseLocation("#de/john/3"), { gospel: "john", chapter: 3, verse: null, lang: "de" });
  assert.deepEqual(parseLocation("#es/matthew"), { gospel: "matthew", chapter: null, verse: null, lang: "es" });
  assert.deepEqual(parseLocation("#today"), { daily: true, date: null });
  assert.deepEqual(parseLocation("#pl/today"), { daily: true, date: null, lang: "pl" });
  // Not a language the reader offers, or a language and nothing after it.
  assert.equal(parseLocation("#xx/john/3"), null);
  assert.equal(parseLocation("#de"), null);
  assert.equal(parseLocation("#de/"), null);
});

test("Back restores the reading chosen for a date, even after midnight", () => {
  const state = { dailyReading: { date: "2026-12-25", index: 0 } };
  assert.deepEqual(readerLocation("#2026-12-25", state, "2026-12-26"), {
    daily: true,
    date: "2026-12-25",
    option: 0,
  });
  assert.deepEqual(readerLocation("#2026-12-26", state), { daily: true, date: "2026-12-26" });
  assert.deepEqual(readerLocation("#john/3/16", state), { gospel: "john", chapter: 3, verse: 16 });
  assert.deepEqual(readerLocation("#2026-12-25", null), { daily: true, date: "2026-12-25" });
});

test("Back to today follows the local date, with or without a hash", () => {
  const state = { dailyReading: { date: "2026-12-25", index: 2 } };
  for (const hash of ["#today", ""]) {
    assert.deepEqual(readerLocation(hash, state, "2026-12-25"), { daily: true, date: null, option: 2 });
    assert.deepEqual(readerLocation(hash, state, "2026-12-26"), { daily: true, date: null });
  }
  assert.equal(readerLocation("", null), null);
});

test("an invalid reading in the history leaves the day's default in place", () => {
  const date = "2026-12-25";
  for (const index of [-1, 1.5, "2", null]) {
    assert.deepEqual(readerLocation(`#${date}`, { dailyReading: { date, index } }), { daily: true, date });
  }
  assert.equal(readerLocation("", { dailyReading: {} }), null);
});

test("a language opens its first translation, or the one chosen in it", () => {
  assert.equal(vernacularInLanguage("de", "torres-amat"), "arndt");
  assert.equal(vernacularInLanguage("es", "arndt"), "torres-amat");
  assert.equal(vernacularInLanguage("en", "douay-rheims"), "douay-rheims");
  assert.equal(vernacularInLanguage("de", "an old id"), "arndt");
});
