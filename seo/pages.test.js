import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  describe,
  escapeHtml,
  escapeMarkdown,
  llmsTxt,
  markdownPath,
  opening,
  sitePages,
  sitemap,
} from "./pages.js";

const readText = (gospel, name) =>
  JSON.parse(readFileSync(new URL(`../public/data/${gospel}/${name}.json`, import.meta.url), "utf8"));
const site = { url: "https://euangelia.org", stylesheets: ["/assets/index.css"], fonts: [] };
const pages = sitePages(site, readText);
const byPath = new Map(pages.map((page) => [page.path, page.html]));

test("a page for each Gospel and each of its 89 chapters, in both languages", () => {
  assert.equal(pages.length, 2 * (4 + 28 + 16 + 24 + 21));
  assert.equal(new Set(byPath.keys()).size, pages.length);
  for (const path of ["/juan/", "/juan/3/", "/mateo/28/", "/en/john/3/", "/en/luke/24/"]) {
    assert.ok(byPath.has(path), path);
  }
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
  assert.match(html, /href="\/#john\/3"/);
  assert.match(html, /rel="prev" [^>]*>← Juan 2</);
  assert.match(html, /rel="next" [^>]*>Juan 4 →</);
  assert.doesNotMatch(html, /<script(?! type="application\/ld\+json")/);
});

test("the first and last chapters link only one way", () => {
  assert.doesNotMatch(byPath.get("/en/mark/1/"), /rel="prev"/);
  assert.doesNotMatch(byPath.get("/en/mark/16/"), /rel="next"/);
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
  assert.match(markdown, /\nreader: "https:\/\/euangelia.org\/#john\/3"\n/);
  assert.match(markdown, /\n {2}- lang: "grc"\n {4}name: "SBL Greek New Testament"\n/);
  assert.match(markdown, /\n {4}license: "CC BY 4.0"\n/);
  assert.match(markdown, /\n---\n\n# Juan 3\n\n/);
  assert.match(markdown, /\n## 3:16\n\n- es: .+\n- grc: Οὕτως γὰρ ἠγάπησεν .+\n- la: Sic enim Deus dilexit mundum/);
  assert.doesNotMatch(markdown, /## 4:1\n/);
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
      assert.match(line, /^- (es|en|grc|la): /, line);
      assert.doesNotMatch(line.replace(/\\[[\]]/g, ""), /[[\]]/, line);
    }
  }
});

test("llms.txt links to the Markdown of every page", () => {
  const text = llmsTxt("https://euangelia.org", pages);
  assert.match(text, /^# Euangelia\n\n> /);
  assert.match(text, /\n## Español\n\n- \[Evangelio según san Mateo\]\(https:\/\/euangelia.org\/mateo.md\): /);
  assert.match(text, /\n## English\n/);
  for (const page of pages) {
    assert.ok(text.includes(`(https://euangelia.org${page.markdownPath})`), page.markdownPath);
  }
});

test("text and addresses are escaped", () => {
  assert.equal(escapeHtml(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.match(sitemap("https://euangelia.org", [{ path: "/a&b/", lastmod: "2026-11-28" }]), /a&amp;b/);
});
