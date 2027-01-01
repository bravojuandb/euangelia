import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GOSPEL_IDS, VERNACULAR_LANGUAGES } from "./config.js";
import { describeParsing } from "./parsing.js";

test("a parsing reads as a grammar would put it in each language", () => {
  const perfect = "verb perfect participle passive vocative singular feminine";
  assert.equal(describeParsing(perfect, "es"), "verbo · participio perfecto pasivo, vocativo singular femenino");
  assert.equal(describeParsing(perfect, "en"), "verb · perfect passive participle, vocative singular feminine");
  const finite = "verb aorist indicative passive third singular";
  assert.equal(describeParsing(finite, "es"), "verbo · indicativo aoristo pasivo, 3.ª persona del singular");
  assert.equal(describeParsing(finite, "fr"), "verbe · indicatif aoriste passif, 3e personne du singulier");
  assert.equal(
    describeParsing(finite, "pl"),
    "czasownik · tryb oznajmujący, aoryst, strona bierna, 3. osoba liczby pojedynczej",
  );
  const deponent = "verb aorist participle passive deponent nominative singular masculine";
  assert.equal(
    describeParsing(deponent, "es"),
    "verbo · participio aoristo pasivo (con sentido activo), nominativo singular masculino",
  );
  assert.equal(
    describeParsing(deponent, "en"),
    "verb · aorist passive participle (active in meaning), nominative singular masculine",
  );
  assert.equal(
    describeParsing("pronoun personal first genitive plural", "de"),
    "Personalpronomen · 1. Person, Genitiv Plural",
  );
  assert.equal(
    describeParsing("adjective genitive singular masculine or neuter", "es"),
    "adjetivo · genitivo singular masculino o neutro",
  );
  assert.equal(describeParsing("preposition", "it"), "preposizione");
});

test("every parsing of the Gospels has its words in every language", () => {
  const parsings = new Set(
    GOSPEL_IDS.flatMap((gospel) => {
      const url = new URL(`../public/data/${gospel}/words.json`, import.meta.url);
      return JSON.parse(readFileSync(url, "utf8")).parsings;
    }),
  );
  for (const { lang } of VERNACULAR_LANGUAGES) {
    const described = new Map();
    for (const parsing of parsings) {
      const text = describeParsing(parsing, lang);
      assert.doesNotMatch(text, /undefined|null|^ ·/, `${lang}: ${parsing}`);
      // No two parsings read the same.
      assert.ok(!described.has(text), `${lang}: ${parsing} reads as ${described.get(text)}`);
      described.set(text, parsing);
    }
  }
});
