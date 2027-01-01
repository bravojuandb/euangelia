// The pages search engines read. The reader lives at "/" and names its place
// after the "#", which search engines ignore, so on its own the whole site
// is one page whose text arrives by script. At build time, these functions
// write a static page for each Gospel and each of its chapters, in Spanish,
// German, English, French, Italian and Polish, with the three texts already in the
// HTML, and the sitemap
// that lists them. The pages run no script: they link to the reader, open at
// the same chapter. They wear the reader's own stylesheet, so they look like
// it, and public/chapter.css adds what only they have.
//
// Each page also has a Markdown twin, for programs and AI agents: the same
// texts, verse by verse, with a front matter that names each text, its
// source and its license (/juan/3/ → /juan/3.md, /juan/ → /juan.md). The
// file /llms.txt lists them all.

import { GOSPELS, LANG, CHAPTER_LABELS, CONTACT_EMAIL, PAGE_ADDRESSES, VERNACULARS } from "../src/config.js";
import { UI } from "../src/i18n.js";
import { LITURGY } from "../src/liturgyText.js";
import { bindPunctuation, toGreekNumeral, toRomanNumeral } from "../src/text.js";

const SBLGNT = "https://github.com/Faithlife/SBLGNT";
const VULGATE = "https://github.com/BibleGet-I-O/Clementine-Vulgate";
const CC_BY = "https://creativecommons.org/licenses/by/4.0/";

// One entry per language with pages. `prefix` heads its addresses and
// `slugs` name each Gospel in them (from PAGE_ADDRESSES in config.js, which
// the reader also links to), and `vernacular` is the translation in its
// first column (an id from config.js). Spanish, the site's first language,
// keeps the short addresses: /juan/3/; the others go under their code:
// /de/johannes/3/, /en/john/3/, /fr/jean/3/, /it/giovanni/3/, /pl/jan/3/. An address, once
// published, is for good: a slug is never changed. Each language has one
// translation here; if the reader offers a language more than one, the
// others stay in the reader.
export const LOCALES = [
  {
    lang: "es",
    ogLocale: "es_ES",
    ...PAGE_ADDRESSES.es,
    vernacular: "torres-amat",
    source: "https://es.wikisource.org/wiki/La_Sagrada_Biblia_(XIII)",
    words: {
      languageName: "Español",
      gospels: "Evangelios",
      siteIndex: "Los Evangelios en griego, latín y español",
      gospelNames: {
        matthew: "Evangelio de Mateo",
        mark: "Evangelio de Marcos",
        luke: "Evangelio de Lucas",
        john: "Evangelio de Juan",
      },
      gospelTitle: (name) => `${name} en griego, latín y español`,
      indexDescription: (name, count) =>
        `Texto completo del ${name}, ${count} capítulos, versículo a versículo, en griego, latín y español`,
      chapterTitle: (short, chapter) => `${short} ${chapter} en griego, latín y español`,
      // The lead of a Gospel's Markdown twin, and its line in /llms.txt.
      gospelDescription: (full, count) =>
        `Los ${count} capítulos del ${full}, versículo a versículo, en griego, latín y español`,
      chapterDescription: (short, chapter) =>
        `${short} ${chapter}, versículo a versículo, en griego (SBLGNT), latín (Vulgata) y español (Torres Amat)`,
      quote: (text) => `«${text}»`,
      openReader: "Abrir en el lector",
      readerNote: "con el Evangelio del día y la Catena Aurea",
      previous: "Capítulo anterior",
      next: "Capítulo siguiente",
      chapterIndex: "Capítulos",
      imageAlt: "El ichthys: las letras griegas ΙΧΘΥΣ dentro de un pez, en crema sobre rojo.",
    },
  },
  {
    lang: "de",
    ogLocale: "de_DE",
    ...PAGE_ADDRESSES.de,
    vernacular: "arndt",
    source: "https://k-bibel.de/ARN/Matth%C3%A4us1",
    // The text is in the public domain; the FJM digitized it, and K-Bibel.de
    // serves it. `credit` names the words before the link, in UI.de.credits.
    digitalText: {
      name: "K-Bibel.de",
      source: "https://k-bibel.de",
      digitizedBy: "Familie der Heiligen Herzen Jesu und Mariens (FJM)",
      credit: "arndtDigitalText",
    },
    words: {
      languageName: "Deutsch",
      gospels: "Evangelien",
      siteIndex: "Die Evangelien auf Griechisch, Latein und Deutsch",
      // The formal name is also the usual one.
      gospelNames: {
        matthew: "Evangelium nach Matthäus",
        mark: "Evangelium nach Markus",
        luke: "Evangelium nach Lukas",
        john: "Evangelium nach Johannes",
      },
      gospelTitle: (name) => `${name} auf Griechisch, Latein und Deutsch`,
      indexDescription: (name, count) =>
        `Der vollständige Text des ${name.replace(/^Evangelium/, "Evangeliums")}, ${count} Kapitel, Vers für Vers, auf Griechisch, Latein und Deutsch`,
      chapterTitle: (short, chapter) => `${short} ${chapter} auf Griechisch, Latein und Deutsch`,
      gospelDescription: (full, count) =>
        `Alle ${count} Kapitel des ${full.replace(/^Evangelium/, "Evangeliums")}, Vers für Vers, auf Griechisch, Latein und Deutsch`,
      chapterDescription: (short, chapter) =>
        `${short} ${chapter}, Vers für Vers, auf Griechisch (SBLGNT), Latein (Vulgata) und Deutsch (Allioli-Arndt)`,
      quote: (text) => `„${text}“`,
      openReader: "In der Leseansicht öffnen",
      readerNote: "mit dem Tagesevangelium und der Catena Aurea",
      previous: "Vorheriges Kapitel",
      next: "Nächstes Kapitel",
      chapterIndex: "Kapitel",
      imageAlt: "Das Ichthys: die griechischen Buchstaben ΙΧΘΥΣ in einem Fisch, cremefarben auf Rot.",
    },
  },
  {
    lang: "en",
    ogLocale: "en_US",
    ...PAGE_ADDRESSES.en,
    vernacular: "douay-rheims",
    source: "https://ebible.org/find/details.php?id=engDRA",
    words: {
      languageName: "English",
      gospels: "Gospels",
      siteIndex: "The Gospels in Greek, Latin and English",
      gospelNames: {
        matthew: "The Gospel of Matthew",
        mark: "The Gospel of Mark",
        luke: "The Gospel of Luke",
        john: "The Gospel of John",
      },
      gospelTitle: (name) => `${name} in Greek, Latin and English`,
      indexDescription: (name, count) =>
        `The full text of ${name.replace(/^The /, "the ")}, ${count} chapters, verse by verse, in Greek, Latin and English`,
      chapterTitle: (short, chapter) => `${short} ${chapter} in Greek, Latin and English`,
      gospelDescription: (full, count) =>
        `All ${count} chapters of ${full.replace(/^The /, "the ")}, verse by verse, in Greek, Latin and English`,
      chapterDescription: (short, chapter) =>
        `${short} ${chapter}, verse by verse, in Greek (SBLGNT), Latin (Vulgate) and English (Douay-Rheims)`,
      quote: (text) => `“${text}”`,
      openReader: "Open in the reader",
      readerNote: "with the Gospel of the day and the Catena Aurea",
      previous: "Previous chapter",
      next: "Next chapter",
      chapterIndex: "Chapters",
      imageAlt: "The ichthys: the Greek letters ΙΧΘΥΣ inside a fish, in cream on red.",
    },
  },
  {
    lang: "fr",
    ogLocale: "fr_FR",
    ...PAGE_ADDRESSES.fr,
    vernacular: "crampon",
    source: "https://fr.wikisource.org/wiki/Bible_Crampon_1923",
    words: {
      languageName: "Français",
      gospels: "Évangiles",
      siteIndex: "Les Évangiles en grec, latin et français",
      gospelNames: {
        matthew: "Évangile de Matthieu",
        mark: "Évangile de Marc",
        luke: "Évangile de Luc",
        john: "Évangile de Jean",
      },
      gospelTitle: (name) => `${name} en grec, latin et français`,
      indexDescription: (name, count) =>
        `Le texte intégral de l’${name}, ${count} chapitres, verset par verset, en grec, latin et français`,
      chapterTitle: (short, chapter) => `${short} ${chapter} en grec, latin et français`,
      gospelDescription: (full, count) =>
        `Les ${count} chapitres de l’${full}, verset par verset, en grec, latin et français`,
      chapterDescription: (short, chapter) =>
        `${short} ${chapter}, verset par verset, en grec (SBLGNT), latin (Vulgate) et français (Crampon)`,
      // A no-break space before the colon and inside the guillemets.
      quote: (text) => `«\u00a0${text}\u00a0»`,
      colon: "\u00a0: ",
      openReader: "Ouvrir dans le lecteur",
      readerNote: "avec l’Évangile du jour et la Catena Aurea",
      previous: "Chapitre précédent",
      next: "Chapitre suivant",
      chapterIndex: "Chapitres",
      imageAlt: "L’ichthys : les lettres grecques ΙΧΘΥΣ dans un poisson, en crème sur rouge.",
    },
  },
  {
    lang: "it",
    ogLocale: "it_IT",
    ...PAGE_ADDRESSES.it,
    vernacular: "martini",
    source: "https://parolaviva.art/bibbia",
    // The text is in the public domain; its digital edition is not.
    digitalText: {
      name: "Parola Viva (Giovanni Novelli)",
      license: "CC BY 4.0",
      licenseUrl: CC_BY,
      source: "https://parolaviva.art/opendata",
    },
    words: {
      languageName: "Italiano",
      gospels: "Vangeli",
      siteIndex: "I Vangeli in greco, latino e italiano",
      gospelNames: {
        matthew: "Vangelo di Matteo",
        mark: "Vangelo di Marco",
        luke: "Vangelo di Luca",
        john: "Vangelo di Giovanni",
      },
      gospelTitle: (name) => `${name} in greco, latino e italiano`,
      indexDescription: (name, count) =>
        `Il testo completo del ${name}, ${count} capitoli, versetto per versetto, in greco, latino e italiano`,
      chapterTitle: (short, chapter) => `${short} ${chapter} in greco, latino e italiano`,
      gospelDescription: (full, count) =>
        `I ${count} capitoli del ${full}, versetto per versetto, in greco, latino e italiano`,
      chapterDescription: (short, chapter) =>
        `${short} ${chapter}, versetto per versetto, in greco (SBLGNT), latino (Vulgata) e italiano (Martini)`,
      quote: (text) => `«${text}»`,
      openReader: "Apri nel lettore",
      readerNote: "con il Vangelo del giorno e la Catena Aurea",
      previous: "Capitolo precedente",
      next: "Capitolo successivo",
      chapterIndex: "Capitoli",
      imageAlt: "L’ichthys: le lettere greche ΙΧΘΥΣ dentro un pesce, color crema su rosso.",
    },
  },
  {
    lang: "pl",
    ogLocale: "pl_PL",
    ...PAGE_ADDRESSES.pl,
    vernacular: "wujek",
    source: "https://pl.wikisource.org/wiki/Biblia_Wujka_(1923)",
    words: {
      languageName: "Polski",
      gospels: "Ewangelie",
      siteIndex: "Ewangelie po grecku, po łacinie i po polsku",
      gospelNames: {
        matthew: "Ewangelia św. Mateusza",
        mark: "Ewangelia św. Marka",
        luke: "Ewangelia św. Łukasza",
        john: "Ewangelia św. Jana",
      },
      gospelTitle: (name) => `${name} po grecku, po łacinie i po polsku`,
      // In the genitive: "Pełny tekst Ewangelii św. Jana".
      indexDescription: (name, count) =>
        `Pełny tekst ${name.replace(/^Ewangelia/, "Ewangelii")}, ${count} ${polishChapters(count)}, werset po wersecie, po grecku, po łacinie i po polsku`,
      chapterTitle: (short, chapter) => `${short} ${chapter} po grecku, po łacinie i po polsku`,
      gospelDescription: (full, count) =>
        `${full}: ${count} ${polishChapters(count)}, werset po wersecie, po grecku, po łacinie i po polsku`,
      chapterDescription: (short, chapter) =>
        `${short} ${chapter}, werset po wersecie, po grecku (SBLGNT), po łacinie (Wulgata) i po polsku (Biblia Wujka)`,
      quote: (text) => `„${text}”`,
      openReader: "Otwórz w czytniku",
      readerNote: "z Ewangelią dnia i komentarzem Catena Aurea",
      previous: "Poprzedni rozdział",
      next: "Następny rozdział",
      chapterIndex: "Rozdziały",
      imageAlt: "Ichthys: greckie litery ΙΧΘΥΣ wewnątrz ryby, w kolorze kremowym na czerwonym tle.",
    },
  },
];

// "rozdział" after a number: 1 rozdział, 2–4 rozdziały (also 22–24, 32–34…,
// but not 12–14), and rozdziałów otherwise.
export function polishChapters(count) {
  if (count === 1) {
    return "rozdział";
  }
  const units = count % 10;
  const tens = count % 100;
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? "rozdziały" : "rozdziałów";
}

// The language a page without a match in the reader's languages is offered in.
const DEFAULT_LOCALE = "en";

// About the length a search result shows of a description.
const DESCRIPTION_LENGTH = 155;

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function gospelPath(locale, gospel) {
  return `${locale.prefix}/${locale.slugs[gospel]}/`;
}

export function chapterPath(locale, gospel, chapter) {
  return `${gospelPath(locale, gospel)}${chapter}/`;
}

// The Markdown twin of a page sits beside its folder: /juan/ → /juan.md,
// /juan/3/ → /juan/3.md.
export function markdownPath(pagePath) {
  return `${pagePath.replace(/\/$/, "")}.md`;
}

// The opening words of a text, at most `room` characters, cut at a word.
export function opening(text, room) {
  const words = text.trim().replace(/\s+/g, " ");
  if (words.length <= room) {
    // A whole verse whose sentence goes on in the next one ends in "…" too.
    return /[,;:·]$/.test(words) ? `${words.replace(/[\s,;:·]+$/, "")}…` : words;
  }
  const cut = words.slice(0, room + 1);
  const end = cut.lastIndexOf(" ");
  return `${(end > 0 ? cut.slice(0, end) : cut.slice(0, room)).replace(/[\s,;:.·]+$/, "")}…`;
}

// A description that ends with the opening words of the text, so that the
// whole fits in a search result: "Juan 3, …: «Habia un hombre…»". French
// puts a space before the colon: "Jean 3, … : « Or il y avait… »".
export function describe(lead, text, quote, colon = ": ") {
  const room = DESCRIPTION_LENGTH - lead.length - colon.length - quote("").length;
  const words = room < 20 ? "" : opening(text, room);
  return words ? `${lead}${colon}${quote(words)}` : `${lead}.`;
}

// A Gospel's verses grouped by chapter: chapter → [{ verse, index }], where
// `index` is the verse's position in the Gospel's texts.
export function chaptersOf(verses) {
  const chapters = new Map();
  verses.forEach(([chapter, verse], index) => {
    if (!chapters.has(chapter)) {
      chapters.set(chapter, []);
    }
    chapters.get(chapter).push({ verse, index });
  });
  return chapters;
}

function firstText(rows, texts) {
  return rows.map((row) => texts[row.index]).find((text) => text?.trim()) ?? "";
}

// A JSON-LD block. "<" is escaped so the text cannot close the <script>.
function jsonLd(data) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

function breadcrumbs(siteUrl, items) {
  return jsonLd({
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: `${siteUrl}${path}`,
    })),
  });
}

// `path` is the page's own address; `alternates`, { lang: path } for every
// language the page exists in, itself included.
function head({ locale, site, title, description, path, alternates, structuredData }) {
  const url = `${site.url}${path}`;
  const links = [
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries(alternates).map(
      ([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${site.url}${href}" />`,
    ),
    `<link rel="alternate" hreflang="x-default" href="${site.url}${alternates[DEFAULT_LOCALE]}" />`,
    `<link rel="alternate" type="text/markdown" href="${site.url}${markdownPath(path)}" />`,
  ];
  return `<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="theme-color" content="#f4ead0" />
    ${links.join("\n    ")}
    <link rel="icon" type="image/svg+xml" href="/euangelia-ichthys.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    ${site.fonts.map((href) => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`).join("\n    ")}
    ${site.stylesheets.map((href) => `<link rel="stylesheet" href="${href}" />`).join("\n    ")}
    <link rel="stylesheet" href="/chapter.css" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="${locale.ogLocale}" />
    <meta property="og:site_name" content="Euangelia" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${site.url}/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(locale.words.imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${structuredData}
  </head>`;
}

// The masthead, as the reader's: the site's name over the row of the text,
// with today's Gospel (in the reader), the four Gospels and the same page in
// every language, each named in its own, always in the same order. Links
// where the reader has buttons, with the same look: the page's own Gospel
// and language marked as the reader marks its choices.
function masthead(locale, gospel, chapter, languages) {
  const ui = UI[locale.lang];
  const today = LITURGY[locale.lang];
  const gospelLinks = GOSPELS.map(({ id }) => {
    const here = id === gospel && chapter === null ? ' aria-current="page"' : "";
    const mark = id === gospel ? " is-current" : "";
    return `<a class="segment${mark}" href="${gospelPath(locale, id)}"${here}>${ui.gospels[id].short}</a>`;
  });
  const languageLinks = languages.map(
    ({ lang, name, path, current }) =>
      `<a class="segment" href="${path}" hreflang="${lang}" lang="${lang}"${current ? ' aria-current="page"' : ""}>${name}</a>`,
  );
  return `<header class="masthead">
        <p class="site-title"><a href="/">Euangelia</a></p>
        <div class="settings">
          <span class="nav-label settings-label" aria-hidden="true">${ui.textRow}</span>
          <div class="setting setting-daily">
            <div class="segmented"><a class="segment" href="/#${locale.lang}/today" title="${escapeHtml(today.title)}">${escapeHtml(today.today)}</a></div>
          </div>
          <div class="setting setting-gospels">
            <div class="segmented" role="group" aria-label="${locale.words.gospels}">${gospelLinks.join("")}</div>
          </div>
          <div class="setting setting-vernacular">
            <div class="segmented page-language" role="group" aria-label="${ui.languageGroup}">${languageLinks.join("")}</div>
          </div>
        </div>
      </header>`;
}

// Under the masthead, as in the reader, the chapters of the Gospel, the
// one being read marked.
function nav(locale, gospel, chapters, current) {
  const ui = UI[locale.lang];
  const chapterLinks = [...chapters.keys()].map((chapter) => {
    const here = chapter === current ? ' aria-current="page"' : "";
    return `<a class="chapter-chip" href="${chapterPath(locale, gospel, chapter)}"${here}>${chapter}</a>`;
  });
  return `<nav class="reader-nav" aria-label="${locale.words.chapterIndex}">
        <div class="reader-nav-row">
          <span class="nav-label">${ui.chapter}</span>
          <div class="chapter-chips">${chapterLinks.join("")}</div>
        </div>
      </nav>`;
}

function gospelHeading(locale, gospel, chapter) {
  const { heading, subheading } = GOSPELS.find(({ id }) => id === gospel);
  const full = UI[locale.lang].gospels[gospel].full;
  const title = chapter ? `${full} · ${UI[locale.lang].chapter} ${chapter}` : full;
  return `<header class="gospel-heading">
          <h1 class="gospel-title">${escapeHtml(title)}</h1>
          <p class="gospel-subtitle"><span lang="${LANG.greekCaps}">${heading}</span> · <span lang="${LANG.latin}">${subheading}</span></p>
        </header>`;
}

// The link that opens the reader at the page's place, in the look of the
// reader's buttons: what it does, and under it what the reader adds. The
// pages hold the text alone; the reader is the site.
function readerButton(locale, gospel, chapter) {
  const place = chapter ? `${gospel}/${chapter}` : gospel;
  return `<a class="reader-button" href="/#${locale.lang}/${place}"><span class="reader-button-label">${locale.words.openReader}</span> <span class="reader-button-note">${locale.words.readerNote}</span></a>`;
}

function readerLink(locale, gospel, chapter) {
  return `<p class="open-reader">${readerButton(locale, gospel, chapter)}</p>`;
}

// "; texto digital Parola Viva (Giovanni Novelli), CC BY 4.0", where a
// translation in the public domain is quoted from a digital edition, with
// that edition's license if it states one, and its own words before the
// link if it names who digitized the text.
function digitalTextCredit(locale) {
  const digital = locale.digitalText;
  if (!digital) {
    return "";
  }
  const license = digital.license ? `, <a href="${digital.licenseUrl}">${digital.license}</a>` : "";
  const { credits } = UI[locale.lang];
  return `${credits.semicolon}${credits[digital.credit ?? "digitalText"]} <a href="${digital.source}">${escapeHtml(digital.name)}</a>${license}`;
}

function footer(locale, vernacular) {
  const credits = UI[locale.lang].credits;
  return `<footer class="credits">
        <dl class="sources">
          <div>
            <dt>${credits.greek}</dt>
            <dd><a href="${SBLGNT}">SBL Greek New Testament</a>, © 2010 Society of Biblical Literature ${credits.and} Logos Bible Software, <a href="${CC_BY}">CC BY 4.0</a>${credits.semicolon}${credits.greekNote}</dd>
          </div>
          <div>
            <dt>${credits.latin}</dt>
            <dd><a href="${VULGATE}">Clementine Vulgate Project</a>, ${credits.publicDomain}${credits.semicolon}${credits.latinNote}</dd>
          </div>
          <div>
            <dt>${UI[locale.lang].columns.vernacular.label}</dt>
            <dd><a href="${locale.source}">${vernacular.note}</a>, ${credits.publicDomain}${digitalTextCredit(locale)}</dd>
          </div>
        </dl>
        <p class="notices"><a href="/THIRD-PARTY-NOTICES.txt">${credits.notices}</a></p>
        <p class="contact"><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
      </footer>`;
}

function page(locale, headHtml, body) {
  return `<!doctype html>
<html lang="${locale.lang}">
  ${headHtml}
  <body>
    <div id="root" class="app-shell chapter-page">
      ${body}
    </div>
  </body>
</html>
`;
}

// The three texts of a chapter side by side, as the reader sets them.
function chapterText(locale, rows, chapter, texts) {
  const ui = UI[locale.lang];
  const vernacular = VERNACULARS.find(({ id }) => id === locale.vernacular);
  const columns = [
    {
      ...ui.columns.vernacular,
      note: vernacular.note,
      lang: locale.lang,
      textClass: "vernacular-text",
      texts: texts.vernacular,
      missing: ui.missing,
      dividerLang: locale.lang,
      divider: `${ui.chapter} ${chapter}`,
    },
    {
      ...ui.columns.greek,
      lang: LANG.greekText,
      textClass: "greek-text",
      texts: texts.greek,
      missing: ui.missingGreek,
      dividerLang: LANG.greekCaps,
      divider: `${CHAPTER_LABELS.greek} ${toGreekNumeral(chapter)}`,
    },
    {
      ...ui.columns.latin,
      lang: LANG.latin,
      textClass: "latin-text",
      texts: texts.latin,
      missing: ui.missing,
      dividerLang: LANG.latin,
      divider: `${CHAPTER_LABELS.latin} ${toRomanNumeral(chapter)}`,
    },
  ];

  const headers = columns.map(
    (column) =>
      `<div class="parallel-header"><span class="parallel-header-label">${column.label}</span><span class="parallel-header-note">${escapeHtml(column.note)}</span></div>`,
  );
  const divider = columns
    .map((column) => `<span lang="${column.dividerLang}">${column.divider}</span>`)
    .join("");
  const verseRows = rows.map(({ verse, index }) => {
    const cells = columns.map((column) => {
      const text = column.texts[index];
      const body = text
        ? `<p class="verse ${column.textClass}" lang="${column.lang}">${escapeHtml(bindPunctuation(text))}</p>`
        : `<p class="verse verse-missing">${escapeHtml(column.missing)}</p>`;
      return `<article class="parallel-cell"><span class="verse-number">${verse}</span><span class="cell-lang" aria-hidden="true">${column.code}</span>${body}</article>`;
    });
    return `<div id="v${verse}" class="parallel-verse-row" data-verse="${verse}">${cells.join("")}</div>`;
  });

  return `<div class="parallel-reader">
          <div class="folio-rule" aria-hidden="true"></div>
          ${headers.join("\n          ")}
          <section class="chapter-section" aria-labelledby="chapter-${chapter}">
            <h2 id="chapter-${chapter}" class="chapter-divider">${divider}</h2>
            ${verseRows.join("\n            ")}
          </section>
        </div>`;
}

function pager(locale, gospel, chapters, chapter) {
  const short = UI[locale.lang].gospels[gospel].short;
  const link = (number, rel, label, arrow) =>
    chapters.has(number)
      ? `<a class="segment" href="${chapterPath(locale, gospel, number)}" rel="${rel}" aria-label="${label}: ${short} ${number}">${arrow}</a>`
      : "<span></span>";
  // At the end of the chapter, between the one before and the one after, the
  // reader again: where whoever has read to the end decides what is next.
  return `<nav class="chapter-pager" aria-label="${UI[locale.lang].chapter}">
          ${link(chapter - 1, "prev", locale.words.previous, `← ${short} ${chapter - 1}`)}
          ${readerButton(locale, gospel, chapter)}
          ${link(chapter + 1, "next", locale.words.next, `${short} ${chapter + 1} →`)}
        </nav>`;
}

function languages(locale, pathOf) {
  return LOCALES.map((entry) => ({
    lang: entry.lang,
    name: entry.words.languageName,
    path: pathOf(entry),
    current: entry === locale,
  }));
}

function alternatesOf(pathOf) {
  return Object.fromEntries(LOCALES.map((locale) => [locale.lang, pathOf(locale)]));
}

// A Gospel's page: its chapters, each with the opening of its first verse.
export function gospelPage(locale, site, gospel, chapters, texts) {
  const ui = UI[locale.lang];
  const { full } = ui.gospels[gospel];
  // Its title and description name the Gospel as it is searched for, "Vangelo
  // di Giovanni"; its heading keeps the formal name, "Vangelo secondo Giovanni".
  const name = locale.words.gospelNames[gospel];
  const pathOf = (entry) => gospelPath(entry, gospel);
  const path = pathOf(locale);
  const description = describe(
    locale.words.indexDescription(name, chapters.size),
    firstText(chapters.get(1) ?? [], texts.vernacular),
    locale.words.quote,
    locale.words.colon,
  );
  const items = [...chapters].map(([chapter, rows]) => {
    const incipit = opening(firstText(rows, texts.vernacular), 90);
    return `<li><a href="${chapterPath(locale, gospel, chapter)}"><span class="chapter-index-number">${ui.chapter} ${chapter}</span> <span class="chapter-index-incipit">${escapeHtml(incipit)}</span></a></li>`;
  });
  const headHtml = head({
    locale,
    site,
    title: `${locale.words.gospelTitle(name)} · Euangelia`,
    description,
    path,
    alternates: alternatesOf(pathOf),
    structuredData: breadcrumbs(site.url, [
      ["Euangelia", "/"],
      [full, path],
    ]),
  });
  const body = `${masthead(locale, gospel, null, languages(locale, pathOf))}
      ${nav(locale, gospel, chapters, null)}
      <main>
        ${gospelHeading(locale, gospel, null)}
        ${readerLink(locale, gospel, null)}
        <h2 class="visually-hidden">${locale.words.chapterIndex}</h2>
        <ol class="chapter-index">
          ${items.join("\n          ")}
        </ol>
      </main>
      ${footer(locale, VERNACULARS.find(({ id }) => id === locale.vernacular))}`;
  return page(locale, headHtml, body);
}

export function chapterPage(locale, site, gospel, chapters, chapter, texts) {
  const ui = UI[locale.lang];
  const { short, full } = ui.gospels[gospel];
  const rows = chapters.get(chapter);
  const pathOf = (entry) => chapterPath(entry, gospel, chapter);
  const path = pathOf(locale);
  const description = describe(
    locale.words.chapterDescription(short, chapter),
    firstText(rows, texts.vernacular),
    locale.words.quote,
    locale.words.colon,
  );
  const headHtml = head({
    locale,
    site,
    title: `${locale.words.chapterTitle(short, chapter)} · Euangelia`,
    description,
    path,
    alternates: alternatesOf(pathOf),
    structuredData: breadcrumbs(site.url, [
      ["Euangelia", "/"],
      [full, gospelPath(locale, gospel)],
      [`${short} ${chapter}`, path],
    ]),
  });
  const body = `${masthead(locale, gospel, chapter, languages(locale, pathOf))}
      ${nav(locale, gospel, chapters, chapter)}
      <main>
        ${gospelHeading(locale, gospel, chapter)}
        ${readerLink(locale, gospel, chapter)}
        ${chapterText(locale, rows, chapter, texts)}
        ${pager(locale, gospel, chapters, chapter)}
      </main>
      ${footer(locale, VERNACULARS.find(({ id }) => id === locale.vernacular))}`;
  return page(locale, headHtml, body);
}

// The links to the page of each Gospel, in every language, that index.html
// carries under the reader (vite.config.js puts them there). React fills
// #root and leaves them be, so search engines and readers without script
// find the pages from the home page. They are folded under the names of the
// languages, which every reader understands, and which need no script to
// open; one row per language, in the order of LOCALES:
// "Los Evangelios en griego, latín y español: Mateo · Marcos · Lucas · Juan".
export function siteIndex() {
  const rows = LOCALES.map((locale) => {
    const links = GOSPELS.map(
      ({ id }) => `<a href="${gospelPath(locale, id)}">${escapeHtml(UI[locale.lang].gospels[id].short)}</a>`,
    );
    const colon = locale.words.colon ?? ": ";
    // A no-break space binds each "·" to the name before it.
    return `<p lang="${locale.lang}">${escapeHtml(locale.words.siteIndex)}${colon}${links.join("\u00a0· ")}</p>`;
  });
  const languages = LOCALES.map(({ lang, words }) => `<span lang="${lang}">${words.languageName}</span>`);
  // The names in one span: the summary sets them apart from its arrow.
  return `<nav class="site-index" aria-label="The Gospels in each language">
      <details>
        <summary><span>${languages.join("\u00a0· ")}</span></summary>
        ${rows.join("\n        ")}
      </details>
    </nav>`;
}

// Markdown

// A text as one line of Markdown: the characters Markdown reads as marks
// are escaped, and line breaks become spaces.
export function escapeMarkdown(text) {
  return String(text)
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[\\`*_[\]<>]/g, "\\$&");
}

// A front matter value. A JSON string is also a YAML string, quotes and all.
function yamlValue(value) {
  return typeof value === "number" ? String(value) : JSON.stringify(value);
}

function frontMatter(fields, texts) {
  const lines = Object.entries(fields).map(([key, value]) => `${key}: ${yamlValue(value)}`);
  lines.push("texts:");
  for (const text of texts) {
    Object.entries(text).forEach(([key, value], i) => {
      lines.push(`${i === 0 ? "  - " : "    "}${key}: ${yamlValue(value)}`);
    });
  }
  return `---\n${lines.join("\n")}\n---`;
}

// The three texts of a page, in the order of its columns, with what the
// front matter says of each: the same credits as the foot of the page.
function markdownTexts(locale, texts) {
  const credits = UI[locale.lang].credits;
  const vernacular = VERNACULARS.find(({ id }) => id === locale.vernacular);
  return [
    {
      lang: locale.lang,
      verses: texts.vernacular,
      missing: UI[locale.lang].missing,
      credit: {
        lang: locale.lang,
        name: vernacular.note,
        license: credits.publicDomain,
        source: locale.source,
        ...(locale.digitalText && {
          digitalText: locale.digitalText.name,
          ...(locale.digitalText.digitizedBy && { digitizedBy: locale.digitalText.digitizedBy }),
          ...(locale.digitalText.license && {
            digitalTextLicense: locale.digitalText.license,
            digitalTextLicenseUrl: locale.digitalText.licenseUrl,
          }),
          digitalTextSource: locale.digitalText.source,
        }),
      },
    },
    {
      lang: LANG.greekText,
      verses: texts.greek,
      missing: UI[locale.lang].missingGreek,
      credit: {
        lang: LANG.greekText,
        name: "SBL Greek New Testament",
        copyright: `© 2010 Society of Biblical Literature ${credits.and} Logos Bible Software`,
        license: "CC BY 4.0",
        licenseUrl: CC_BY,
        changes: credits.greekNote,
        source: SBLGNT,
      },
    },
    {
      lang: LANG.latin,
      verses: texts.latin,
      missing: UI[locale.lang].missing,
      credit: {
        lang: LANG.latin,
        name: "Clementine Vulgate",
        license: credits.publicDomain,
        changes: credits.latinNote,
        source: VULGATE,
      },
    },
  ];
}

// A chapter's verses: a heading for each ("## 3:16"), then one line per
// text, headed by its language code. A verse a text lacks says so in italics.
function markdownVerses(rows, chapter, columns, level) {
  const marks = "#".repeat(level);
  return rows
    .map(({ verse, index }) => {
      const lines = columns.map(({ lang, verses, missing }) => {
        const text = verses[index]?.trim();
        return `- ${lang}: ${text ? escapeMarkdown(text) : `*${escapeMarkdown(missing)}*`}`;
      });
      return `${marks} ${chapter}:${verse}\n\n${lines.join("\n")}`;
    })
    .join("\n\n");
}

function markdownFile(fields, columns, title, lead, body) {
  return `${frontMatter(
    fields,
    columns.map(({ credit }) => credit),
  )}\n\n# ${escapeMarkdown(title)}\n\n${escapeMarkdown(lead)}.\n\n${body}\n`;
}

// A whole Gospel in one file: a heading for each chapter, then its verses.
export function gospelMarkdown(locale, site, gospel, chapters, texts) {
  const { full } = UI[locale.lang].gospels[gospel];
  const columns = markdownTexts(locale, texts);
  const body = [...chapters]
    .map(
      ([chapter, rows]) =>
        `## ${UI[locale.lang].chapter} ${chapter}\n\n${markdownVerses(rows, chapter, columns, 3)}`,
    )
    .join("\n\n");
  return markdownFile(
    {
      title: full,
      lang: locale.lang,
      chapters: chapters.size,
      url: `${site.url}${gospelPath(locale, gospel)}`,
      reader: `${site.url}/#${locale.lang}/${gospel}`,
    },
    columns,
    full,
    locale.words.gospelDescription(full, chapters.size),
    body,
  );
}

export function chapterMarkdown(locale, site, gospel, chapters, chapter, texts) {
  const { short, full } = UI[locale.lang].gospels[gospel];
  const columns = markdownTexts(locale, texts);
  return markdownFile(
    {
      title: `${short} ${chapter}`,
      gospel: full,
      chapter,
      lang: locale.lang,
      url: `${site.url}${chapterPath(locale, gospel, chapter)}`,
      reader: `${site.url}/#${locale.lang}/${gospel}/${chapter}`,
    },
    columns,
    `${short} ${chapter}`,
    locale.words.chapterDescription(short, chapter),
    markdownVerses(chapters.get(chapter), chapter, columns, 2),
  );
}

// Every page, as { path, html, markdownPath, markdown, sources, lang, name,
// note }: `path` is its address, which ends in "/" and is written as
// <path>index.html; `markdownPath` its Markdown twin. `sources` are the files
// of public/data/ it is made from, for its date in the sitemap. `lang`,
// `name` and `note` are for /llms.txt. `readText(gospel, name)` returns a
// file of public/data/<gospel>/ ("verses", "greek", "latin" or a
// translation's id).
// `site`: { url, stylesheets, fonts }.
export function sitePages(site, readText) {
  const pages = [];
  for (const { id: gospel } of GOSPELS) {
    const verses = readText(gospel, "verses");
    const chapters = chaptersOf(verses);
    const greek = readText(gospel, "greek");
    const latin = readText(gospel, "latin");
    for (const locale of LOCALES) {
      const vernacular = readText(gospel, locale.vernacular);
      for (const [name, text] of Object.entries({ greek, latin, [locale.vernacular]: vernacular })) {
        if (text.length !== verses.length) {
          throw new Error(`${gospel}/${name}: ${text.length} verses, but the verse list has ${verses.length}`);
        }
      }
      const texts = { greek, latin, vernacular };
      const sources = ["verses", "greek", "latin", locale.vernacular].map((name) => `${gospel}/${name}.json`);
      const { short, full } = UI[locale.lang].gospels[gospel];
      const path = gospelPath(locale, gospel);
      pages.push({
        path,
        html: gospelPage(locale, site, gospel, chapters, texts),
        markdownPath: markdownPath(path),
        markdown: gospelMarkdown(locale, site, gospel, chapters, texts),
        sources,
        lang: locale.lang,
        name: full,
        note: locale.words.gospelDescription(full, chapters.size),
      });
      for (const chapter of chapters.keys()) {
        const chapterAddress = chapterPath(locale, gospel, chapter);
        pages.push({
          path: chapterAddress,
          html: chapterPage(locale, site, gospel, chapters, chapter, texts),
          markdownPath: markdownPath(chapterAddress),
          markdown: chapterMarkdown(locale, site, gospel, chapters, chapter, texts),
          sources,
          lang: locale.lang,
          name: `${short} ${chapter}`,
          note: null,
        });
      }
    }
  }
  return pages;
}

// /llms.txt (https://llmstxt.org): what the site is, and a link to the
// Markdown of every Gospel and chapter, grouped by language.
export function llmsTxt(siteUrl, pages) {
  const sections = LOCALES.map((locale) => {
    const links = pages
      .filter((page) => page.lang === locale.lang)
      .map((page) => {
        const link = `- [${escapeMarkdown(page.name)}](${siteUrl}${page.markdownPath})`;
        return page.note ? `${link}: ${escapeMarkdown(page.note)}` : link;
      });
    return `## ${locale.words.languageName}\n\n${links.join("\n")}`;
  });
  return `# Euangelia

> The four Gospels, verse by verse, in the Greek of the SBL Greek New Testament, the Latin of the Clementine Vulgate and a historical translation in a modern language, with the Gospel of the day and the Catena Aurea.

Each link below is a Markdown file with the texts of a Gospel or of one of its chapters side by side: a heading for each verse ("3:16"), under a heading for each chapter in a whole Gospel, then one line per text, headed by its language code (${[...LOCALES.map(({ lang }) => lang), LANG.greekText, LANG.latin].join(", ")}). Its front matter gives the address of its web page (\`url\`) and names each text with its source and license. The Greek is © 2010 Society of Biblical Literature and Logos Bible Software, under CC BY 4.0 (${CC_BY}): credit it where you quote it. The other texts are in the public domain; the Italian is quoted from the digital edition of Parola Viva (Giovanni Novelli), also under CC BY 4.0, and the German from the digital text of the Familie der Heiligen Herzen Jesu und Mariens (FJM), served by K-Bibel.de. The interactive reader, with more translations, is at ${siteUrl}/.

${sections.join("\n\n")}
`;
}

// The sitemap: the reader at "/", then every page. `entries`: { path, lastmod }.
export function sitemap(siteUrl, entries) {
  const urls = entries.map(
    ({ path, lastmod }) => `  <url>
    <loc>${escapeHtml(`${siteUrl}${path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}
