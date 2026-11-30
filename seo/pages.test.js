import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { describe, escapeHtml, opening, sitePages, sitemap } from "./pages.js";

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

test("text and addresses are escaped", () => {
  assert.equal(escapeHtml(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.match(sitemap("https://euangelia.org", [{ path: "/a&b/", lastmod: "2026-11-28" }]), /a&amp;b/);
});
