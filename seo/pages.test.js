import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { GOSPEL_IDS, gospelPagePath, VERNACULARS } from "../src/config.js";
import {
  describe,
  escapeHtml,
  escapeMarkdown,
  llmsTxt,
  markdownPath,
  opening,
  LOCALES,
  polishChapters,
  siteIndex,
  sitePages,
  sitemap,
} from "./pages.js";

const readText = (gospel, name) =>
  JSON.parse(readFileSync(new URL(`../public/data/${gospel}/${name}.json`, import.meta.url), "utf8"));
const site = { url: "https://euangelia.org", stylesheets: ["/assets/index.css"], fonts: [] };
const pages = sitePages(site, readText);
const byPath = new Map(pages.map((page) => [page.path, page.html]));

test("a page for each Gospel and each of its 89 chapters, in each of six languages", () => {
  assert.equal(pages.length, 6 * (4 + 28 + 16 + 24 + 21));
  assert.equal(new Set(byPath.keys()).size, pages.length);
  for (const path of [
    "/juan/",
    "/juan/3/",
    "/mateo/28/",
    "/de/johannes/3/",
    "/de/matthaeus/28/",
    "/en/john/3/",
    "/en/luke/24/",
    "/fr/jean/3/",
    "/fr/matthieu/28/",
    "/it/giovanni/3/",
    "/it/marco/16/",
    "/pl/jan/3/",
    "/pl/lukasz/24/",
  ]) {
    assert.ok(byPath.has(path), path);
  }
});

test("each page names itself in every language, and links to the others", () => {
  const alternates = {
    es: "/juan/3/",
    de: "/de/johannes/3/",
    en: "/en/john/3/",
    fr: "/fr/jean/3/",
    it: "/it/giovanni/3/",
    pl: "/pl/jan/3/",
  };
  const listed = (html) =>
    [...html.match(/<div class="segmented page-language"[^>]*>(.*?)<\/div>/)[1].matchAll(/hreflang="(\w+)"/g)].map((m) => m[1]);
  const order = listed(byPath.get(alternates.es));
  assert.deepEqual([...order].sort(), Object.keys(alternates).sort());
  for (const [lang, path] of Object.entries(alternates)) {
    const html = byPath.get(path);
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    // In the masthead, every language, always in the same order: the
    // page's own in its place, marked.
    assert.deepEqual(listed(html), order, path);
    for (const [other, otherPath] of Object.entries(alternates)) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="${other}" href="https://euangelia.org${otherPath}" />`));
      const current = other === lang ? ' aria-current="page"' : "";
      assert.ok(
        html.includes(`<a class="segment" href="${otherPath}" hreflang="${other}" lang="${other}"${current}>`),
        `${path} → ${otherPath}`,
      );
    }
    assert.ok(html.includes('hreflang="x-default" href="https://euangelia.org/en/john/3/"'));
  }
});

test("the reader's link to a Gospel's page leads to a page, in every language of the interface", () => {
  for (const lang of new Set(VERNACULARS.map((vernacular) => vernacular.lang))) {
    for (const gospel of GOSPEL_IDS) {
      const path = gospelPagePath(lang, gospel);
      assert.match(byPath.get(path) ?? "", new RegExp(`<html lang="${lang}">`), path);
    }
  }
  assert.equal(gospelPagePath("es", "john"), "/juan/");
  assert.equal(gospelPagePath("pl", "luke"), "/pl/lukasz/");
  assert.equal(gospelPagePath("de", "matthew"), "/de/matthaeus/");
});

test("the home page links to the page of each Gospel, in every language", () => {
  const html = siteIndex();
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(links.length, 24);
  assert.equal(new Set(links).size, 24);
  for (const link of links) {
    assert.match(byPath.get(link) ?? "", /<ol class="chapter-index">/, link);
  }
  // One row per language, in its own language, in the order of LOCALES.
  const rows = [...html.matchAll(/<p lang="(\w+)">/g)].map((match) => match[1]);
  assert.deepEqual(
    rows,
    LOCALES.map(({ lang }) => lang),
  );
  assert.match(
    html,
    /<p lang="es">Los Evangelios en griego, latín y español: <a href="\/mateo\/">Mateo<\/a>\u00a0· <a href="\/marcos\/">Marcos<\/a>\u00a0· <a href="\/lucas\/">Lucas<\/a>\u00a0· <a href="\/juan\/">Juan<\/a><\/p>/,
  );
  assert.match(html, /<p lang="fr">Les Évangiles en grec, latin et français\u00a0: <a href="\/fr\/matthieu\/">/);
  assert.match(html, /<a href="\/pl\/lukasz\/">Łukasz<\/a>/);
  assert.match(html, /<nav class="site-index" aria-label="[^"]+">/);
  // Folded, but never hidden: search engines take links hidden by style for a trick.
  const summary = html.match(/<details>\s*<summary>(.*)<\/summary>/)[1].replace(/<[^>]+>/g, "");
  assert.equal(summary, "Español · Deutsch · English · Français · Italiano · Polski".replaceAll(" ·", "\u00a0·"));
  // The Content-Security-Policy allows no inline style.
  assert.doesNotMatch(html, /style=/);
  const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(index.split("<!-- site-index -->").length, 2, "index.html marks the place of the links once");
  assert.ok(index.indexOf('<div id="root"></div>') < index.indexOf("<!-- site-index -->"), "after #root");
});

test("the home page names the site and who makes it, in valid JSON-LD", () => {
  const index = readFileSync(new URL("../index.html", import.meta.url), "utf8").replaceAll(
    "%VITE_SITE_URL%",
    "https://euangelia.org",
  );
  const blocks = [...index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data["@context"], "https://schema.org");
  const organization = data["@graph"].find((node) => node["@type"] === "Organization");
  const website = data["@graph"].find((node) => node["@type"] === "WebSite");
  assert.equal(organization["@id"], "https://euangelia.org/#organization");
  assert.equal(organization.name, "Euangelia");
  assert.equal(organization.url, "https://euangelia.org/");
  assert.equal(organization.logo, "https://euangelia.org/apple-touch-icon.png");
  assert.deepEqual(organization.sameAs, [
    "https://www.instagram.com/euangelia_org/",
    "https://github.com/bravojuandb/euangelia",
  ]);
  assert.equal(website.url, "https://euangelia.org/");
  assert.deepEqual(website.publisher, { "@id": organization["@id"] });
  // The logo is a file of the site.
  assert.ok(readFileSync(new URL("../public/apple-touch-icon.png", import.meta.url)).length > 0);
});

test("the French, Italian and Polish pages carry their own translation", () => {
  const french = byPath.get("/fr/jean/3/");
  assert.match(french, /<title>Jean 3 en grec, latin et français · Euangelia<\/title>/);
  assert.match(french, /Nicodème/);
  assert.match(french, /og:locale" content="fr_FR"/);
  assert.match(french, /et français \(Crampon\)\u00a0: «\u00a0Or, il y avait /);
  const italian = byPath.get("/it/giovanni/3/");
  assert.match(italian, /<title>Giovanni 3 in greco, latino e italiano · Euangelia<\/title>/);
  assert.match(italian, /Nicodemo/);
  assert.match(italian, /Parola Viva \(Giovanni Novelli\)<\/a>, <a href="https:\/\/creativecommons.org\/licenses\/by\/4.0\/">CC BY 4.0/);
  const polish = byPath.get("/pl/jan/3/");
  assert.match(polish, /<title>Jan 3 po grecku, po łacinie i po polsku · Euangelia<\/title>/);
  assert.match(polish, /Nikodem/);
  assert.match(byPath.get("/pl/lukasz/"), /Pełny tekst Ewangelii św. Łukasza, 24 rozdziały, /);
  assert.match(byPath.get("/pl/jan/"), /Pełny tekst Ewangelii św. Jana, 21 rozdziałów, /);
  assert.match(markdownByPath.get("/pl/lukasz.md"), /Ewangelia według św. Łukasza: 24 rozdziały, /);
});

test("the German pages carry their own translation, and credit its digital text", () => {
  const german = byPath.get("/de/johannes/3/");
  assert.match(german, /<title>Johannes 3 auf Griechisch, Latein und Deutsch · Euangelia<\/title>/);
  assert.match(german, /Nikodemus/);
  assert.match(german, /og:locale" content="de_DE"/);
  assert.match(german, /<a class="reader-button" href="\/#de\/john\/3"><span class="reader-button-label">In der Leseansicht öffnen<\/span>/);
  assert.match(german, /und Deutsch \(Allioli-Arndt\): „/);
  assert.match(german, /Allioli-Arndt, 1914<\/a>, gemeinfrei; digitaler Text der Familie der Heiligen Herzen Jesu und Mariens \(FJM\), via <a href="https:\/\/k-bibel.de">K-Bibel.de<\/a><\/dd>/);
  assert.match(byPath.get("/de/johannes/"), /Der vollständige Text des Evangeliums nach Johannes, 21 Kapitel, /);
  assert.match(markdownByPath.get("/de/johannes.md"), /Alle 21 Kapitel des Evangeliums nach Johannes, /);
  const markdown = markdownByPath.get("/de/johannes/3.md");
  assert.match(markdown, /\n {4}digitalText: "K-Bibel.de"\n {4}digitizedBy: "Familie der Heiligen Herzen Jesu und Mariens \(FJM\)"\n {4}digitalTextSource: "https:\/\/k-bibel.de"\n/);
  assert.doesNotMatch(markdown, /undefined/);
});

test("a number of chapters in Polish", () => {
  assert.deepEqual(
    [1, 2, 4, 5, 12, 14, 16, 21, 22, 24, 28].map(polishChapters),
    [
      "rozdział",
      "rozdziały",
      "rozdziały",
      "rozdziałów",
      "rozdziałów",
      "rozdziałów",
      "rozdziałów",
      "rozdziałów",
      "rozdziały",
      "rozdziały",
      "rozdziałów",
    ],
  );
});

test("a chapter page carries its text, its address and its other language", () => {
  const html = byPath.get("/juan/3/");
  assert.match(html, /<html lang="es">/);
  assert.match(html, /<title>Juan 3 en griego, latín y español · Euangelia<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/euangelia.org\/juan\/3\/" \/>/);
  assert.match(html, /hreflang="en" href="https:\/\/euangelia.org\/en\/john\/3\/"/);
  assert.match(html, /hreflang="x-default" href="https:\/\/euangelia.org\/en\/john\/3\/"/);
  assert.match(html, /Nicodemo/);
  assert.match(html, /Νικόδημος/);
  assert.match(html, /Nicodemus/);
  assert.match(html, /id="v16"/);
  // The reader, at the same chapter, at the head of the page and at its end.
  assert.equal(html.match(/<a class="reader-button" href="\/#es\/john\/3">/g).length, 2);
  assert.match(html, /rel="prev" [^>]*>← Juan 2</);
  assert.match(html, /rel="next" [^>]*>Juan 4 →</);
  assert.doesNotMatch(html, /<script(?! type="application\/ld\+json")/);
});

test("the first and last chapters link only one way", () => {
  assert.doesNotMatch(byPath.get("/en/mark/1/"), /rel="prev"/);
  assert.doesNotMatch(byPath.get("/en/mark/16/"), /rel="next"/);
});

test("a Gospel's page is titled by the name it is searched for, and keeps the formal one as its heading", () => {
  const titles = {
    "/juan/": "Evangelio de Juan en griego, latín y español · Euangelia",
    "/mateo/": "Evangelio de Mateo en griego, latín y español · Euangelia",
    "/de/johannes/": "Evangelium nach Johannes auf Griechisch, Latein und Deutsch · Euangelia",
    "/de/matthaeus/": "Evangelium nach Matthäus auf Griechisch, Latein und Deutsch · Euangelia",
    "/en/john/": "The Gospel of John in Greek, Latin and English · Euangelia",
    "/en/mark/": "The Gospel of Mark in Greek, Latin and English · Euangelia",
    "/fr/jean/": "Évangile de Jean en grec, latin et français · Euangelia",
    "/fr/luc/": "Évangile de Luc en grec, latin et français · Euangelia",
    "/it/giovanni/": "Vangelo di Giovanni in greco, latino e italiano · Euangelia",
    "/it/marco/": "Vangelo di Marco in greco, latino e italiano · Euangelia",
    "/it/matteo/": "Vangelo di Matteo in greco, latino e italiano · Euangelia",
    "/it/luca/": "Vangelo di Luca in greco, latino e italiano · Euangelia",
    "/pl/jan/": "Ewangelia św. Jana po grecku, po łacinie i po polsku · Euangelia",
    "/pl/mateusz/": "Ewangelia św. Mateusza po grecku, po łacinie i po polsku · Euangelia",
  };
  for (const [path, title] of Object.entries(titles)) {
    const html = byPath.get(path);
    assert.ok(html.includes(`<title>${title}</title>`), path);
    assert.ok(html.includes(`<meta property="og:title" content="${title}" />`), path);
  }
  // Every Gospel's page, in every language: a title that fits a search
  // result, and a description that names the Gospel as the title does and
  // ends with its opening words, the same for link previews.
  const indexes = pages.filter((page) => !/\/\d+\/$/.test(page.path));
  assert.equal(indexes.length, 24);
  for (const { path, html } of indexes) {
    const title = /<title>([^<]*)<\/title>/.exec(html)[1];
    // At most some 60 characters show; past them only "· Euangelia" is lost.
    assert.ok(title.length <= 72, `${path}: ${title}`);
    const name = title
      .replace(/ (en|auf|in|po) .*$/, "")
      .replace(/^The /, "the ")
      .replace(/^Ewangelia/, "Ewangelii")
      .replace(/^Evangelium/, "Evangeliums");
    const [, description] = /<meta name="description" content="([^"]*)"/.exec(html);
    assert.ok(description.includes(name), `${path}: ${description}`);
    assert.match(description, /[»”“]$/, path);
    assert.ok(html.includes(`<meta property="og:description" content="${description}" />`), path);
  }
  assert.match(
    byPath.get("/it/giovanni/"),
    /<meta name="description" content="Il testo completo del Vangelo di Giovanni, 21 capitoli, versetto per versetto, in greco, latino e italiano: «/,
  );
  assert.match(
    byPath.get("/juan/"),
    /<meta name="description" content="Texto completo del Evangelio de Juan, 21 capítulos, versículo a versículo, en griego, latín y español: «/,
  );
  assert.match(
    byPath.get("/fr/jean/"),
    /<meta name="description" content="Le texte intégral de l’Évangile de Jean, 21 chapitres, verset par verset, en grec, latin et français\u00a0: «\u00a0/,
  );
  assert.match(
    byPath.get("/en/john/"),
    /<meta name="description" content="The full text of the Gospel of John, 21 chapters, verse by verse, in Greek, Latin and English: “/,
  );
  // The heading keeps the formal name.
  assert.match(byPath.get("/it/giovanni/"), /<h1 class="gospel-title">Vangelo secondo Giovanni<\/h1>/);
  assert.match(byPath.get("/juan/"), /<h1 class="gospel-title">Evangelio según san Juan<\/h1>/);
});

test("a chapter's page keeps its title and description", () => {
  const lucas = byPath.get("/lucas/13/");
  assert.match(lucas, /<title>Lucas 13 en griego, latín y español · Euangelia<\/title>/);
  assert.match(
    lucas,
    /<meta name="description" content="Lucas 13, versículo a versículo, en griego \(SBLGNT\), latín \(Vulgata\) y español \(Torres Amat\): «/,
  );
  assert.match(byPath.get("/it/giovanni/3/"), /<title>Giovanni 3 in greco, latino e italiano · Euangelia<\/title>/);
});

test("every description fits a search result", () => {
  for (const html of byPath.values()) {
    const [, description] = /<meta name="description" content="([^"]*)"/.exec(html);
    assert.ok(description.length <= 160, description);
  }
});

test("the opening of a text is cut at a word", () => {
  assert.equal(opening("En el principio era ya el Verbo", 100), "En el principio era ya el Verbo");
  assert.equal(opening("En el principio era ya el Verbo", 19), "En el principio era…");
  assert.equal(opening("Dixit autem: ecce", 13), "Dixit autem…");
  assert.equal(opening("In jenen Tagen aber kam Johannes der Täufer,", 100), "In jenen Tagen aber kam Johannes der Täufer…");
  assert.equal(opening("Y dijo:", 100), "Y dijo…");
  assert.equal(describe("Juan 1", "En el principio", (text) => `«${text}»`), "Juan 1: «En el principio»");
});

const markdownByPath = new Map(pages.map((page) => [page.markdownPath, page.markdown]));

test("each page has a Markdown twin beside its folder, named in its head", () => {
  assert.equal(markdownPath("/juan/"), "/juan.md");
  assert.equal(markdownPath("/en/john/3/"), "/en/john/3.md");
  assert.equal(markdownByPath.size, pages.length);
  assert.match(
    byPath.get("/juan/3/"),
    /<link rel="alternate" type="text\/markdown" href="https:\/\/euangelia.org\/juan\/3.md" \/>/,
  );
});

test("a chapter's Markdown carries its texts, its address and its licenses", () => {
  const markdown = markdownByPath.get("/juan/3.md");
  assert.match(markdown, /^---\ntitle: "Juan 3"\n/);
  assert.match(markdown, /\nurl: "https:\/\/euangelia.org\/juan\/3\/"\n/);
  assert.match(markdown, /\nreader: "https:\/\/euangelia.org\/#es\/john\/3"\n/);
  assert.match(markdown, /\n {2}- lang: "grc"\n {4}name: "SBL Greek New Testament"\n/);
  assert.match(markdown, /\n {4}license: "CC BY 4.0"\n/);
  assert.match(markdown, /\n---\n\n# Juan 3\n\n/);
  assert.match(markdown, /\n## 3:16\n\n- es: .+\n- grc: Οὕτως γὰρ ἠγάπησεν .+\n- la: Sic enim Deus dilexit mundum/);
  assert.doesNotMatch(markdown, /## 4:1\n/);
});

test("the Italian Markdown credits the digital edition it quotes", () => {
  const markdown = markdownByPath.get("/it/giovanni/3.md");
  assert.match(
    markdown,
    /\n {2}- lang: "it"\n {4}name: "Martini, 1769–1781"\n {4}license: "pubblico dominio"\n {4}source: "https:\/\/parolaviva.art\/bibbia"\n {4}digitalText: "Parola Viva \(Giovanni Novelli\)"\n {4}digitalTextLicense: "CC BY 4.0"\n/,
  );
  assert.doesNotMatch(markdownByPath.get("/fr/jean/3.md"), /digitalText/);
});

test("a verse a text lacks says so", () => {
  assert.match(
    markdownByPath.get("/en/matthew/17.md"),
    /\n## 17:21\n\n- en: .+\n- grc: \*This verse is not in the critical Greek text: .+\*\n- la: /,
  );
});

test("a Gospel's Markdown holds every chapter", () => {
  const markdown = markdownByPath.get("/en/mark.md");
  assert.match(markdown, /\nchapters: 16\n/);
  for (let chapter = 1; chapter <= 16; chapter += 1) {
    assert.match(markdown, new RegExp(`\n## Chapter ${chapter}\n\n### ${chapter}:1\n`));
  }
});

test("every verse is one line, with Markdown marks escaped", () => {
  assert.equal(escapeMarkdown(" a [b]\n*c*_d_ <e> `f` \\ "), "a \\[b\\] \\*c\\*\\_d\\_ \\<e\\> \\`f\\` \\\\");
  for (const markdown of markdownByPath.values()) {
    const body = markdown.slice(markdown.indexOf("\n---\n") + 5);
    for (const line of body.split("\n").filter((line) => line.startsWith("- "))) {
      assert.match(line, /^- (es|de|en|fr|it|pl|grc|la): /, line);
      assert.doesNotMatch(line.replace(/\\[[\]]/g, ""), /[[\]]/, line);
    }
  }
});

test("llms.txt links to the Markdown of every page", () => {
  const text = llmsTxt("https://euangelia.org", pages);
  assert.match(text, /^# Euangelia\n\n> /);
  assert.match(text, /\n## Español\n\n- \[Evangelio según san Mateo\]\(https:\/\/euangelia.org\/mateo.md\): /);
  for (const language of ["Deutsch", "English", "Français", "Italiano", "Polski"]) {
    assert.ok(text.includes(`\n## ${language}\n`), language);
  }
  for (const page of pages) {
    assert.ok(text.includes(`(https://euangelia.org${page.markdownPath})`), page.markdownPath);
  }
});

test("each page names the texts it is made from, and no other, for its date in the sitemap", () => {
  const sources = new Map(pages.map((page) => [page.path, page.sources]));
  const john = (translation) => ["verses", "greek", "latin", translation].map((name) => `john/${name}.json`);
  assert.deepEqual(sources.get("/juan/"), john("torres-amat"));
  assert.deepEqual(sources.get("/juan/3/"), john("torres-amat"));
  assert.deepEqual(sources.get("/it/giovanni/3/"), john("martini"));
  for (const [path, files] of sources) {
    assert.equal(files.length, 4, path);
    for (const file of files) {
      assert.ok(existsSync(new URL(`../public/data/${file}`, import.meta.url)), `${path}: ${file}`);
    }
  }
});

test("text and addresses are escaped", () => {
  assert.equal(escapeHtml(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.match(sitemap("https://euangelia.org", [{ path: "/a&b/", lastmod: "2026-11-28" }]), /a&amp;b/);
});
