// Interface names of the Gospels live in i18n.js; these are the Greek and
// Latin titles shown in the masthead. `example`: the verse the reference
// field gives as an example in each Gospel, as [chapter, verse].
export const GOSPELS = [
  { id: "matthew", heading: "Κατὰ Ματθαῖον", subheading: "Secundum Matthaeum", example: [16, 16] },
  { id: "mark", heading: "Κατὰ Μᾶρκον", subheading: "Secundum Marcum", example: [10, 45] },
  { id: "luke", heading: "Κατὰ Λουκᾶν", subheading: "Secundum Lucam", example: [1, 38] },
  { id: "john", heading: "Κατὰ Ἰωάννην", subheading: "Secundum Ioannem", example: [6, 51] },
];

export const GOSPEL_IDS = GOSPELS.map((gospel) => gospel.id);

// The translations offered for the first column. `id` names the text's file,
// public/data/<gospel>/<id>.json; `lang` also selects the interface language
// in i18n.js. A language with several translations gets one button with a
// menu of them, and the chosen one's `edition` shows under its name. `note`
// heads the column and names the translation in the menu. The first
// translation of a language is the one a browser in that language starts with.
export const VERNACULARS = [
  { id: "torres-amat", label: "Español", note: "Torres Amat, 1836", lang: "es" },
  { id: "arndt", label: "Deutsch", note: "Allioli-Arndt, 1914", lang: "de" },
  {
    id: "douay-rheims",
    label: "English",
    edition: "Douay-Rheims",
    note: "Douay-Rheims, 1899",
    lang: "en",
  },
  { id: "crampon", label: "Français", note: "Crampon, 1923", lang: "fr" },
  { id: "martini", label: "Italiano", note: "Martini, 1769–1781", lang: "it" },
  { id: "wujek", label: "Polski", note: "Biblia Wujka, 1923", lang: "pl" },
];

// The translations grouped by language, in the order above, for the buttons.
export const VERNACULAR_LANGUAGES = VERNACULARS.reduce((languages, vernacular) => {
  const language = languages.find((entry) => entry.lang === vernacular.lang);
  if (language) {
    language.translations.push(vernacular);
  } else {
    languages.push({ lang: vernacular.lang, label: vernacular.label, translations: [vernacular] });
  }
  return languages;
}, []);

// For a browser in a language without a translation here.
export const FALLBACK_VERNACULAR = "douay-rheims";

// Translation ids no longer offered, as they may still be stored in a
// reader's browser, and the translation each one now opens: the ids from
// before a language could have more than one, and the King James Version,
// withdrawn because the reader offers only Catholic translations.
export const FORMER_VERNACULAR_IDS = {
  spanish: "torres-amat",
  english: "douay-rheims",
  kjv: "douay-rheims",
  polski: "wujek",
};

// The addresses of the static pages of each Gospel (seo/pages.js), in each
// language of the interface: /juan/, /en/john/, /fr/jean/ … `prefix` heads
// them, `slugs` name the Gospels in them. Published addresses are for good:
// a slug is never changed.
export const PAGE_ADDRESSES = {
  es: { prefix: "", slugs: { matthew: "mateo", mark: "marcos", luke: "lucas", john: "juan" } },
  en: { prefix: "/en", slugs: { matthew: "matthew", mark: "mark", luke: "luke", john: "john" } },
  fr: { prefix: "/fr", slugs: { matthew: "matthieu", mark: "marc", luke: "luc", john: "jean" } },
  it: { prefix: "/it", slugs: { matthew: "matteo", mark: "marco", luke: "luca", john: "giovanni" } },
  // In ASCII: /pl/lukasz/, not /pl/łukasz/.
  pl: { prefix: "/pl", slugs: { matthew: "mateusz", mark: "marek", luke: "lukasz", john: "jan" } },
  // In ASCII too: /de/matthaeus/, not /de/matthäus/.
  de: { prefix: "/de", slugs: { matthew: "matthaeus", mark: "markus", luke: "lukas", john: "johannes" } },
};

// The static page of a Gospel, with the list of its chapters: "/juan/".
export function gospelPagePath(lang, gospel) {
  const { prefix, slugs } = PAGE_ADDRESSES[lang];
  return `${prefix}/${slugs[gospel]}/`;
}

export const COLUMN_IDS = ["vernacular", "greek", "latin"];

// The languages the Catena Aurea is read in besides the English of Oxford:
// public/data/<gospel>/catena.<lang>.json, read with a translation in that
// language. The others read the English.
export const CATENA_LANGUAGES = ["es"];

export function catenaLanguage(lang) {
  return CATENA_LANGUAGES.includes(lang) ? lang : "en";
}

// The languages of the Greek dictionary, public/data/lexicon/<lang>.json. The
// others read it in English.
export const LEXICON_LANGUAGES = ["en", "es", "fr"];

export function lexiconLanguage(lang) {
  return LEXICON_LANGUAGES.includes(lang) ? lang : "en";
}

// The languages with Catholic notes on some Greek words, beside the
// dictionary: public/data/lexicon/notes.<lang>.json.
export const WORD_NOTE_LANGUAGES = ["es"];

export const CHAPTER_LABELS = {
  greek: "Κεφάλαιον",
  latin: "Caput",
};

// Greek set in capitals uses lang="el": browsers only drop accents and
// breathings when uppercasing for "el" ("Κατὰ" → "ΚΑΤΑ"), not for "grc".
export const LANG = {
  greekCaps: "el",
  greekText: "grc",
  latin: "la",
};

export const FONT_SCALES = [0.85, 0.92, 1, 1.1, 1.2, 1.35, 1.5];

// The maker named at the foot of the page, and the address readers write to.
export const AUTHOR = "Juan Bravo";
export const CONTACT_EMAIL = "contacto@euangelia.org";
