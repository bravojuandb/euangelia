import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLocation, readingPlace, vernacularInLanguage } from "./settings.js";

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

test("a language opens its first translation, or the one chosen in it", () => {
  assert.equal(vernacularInLanguage("de", "torres-amat"), "arndt");
  assert.equal(vernacularInLanguage("es", "arndt"), "torres-amat");
  assert.equal(vernacularInLanguage("en", "douay-rheims"), "douay-rheims");
  assert.equal(vernacularInLanguage("de", "an old id"), "arndt");
});
