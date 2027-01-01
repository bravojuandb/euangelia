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

// The languages of the Greek dictionary (scripts/build_lexicon.py).
const LEXICON_LANGUAGES = ["en", "es", "fr"];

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
      words: readJSON(`${gospel}/words.json`),
      senses: readJSON(`${gospel}/senses.json`),
      variants: readJSON(`${gospel}/variants.json`),
      catena: readJSON(`${gospel}/catena.json`),
      catenaVersions: Object.fromEntries(
        CATENA_LANGUAGES.map((lang) => [lang, readJSON(`${gospel}/catena.${lang}.json`)]),
      ),
    },
  ]),
);

const lexicon = Object.fromEntries(LEXICON_LANGUAGES.map((lang) => [lang, readJSON(`lexicon/${lang}.json`)]));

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
    const { verses, editions, words, catena, catenaVersions } = gospels[gospel];
    assertCleanText(verses, `${gospel}/verses.json`);
    for (const edition of EDITIONS) {
      assertCleanText(editions[edition], `${gospel}/${edition}.json`);
    }
    assertCleanText(words, `${gospel}/words.json`);
    assertCleanText(catena, `${gospel}/catena.json`);
    for (const [lang, version] of Object.entries(catenaVersions)) {
      assertCleanText(version, `${gospel}/catena.${lang}.json`);
    }
  }
  assertCleanText(readJSON("lectionary.json"), "lectionary.json");
  for (const lang of LEXICON_LANGUAGES) {
    assertCleanText(lexicon[lang], `lexicon/${lang}.json`);
  }
});

// The analysis of the Greek, word by word (scripts/build_words.py).

const wordsOf = (gospel, chapter, verse) => {
  const { verses, editions, words } = gospels[gospel];
  const i = verses.findIndex(([c, v]) => c === chapter && v === verse);
  return editions.greek[i].split(" ").map((word, w) => [
    word,
    words.lemmas[words.verses[i][2 * w]],
    words.parsings[words.verses[i][2 * w + 1]],
  ]);
};

test("each Greek word has its headword and its parsing", () => {
  for (const gospel of GOSPEL_IDS) {
    const { verses, editions, words } = gospels[gospel];
    const file = `${gospel}/words.json`;
    assert.equal(words.verses.length, verses.length, `${file}: verses`);
    const used = { lemmas: new Set(), parsings: new Set() };
    for (const [i, numbers] of words.verses.entries()) {
      const where = `${file}: ${verses[i].join(":")}`;
      const count = editions.greek[i].split(" ").filter(Boolean).length;
      assert.equal(numbers.length, 2 * count, `${where}: words`);
      for (const [n, number] of numbers.entries()) {
        const list = n % 2 ? "parsings" : "lemmas";
        assert.ok(Number.isInteger(number) && words[list][number], `${where}: no ${list}[${number}]`);
        used[list].add(number);
      }
    }
    for (const list of ["lemmas", "parsings"]) {
      assert.equal(new Set(words[list]).size, words[list].length, `${file}: ${list} repeats an entry`);
      assert.equal(used[list].size, words[list].length, `${file}: ${list} has an entry no word uses`);
    }
  }
});

test("each parsing is complete, in a fixed order", () => {
  const declined = "(nominative|genitive|dative|accusative|vocative) (singular|plural) (masculine|feminine|neuter|masculine or neuter)";
  const tense = "(present|imperfect|future|aorist|perfect|pluperfect)";
  const voice = "(active|middle|passive|passive deponent)";
  const person = "(first|second|third)";
  const shapes = [
    `(noun|noun proper|article|adjective|adjective possessive) ${declined}`,
    `adjective (comparative|superlative) ${declined}`,
    `pronoun (personal|demonstrative|relative|interrogative|indefinite|reciprocal) ${declined}`,
    "pronoun personal (first|second) (nominative|genitive|dative|accusative) (singular|plural)",
    `pronoun reflexive ${person} ${declined}`,
    `verb ${tense} (indicative|subjunctive|optative|imperative) ${voice} ${person} (singular|plural)`,
    `verb ${tense} infinitive ${voice}`,
    `verb ${tense} participle ${voice} ${declined}`,
    "verb", // The Aramaic verbs, as in "Talitha koum"
    "adverb( comparative| superlative)?",
    "numeral|preposition|conjunction|particle|interjection",
  ];
  const shape = new RegExp(`^(${shapes.join("|")})$`);
  for (const gospel of GOSPEL_IDS) {
    for (const parsing of gospels[gospel].words.parsings) {
      assert.match(parsing, shape, `${gospel}/words.json`);
    }
  }
});

test("known words have the right headword and parsing", () => {
  assert.deepEqual(wordsOf("john", 1, 1)[4], ["λόγος,", "λόγος", "noun nominative singular masculine"]);
  assert.deepEqual(wordsOf("luke", 1, 28)[6], [
    "κεχαριτωμένη,",
    "χαριτόω",
    "verb perfect participle passive vocative singular feminine",
  ]);
  // Corrected in build_words.py: MACULA files these under other words.
  assert.deepEqual(wordsOf("matthew", 1, 19)[10].slice(1), ["αὐτός", "pronoun personal accusative singular feminine"]);
  assert.deepEqual(wordsOf("matthew", 5, 21)[2].slice(1), ["λέγω", "verb aorist indicative passive third singular"]);
  // Passive in form, but "he answered"; and "fiat", left as it is.
  assert.deepEqual(wordsOf("john", 1, 50)[0].slice(1), [
    "ἀποκρίνομαι",
    "verb aorist indicative passive deponent third singular",
  ]);
  assert.deepEqual(wordsOf("matthew", 6, 10)[4].slice(1), ["γίνομαι", "verb aorist imperative passive third singular"]);
  assert.equal(wordsOf("john", 3, 7)[5][1], "δεῖ");
  assert.equal(wordsOf("john", 13, 1)[6][1], "οἶδα");
  // The woman taken in adultery, which other analyses of the SBLGNT leave out.
  assert.deepEqual(wordsOf("john", 8, 9)[8].slice(1), [
    "ἐξέρχομαι",
    "verb imperfect indicative middle third plural",
  ]);
});

test("the dictionary has every headword, with the same senses in each language", () => {
  const headwords = new Set(GOSPEL_IDS.flatMap((gospel) => gospels[gospel].words.lemmas));
  for (const lang of LEXICON_LANGUAGES) {
    const file = `lexicon/${lang}.json`;
    assert.deepEqual(new Set(Object.keys(lexicon[lang])), headwords, `${file}: headwords`);
    for (const [headword, senses] of Object.entries(lexicon[lang])) {
      assert.ok(senses.length > 0, `${file}: ${headword} has no senses`);
      assert.equal(senses.length, lexicon.en[headword].length, `${file}: ${headword}: senses`);
      for (const [i, [glosses, definition, ...own]] of senses.entries()) {
        const where = `${file}: ${headword} ${i + 1}`;
        assert.ok(glosses || definition, `${where} is empty`);
        // 1, written for this site; 2, reworded here; then 1, in an idiom.
        assert.match(own.join(), /^([12]?|[012],1)$/, where);
        assert.equal(own[1], lexicon.en[headword][i][3], `${where}: an idiom in one language only`);
        // The card says that it is an idiom, and the definition does not.
        if (own[1]) {
          assert.doesNotMatch(definition, /, (literally|literalmente|littéralement)/, where);
        }
        for (const text of [glosses, definition]) {
          assert.equal(typeof text, "string", where);
          // What is left of the source's own markup, or of a bracket, and
          // characters that are not seen.
          assert.doesNotMatch(text, /[{}<>|\u200b\u200e\u200f\ufeff]|\[Glosses/, where);
          assert.equal(text.split("(").length, text.split(")").length, `${where}: brackets`);
        }
      }
    }
  }
});

test("each Greek word points to senses of its headword", () => {
  let known = 0;
  let total = 0;
  for (const gospel of GOSPEL_IDS) {
    const { verses, words, senses } = gospels[gospel];
    assert.equal(senses.length, verses.length, `${gospel}/senses.json: verses`);
    for (const [i, verse] of senses.entries()) {
      const where = `${gospel}/senses.json: ${verses[i].join(":")}`;
      assert.equal(2 * verse.length, words.verses[i].length, `${where}: words`);
      for (const [w, entry] of verse.entries()) {
        const { length } = lexicon.en[words.lemmas[words.verses[i][2 * w]]];
        assert.ok(!Array.isArray(entry) || new Set(entry).size === entry.length, where);
        for (const sense of [entry].flat()) {
          assert.ok(Number.isInteger(sense) && sense >= 0 && sense <= length, `${where}: sense ${sense}`);
        }
        known += entry === 0 ? 0 : 1;
        total += 1;
      }
    }
  }
  // 95.6% of the words have their sense: far fewer would mean that the
  // dictionary and the text no longer match.
  assert.ok(known / total > 0.95, `${known} of ${total} words have a sense`);
});

test("two words of a phrase are not given the same Spanish translation", () => {
  // In πρὸ προσώπου (Mark 1:2) the noun is "faz", and not "delante de" as well.
  for (const gospel of GOSPEL_IDS) {
    const { verses, words, senses } = gospels[gospel];
    for (const [i, verse] of senses.entries()) {
      const told = verse.map((entry, w) => {
        const headword = words.lemmas[words.verses[i][2 * w]];
        const [kind] = words.parsings[words.verses[i][2 * w + 1]].split(" ");
        return { headword, kind, glosses: [entry].flat().filter(Boolean).map((n) => lexicon.es[headword][n - 1][0]) };
      });
      for (const [w, one] of told.entries()) {
        for (const other of told.slice(w + 1, w + 4)) {
          const apart = one.headword !== other.headword && one.kind !== other.kind;
          const shared = apart && one.glosses.find((text) => text && other.glosses.includes(text));
          // "And" is right for both καί and δέ.
          assert.ok(!shared || shared === "y", `${gospel} ${verses[i].join(":")}: ${one.headword}, ${other.headword}: ${shared}`);
        }
      }
    }
  }
});

test("the words that other manuscripts change are those of the Greek, and are told in every language", () => {
  const places = [];
  for (const gospel of GOSPEL_IDS) {
    const { variants } = gospels[gospel];
    assertCleanText(variants, `${gospel}/variants.json`);
    for (const [place, { words, here, reading, ...meanings }] of Object.entries(variants)) {
      const where = `${gospel}/variants.json: ${place}`;
      const verse = wordsOf(gospel, ...place.split(":").map(Number));
      assert.equal(words.map((w) => verse[w][0].replace(/[^\p{L}\p{M}]+$/u, "")).join(" "), here, `${where}: words`);
      assert.notEqual(reading, here, where);
      // With nothing in their place, there is nothing to translate.
      assert.deepEqual(new Set(Object.keys(meanings)), new Set(reading ? VERNACULARS.map(({ lang }) => lang) : []), where);
      assert.ok(Object.values(meanings).every((meaning) => meaning.trim() === meaning && meaning), where);
      assert.match(reading ?? here, /^[\p{Script=Greek}\p{M} ]+$/u, where);
      places.push(`${gospel} ${place}`);
    }
  }
  assert.equal(places.length, 29);
});

test("the senses of the Gospels have a verse to show them", () => {
  const examples = readJSON("lexicon/examples.json");
  assert.deepEqual(Object.keys(examples), Object.keys(lexicon.en));
  // The senses of each headword in each verse: "matthew/1/20 γυνή" → {2}.
  const found = new Map();
  for (const gospel of GOSPEL_IDS) {
    const { verses, words, senses } = gospels[gospel];
    for (const [i, verse] of senses.entries()) {
      for (const [w, entry] of verse.entries()) {
        const headword = words.lemmas[words.verses[i][2 * w]];
        const key = `${gospel}/${verses[i].join("/")} ${headword}`;
        found.set(key, new Set([...(found.get(key) ?? []), ...[entry].flat()]));
      }
    }
  }
  const used = new Set([...found].flatMap(([key, senses]) => [...senses].map((n) => `${key.split(" ")[1]} ${n}`)));
  for (const [headword, verses] of Object.entries(examples)) {
    assert.equal(verses.length, lexicon.en[headword].length, headword);
    assert.ok(verses.some(Boolean), `${headword}: no sense has a verse`);
    for (const [i, verse] of verses.entries()) {
      const where = `${headword} ${i + 1}: ${verse}`;
      // The dictionary does not place those of "to be": they were chosen by hand.
      if (headword === "εἰμί") {
        assert.ok(found.has(`${verse} ${headword}`), where);
      } else if (verse === null) {
        assert.ok(!used.has(`${headword} ${i + 1}`), where);
      } else {
        assert.ok(found.get(`${verse} ${headword}`)?.has(i + 1), where);
      }
    }
  }
  // "To take a wife", in the question of the Sadducees.
  assert.equal(examples["γυνή"][3], "mark/12/20");
});

test("known words have the right sense", () => {
  // The glosses of a word, or its definitions.
  const sense = (gospel, chapter, verse, w, text = 0) => {
    const i = gospels[gospel].verses.findIndex(([c, v]) => c === chapter && v === verse);
    const headword = wordsOf(gospel, chapter, verse)[w][1];
    return [gospels[gospel].senses[i][w]].flat().map((n) => lexicon.en[headword][n - 1][text]);
  };
  // "The Word", and "this saying went out among the brethren".
  assert.deepEqual(sense("john", 1, 1, 4), ["Word"]);
  assert.notDeepEqual(sense("john", 21, 23, 3), ["Word"]);
  // "Born again", or "from above": the dictionary gives both.
  assert.ok(sense("john", 3, 3, 13).length > 1);
  // Moved in build_lexicon.py: the brothers of Jesus, but not Peter's; and
  // "deliver us from evil", or "from the Evil One".
  assert.deepEqual(sense("matthew", 13, 55, 15), ["brother, relative"]);
  assert.deepEqual(sense("matthew", 4, 18, 9), ["brother"]);
  assert.equal(sense("matthew", 6, 13, 11).length, 2);
  // Moved too: "the son of Mary", and "the other Mary".
  assert.deepEqual(sense("mark", 6, 3, 8, 1), ["the mother of Jesus Christ"]);
  assert.deepEqual(sense("matthew", 27, 61, 9, 1), ["the mother of James and Joseph"]);
  assert.deepEqual(sense("matthew", 28, 1, 15, 1), ["the mother of James and Joseph"]);
  // And so were "this my son was dead", which had "useless"; "this man went
  // down justified"; "thy name", which had "reputation"; and Jesus, with none.
  assert.deepEqual(sense("luke", 15, 24, 5, 1), ["pertaining to being dead"]);
  assert.deepEqual(sense("luke", 18, 14, 4), ["to justify, to make righteous"]);
  assert.deepEqual(sense("john", 17, 6, 3), ["name"]);
  assert.deepEqual(sense("john", 8, 9, 20, 1), ["Jesus Christ of Nazareth"]);
  // "And the tables he overthrew", and "convicted by their conscience", which
  // the dictionary's edition lacks.
  assert.deepEqual(sense("john", 2, 15, 25), ["to overturn, to overthrow"]);
  assert.deepEqual(sense("john", 8, 9, 6), ["conscience, moral sensitivity"]);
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
