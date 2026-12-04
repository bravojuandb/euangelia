import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fitsSideBySide } from "./layout.js";

// The reader's width in a window of a given width: the page's margins
// (.app-shell in App.css) take 26 px at each side.
const readerIn = (windowWidth) => windowWidth - 2 * 26;

test("a single text is never stacked", () => {
  assert.equal(fitsSideBySide(300, 1, 1.5), true);
});

test("three texts side by side from about 1154 px", () => {
  // 721 px left each text 136 px; 1024 px, 236 px.
  assert.equal(fitsSideBySide(readerIn(721), 3, 1), false);
  assert.equal(fitsSideBySide(readerIn(1024), 3, 1), false);
  assert.equal(fitsSideBySide(readerIn(1153), 3, 1), false);
  assert.equal(fitsSideBySide(readerIn(1154), 3, 1), true);
  assert.equal(fitsSideBySide(readerIn(1440), 3, 1), true);
});

test("two texts side by side from about 810 px", () => {
  assert.equal(fitsSideBySide(readerIn(768), 2, 1), false);
  assert.equal(fitsSideBySide(readerIn(810), 2, 1), true);
  assert.equal(fitsSideBySide(readerIn(1024), 2, 1), true);
});

test("a larger text needs a wider reader", () => {
  assert.equal(fitsSideBySide(readerIn(1440), 3, 1.2), true);
  assert.equal(fitsSideBySide(readerIn(1440), 3, 1.5), false);
  assert.equal(fitsSideBySide(readerIn(1024), 2, 1.5), false);
  assert.equal(fitsSideBySide(readerIn(1100), 3, 0.92), true);
});

// The chapter pages have no script: they always show three texts at the
// first size, and chapter.css stacks them below a fixed width.
test("the chapter pages stack where three texts do not fit", () => {
  const css = readFileSync(new URL("../public/chapter.css", import.meta.url), "utf8");
  const match = css.match(
    /@media \(max-width: (\d+)px\) \{\s*\.chapter-page main \{\s*container: stacked/,
  );
  assert.ok(match, "chapter.css names the stacked container below a width");
  const widest = Number(match[1]);
  assert.equal(fitsSideBySide(readerIn(widest), 3, 1), false);
  assert.equal(fitsSideBySide(readerIn(widest + 1), 3, 1), true);
});
