// The integrity of the texts in public/data/, as the build scripts wrote them
// (see docs/data.md). The deployment runs these tests, so a broken file is
// never published. They read only local files.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CATENA_LANGUAGES, GOSPEL_IDS, GOSPELS, VERNACULARS } from "./config.js";

const DATA = new URL("../public/data/", import.meta.url);

function readJSON(name) {
  const text = readFileSync(new URL(name, DATA), "utf8");
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`public/data/${name} is not valid JSON: ${error.message}`, { cause: error });
  }
}

const EDITIONS = [
  "greek",
  "latin",
  "torres-amat",
  "wujek",
  "crampon",
  "martini",
  "arndt",
  "douay-rheims",
];

const SIZES = {
  matthew: { verses: 1071, chapters: 28 },
  mark: { verses: 678, chapters: 16 },
  luke: { verses: 1151, chapters: 24 },
  john: { verses: 879, chapters: 21 },
};

// The only verses with no text, as [edition, gospel, chapter, verse]. A new
// empty verse, or one of these that gains a text, fails the test.
const EMPTY_VERSES = [
  // The SBLGNT is a critical text: it leaves out verses that the oldest
  // manuscripts lack, most of them brought in later from a parallel passage.
  // The Latin and the translations have them.
  ["greek", "matthew", 17, 21], // "This kind goeth not out but by prayer and fasting", from Mark 9:29
  ["greek", "matthew", 18, 11], // "The Son of man is come to save that which was lost", from Luke 19:10
  ["greek", "matthew", 23, 14], // The woe on those who devour widows' houses, from Mark 12:40
  ["greek", "mark", 7, 16], // "If any man have ears to hear, let him hear", from Mark 4:23
  ["greek", "mark", 9, 44], // "Where their worm dieth not", from Mark 9:48
  ["greek", "mark", 9, 46], // The same words again, from Mark 9:48
  ["greek", "mark", 11, 26], // "If ye do not forgive...", from Matthew 6:15
  ["greek", "mark", 15, 28], // "He was numbered with the transgressors", from Luke 22:37
  ["greek", "luke", 17, 36], // "Two men shall be in the field", from Matthew 24:40
  ["greek", "luke", 23, 17], // The custom of releasing a prisoner at the feast, from Mark 15:6
  ["greek", "john", 5, 4], // The angel who troubled the water of the pool
  // The 1836 printing of Torres Amat skips from "...en una fuente," in 14:11
  // to 14:13.
  ["torres-amat", "matthew", 14, 12],
];

// U+FFFD stands for bytes that could not be decoded; control characters,
// line breaks and tabs included, have no place in a verse or a comment.
const BAD_CHARACTER = /[�\p{Cc}]/u;

// Every string in a parsed JSON value, with where it is.
function* strings(value, where) {
  if (typeof value === "string") {
    yield [value, where];
  } else if (Array.isArray(value)) {
    for (const [i, item] of value.entries()) {
      yield* strings(item, `${where}[${i}]`);
    }
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      yield* strings(item, `${where}.${key}`);
    }
  }
}

function assertCleanText(value, file) {
  for (const [text, where] of strings(value, file)) {
    const match = text.match(BAD_CHARACTER);
    assert.equal(match, null, `${where} has U+${match?.[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  }
}

const gospels = Object.fromEntries(
  GOSPEL_IDS.map((gospel) => [
    gospel,
    {
      verses: readJSON(`${gospel}/verses.json`),
      editions: Object.fromEntries(EDITIONS.map((edition) => [edition, readJSON(`${gospel}/${edition}.json`)])),
      catena: readJSON(`${gospel}/catena.json`),
      catenaVersions: Object.fromEntries(
        CATENA_LANGUAGES.map((lang) => [lang, readJSON(`${gospel}/catena.${lang}.json`)]),
      ),
    },
  ]),
);

const verseKeys = Object.fromEntries(
  GOSPEL_IDS.map((gospel) => [gospel, new Set(gospels[gospel].verses.map(([c, v]) => `${c}:${v}`))]),
);

const exists = (gospel, chapter, verse) => verseKeys[gospel]?.has(`${chapter}:${verse}`) ?? false;

const before = ([c1, v1], [c2, v2]) => c1 < c2 || (c1 === c2 && v1 <= v2);

test("every translation the reader offers has its file", () => {
  for (const { id } of VERNACULARS) {
    assert.ok(EDITIONS.includes(id), id);
  }
  assert.deepEqual(Object.keys(SIZES), GOSPEL_IDS);
});

test("each Gospel's example in the reference field is one of its verses", () => {
  for (const { id, example } of GOSPELS) {
    assert.ok(exists(id, ...example), `${id} ${example.join(":")}`);
  }
});

test("each Gospel has its verses and chapters", () => {
  for (const gospel of GOSPEL_IDS) {
    const { verses } = gospels[gospel];
    assert.equal(verses.length, SIZES[gospel].verses, `${gospel}: verses`);
    const chapters = [...new Set(verses.map(([chapter]) => chapter))];
    assert.deepEqual(
      chapters,
      Array.from({ length: SIZES[gospel].chapters }, (_, i) => i + 1),
      `${gospel}: chapters`,
    );
  }
});

test("verses.json lists each verse once, in reading order", () => {
  for (const gospel of GOSPEL_IDS) {
    const { verses } = gospels[gospel];
    for (const [i, entry] of verses.entries()) {
      assert.ok(
        entry.length === 2 && entry.every((n) => Number.isInteger(n) && n > 0),
        `${gospel}/verses.json[${i}] is ${JSON.stringify(entry)}`,
      );
    }
    assert.equal(verseKeys[gospel].size, verses.length, `${gospel}: a verse appears twice`);
    for (let i = 1; i < verses.length; i++) {
      assert.ok(
        before(verses[i - 1], verses[i]),
        `${gospel}: ${verses[i - 1].join(":")} comes before ${verses[i].join(":")}`,
      );
    }
  }
});

test("each edition has a text for each verse", () => {
  for (const gospel of GOSPEL_IDS) {
    for (const edition of EDITIONS) {
      const texts = gospels[gospel].editions[edition];
      assert.ok(Array.isArray(texts), `${gospel}/${edition}.json is not a list`);
      assert.equal(texts.length, gospels[gospel].verses.length, `${gospel}/${edition}.json: entries`);
      for (const [i, text] of texts.entries()) {
        assert.equal(typeof text, "string", `${gospel}/${edition}.json[${i}]`);
      }
    }
  }
});

test("only the known verses are empty", () => {
  const found = [];
  for (const gospel of GOSPEL_IDS) {
    const { verses, editions } = gospels[gospel];
    for (const edition of EDITIONS) {
      editions[edition].forEach((text, i) => {
        if (!text.trim()) {
          found.push(`${edition} ${gospel} ${verses[i].join(":")}`);
        }
      });
    }
  }
  const expected = EMPTY_VERSES.map(([edition, gospel, c, v]) => `${edition} ${gospel} ${c}:${v}`);
  assert.deepEqual(found.sort(), expected.sort());
});

test("no text has a replacement or control character", () => {
  for (const gospel of GOSPEL_IDS) {
    const { verses, editions, catena, catenaVersions } = gospels[gospel];
    assertCleanText(verses, `${gospel}/verses.json`);
    for (const edition of EDITIONS) {
      assertCleanText(editions[edition], `${gospel}/${edition}.json`);
    }
    assertCleanText(catena, `${gospel}/catena.json`);
    for (const [lang, version] of Object.entries(catenaVersions)) {
      assertCleanText(version, `${gospel}/catena.${lang}.json`);
    }
  }
  assertCleanText(readJSON("lectionary.json"), "lectionary.json");
});

test("the commentary names its Fathers and points only to verses that exist", () => {
  for (const gospel of GOSPEL_IDS) {
    const { fathers, comments } = gospels[gospel].catena;
    const file = `${gospel}/catena.json`;
    assert.ok(Array.isArray(fathers) && fathers.length > 0, `${file}: no "fathers"`);
    assert.ok(fathers.every((name) => typeof name === "string" && name.trim()), `${file}: a Father has no name`);
    assert.ok(Array.isArray(comments) && comments.length > 0, `${file}: no "comments"`);
    for (const [i, comment] of comments.entries()) {
      const [father, c1, v1, c2, v2, cite, paragraphs] = comment;
      const where = `${file}: comments[${i}]`;
      assert.equal(comment.length, 7, where);
      assert.ok(Number.isInteger(father) && father >= 0 && father < fathers.length, `${where}: father ${father}`);
      assert.ok(exists(gospel, c1, v1), `${where}: no verse ${c1}:${v1}`);
      assert.ok(exists(gospel, c2, v2), `${where}: no verse ${c2}:${v2}`);
      assert.ok(before([c1, v1], [c2, v2]), `${where}: ends at ${c2}:${v2} before ${c1}:${v1}`);
      assert.equal(typeof cite, "string", where);
      assert.ok(Array.isArray(paragraphs) && paragraphs.length > 0, `${where}: no text`);
    }
  }
});

test("each version of the commentary has every excerpt of the English, on the same verses", () => {
  for (const gospel of GOSPEL_IDS) {
    const { catena, catenaVersions } = gospels[gospel];
    for (const [lang, version] of Object.entries(catenaVersions)) {
      const file = `${gospel}/catena.${lang}.json`;
      assert.equal(version.fathers.length, catena.fathers.length, `${file}: fathers`);
      assert.ok(version.fathers.every((name) => typeof name === "string" && name.trim()), `${file}: a Father has no name`);
      assert.equal(version.comments.length, catena.comments.length, `${file}: comments`);
      for (const [i, comment] of version.comments.entries()) {
        const english = catena.comments[i];
        const where = `${file}: comments[${i}]`;
        // The same author, verses and work as the English excerpt.
        assert.deepEqual(comment.slice(0, 6), english.slice(0, 6), where);
        const paragraphs = comment[6];
        assert.equal(paragraphs.length, english[6].length, `${where}: paragraphs`);
        assert.ok(paragraphs.every((p) => typeof p === "string" && p.trim()), `${where}: an empty paragraph`);
      }
    }
  }
});

test("the Lectionary points only to verses that exist", () => {
  const lectionary = readJSON("lectionary.json");
  assert.ok(Object.keys(lectionary).length > 0);
  for (const [day, { main, options }] of Object.entries(lectionary)) {
    assert.ok(Array.isArray(options) && options.length > 0, `${day}: no reading`);
    assert.ok(Number.isInteger(main) && main >= 0 && main < options.length, `${day}: main ${main}`);
    for (const { gospel, ref, segments } of options) {
      const where = `${day}: ${gospel} ${ref}`;
      assert.ok(GOSPEL_IDS.includes(gospel), where);
      assert.ok(Array.isArray(segments) && segments.length > 0, `${where}: no verses`);
      for (const [c1, v1, c2, v2] of segments) {
        assert.ok(exists(gospel, c1, v1), `${where}: no verse ${c1}:${v1}`);
        assert.ok(exists(gospel, c2, v2), `${where}: no verse ${c2}:${v2}`);
        assert.ok(before([c1, v1], [c2, v2]), `${where}: ends at ${c2}:${v2} before ${c1}:${v1}`);
      }
    }
  }
});
