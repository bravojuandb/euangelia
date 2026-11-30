// The pages search engines read. The reader lives at "/" and names its place
// after the "#", which search engines ignore, so on its own the whole site
// is one page whose text arrives by script. At build time, these functions
// write a static page for each Gospel and each of its chapters, in Spanish
// and in English, with the three texts already in the HTML, and the sitemap
// that lists them. The pages run no script: they link to the reader, open at
// the same chapter. They wear the reader's own stylesheet, so they look like
// it, and public/chapter.css adds what only they have.

import { GOSPELS, LANG, CHAPTER_LABELS, CONTACT_EMAIL, VERNACULARS } from "../src/config.js";
import { UI } from "../src/i18n.js";
import { bindPunctuation, toGreekNumeral, toRomanNumeral } from "../src/text.js";

const SBLGNT = "https://github.com/Faithlife/SBLGNT";
const VULGATE = "https://github.com/BibleGet-I-O/Clementine-Vulgate";
const CC_BY = "https://creativecommons.org/licenses/by/4.0/";

// One entry per language with pages. `prefix` heads its addresses, `slugs`
// name each Gospel in them, and `vernacular` is the translation in its
// first column (an id from config.js). Spanish, the site's first language,
// keeps the short addresses: /juan/3/; English goes under /en/: /en/john/3/.
export const LOCALES = [
  {
    lang: "es",
    ogLocale: "es_ES",
    prefix: "",
    slugs: { matthew: "mateo", mark: "marcos", luke: "lucas", john: "juan" },
    vernacular: "torres-amat",
    source: "https://es.wikisource.org/wiki/La_Sagrada_Biblia_(XIII)",
    words: {
      languageName: "Español",
      gospels: "Evangelios",
      gospelTitle: (full) => `${full} en griego, latín y español`,
      chapterTitle: (short, chapter) => `${short} ${chapter} en griego, latín y español`,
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
    lang: "en",
    ogLocale: "en_US",
    prefix: "/en",
    slugs: { matthew: "matthew", mark: "mark", luke: "luke", john: "john" },
    vernacular: "douay-rheims",
    source: "https://ebible.org/find/details.php?id=engDRA",
    words: {
      languageName: "English",
      gospels: "Gospels",
      gospelTitle: (full) => `${full} in Greek, Latin and English`,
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
];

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

// The opening words of a text, at most `room` characters, cut at a word.
export function opening(text, room) {
  const words = text.trim().replace(/\s+/g, " ");
  if (words.length <= room) {
    return words;
  }
  const cut = words.slice(0, room + 1);
  const end = cut.lastIndexOf(" ");
  return `${(end > 0 ? cut.slice(0, end) : cut.slice(0, room)).replace(/[\s,;:.·]+$/, "")}…`;
}

// A description that ends with the opening words of the text, so that the
// whole fits in a search result: "Juan 3, …: «Habia un hombre…»".
export function describe(lead, text, quote) {
  const room = DESCRIPTION_LENGTH - lead.length - 4;
  const words = room < 20 ? "" : opening(text, room);
  return words ? `${lead}: ${quote(words)}` : `${lead}.`;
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
  ];
  return `<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="theme-color" content="#f4ead0" />
    ${links.join("\n    ")}
    <link rel="icon" type="image/svg+xml" href="/euangelia-ichtys-2.svg" />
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

// The masthead and the nav shared by every page: the four Gospels, then,
// on a Gospel's pages, its chapters.
function masthead(locale, otherLanguage) {
  return `<header class="masthead">
        <p class="site-title"><a href="/">Euangelia</a></p>
        <p class="page-language"><a href="${otherLanguage.path}" hreflang="${otherLanguage.lang}" lang="${otherLanguage.lang}">${otherLanguage.name}</a></p>
      </header>`;
}

function nav(locale, gospel, chapters, current) {
  const ui = UI[locale.lang];
  const gospelLinks = GOSPELS.map(({ id }) => {
    const here = id === gospel && current === null ? ' aria-current="page"' : "";
    const mark = id === gospel ? " is-current" : "";
    return `<a class="chapter-chip${mark}" href="${gospelPath(locale, id)}"${here}>${ui.gospels[id].short}</a>`;
  });
  const chapterLinks = [...chapters.keys()].map((chapter) => {
    const here = chapter === current ? ' aria-current="page"' : "";
    return `<a class="chapter-chip" href="${chapterPath(locale, gospel, chapter)}"${here}>${chapter}</a>`;
  });
  return `<nav class="reader-nav" aria-label="${locale.words.gospels}">
        <div class="reader-nav-row gospel-links">${gospelLinks.join("")}</div>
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

function readerLink(locale, gospel, chapter) {
  const place = chapter ? `${gospel}/${chapter}` : gospel;
  return `<p class="open-reader"><a href="/#${place}">${locale.words.openReader}</a>, ${locale.words.readerNote}.</p>`;
}

function footer(locale, vernacular) {
  const credits = UI[locale.lang].credits;
  return `<footer class="credits">
        <dl class="sources">
          <div>
            <dt>${credits.greek}</dt>
            <dd><a href="${SBLGNT}">SBL Greek New Testament</a>, © 2010 Society of Biblical Literature ${credits.and} Logos Bible Software, <a href="${CC_BY}">CC BY 4.0</a>; ${credits.greekNote}</dd>
          </div>
          <div>
            <dt>${credits.latin}</dt>
            <dd><a href="${VULGATE}">Clementine Vulgate Project</a>, ${credits.publicDomain}; ${credits.latinNote}</dd>
          </div>
          <div>
            <dt>${UI[locale.lang].columns.vernacular.label}</dt>
            <dd><a href="${locale.source}">${vernacular.note}</a>, ${credits.publicDomain}</dd>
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
      ? `<a href="${chapterPath(locale, gospel, number)}" rel="${rel}" aria-label="${label}: ${short} ${number}">${arrow}</a>`
      : "<span></span>";
  return `<nav class="chapter-pager" aria-label="${UI[locale.lang].chapter}">
          ${link(chapter - 1, "prev", locale.words.previous, `← ${short} ${chapter - 1}`)}
          ${link(chapter + 1, "next", locale.words.next, `${short} ${chapter + 1} →`)}
        </nav>`;
}

function otherLanguage(locale, pathOf) {
  const other = LOCALES.find((entry) => entry !== locale);
  return { lang: other.lang, name: other.words.languageName, path: pathOf(other) };
}

function alternatesOf(pathOf) {
  return Object.fromEntries(LOCALES.map((locale) => [locale.lang, pathOf(locale)]));
}

// A Gospel's page: its chapters, each with the opening of its first verse.
export function gospelPage(locale, site, gospel, chapters, texts) {
  const ui = UI[locale.lang];
  const { full } = ui.gospels[gospel];
  const pathOf = (entry) => gospelPath(entry, gospel);
  const path = pathOf(locale);
  const description = describe(
    locale.words.gospelDescription(full, chapters.size),
    firstText(chapters.get(1) ?? [], texts.vernacular),
    locale.words.quote,
  );
  const items = [...chapters].map(([chapter, rows]) => {
    const incipit = opening(firstText(rows, texts.vernacular), 90);
    return `<li><a href="${chapterPath(locale, gospel, chapter)}"><span class="chapter-index-number">${ui.chapter} ${chapter}</span> <span class="chapter-index-incipit">${escapeHtml(incipit)}</span></a></li>`;
  });
  const headHtml = head({
    locale,
    site,
    title: `${locale.words.gospelTitle(full)} · Euangelia`,
    description,
    path,
    alternates: alternatesOf(pathOf),
    structuredData: breadcrumbs(site.url, [
      ["Euangelia", "/"],
      [full, path],
    ]),
  });
  const body = `${masthead(locale, otherLanguage(locale, pathOf))}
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
  const body = `${masthead(locale, otherLanguage(locale, pathOf))}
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

// Every page, as { path, html }: `path` is its address, which ends in "/"
// and is written as <path>index.html. `readText(gospel, name)` returns a
// file of public/data/<gospel>/ ("verses", "greek", "latin" or a
// translation's id). `site`: { url, stylesheets, fonts }.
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
      pages.push({ path: gospelPath(locale, gospel), html: gospelPage(locale, site, gospel, chapters, texts) });
      for (const chapter of chapters.keys()) {
        pages.push({
          path: chapterPath(locale, gospel, chapter),
          html: chapterPage(locale, site, gospel, chapters, chapter, texts),
        });
      }
    }
  }
  return pages;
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
