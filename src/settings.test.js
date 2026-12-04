import assert from "node:assert/strict";
import { test } from "node:test";
import { readingPlace } from "./settings.js";

test("the place left off in the Gospel last read", () => {
  assert.deepEqual(readingPlace({ gospel: "john", chapter: 3, verse: 16 }, "john"), {
    chapter: 3,
    verse: 16,
  });
});

test("no place in another Gospel, or from an old or hand-edited value", () => {
  assert.equal(readingPlace({ gospel: "mark", chapter: 3, verse: 16 }, "john"), null);
  assert.equal(readingPlace(null, "john"), null);
  assert.equal(readingPlace("john/3/16", "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: "3", verse: 16 }, "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: 0, verse: 16 }, "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: 3, verse: 1.5 }, "john"), null);
  assert.equal(readingPlace({ gospel: "john", chapter: 3 }, "john"), null);
});
