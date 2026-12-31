import assert from "node:assert/strict";
import { test } from "node:test";
import { SHORTEST_THUMB, pageAt, thumbAt } from "./scrollbar.js";

const gospel = { track: 900, view: 900, page: 112_000 };

test("the thumb goes from one end of the bar to the other, and never shrinks to a dot", () => {
  assert.deepEqual(thumbAt(gospel, 0), { length: SHORTEST_THUMB, top: 0 });
  assert.deepEqual(thumbAt(gospel, 112_000 - 900), { length: SHORTEST_THUMB, top: 900 - SHORTEST_THUMB });
  assert.deepEqual(thumbAt({ track: 900, view: 900, page: 1800 }, 450), { length: 450, top: 225 });
  // A page that bounces past its ends, as in Safari.
  assert.equal(thumbAt(gospel, -80).top, 0);
});

test("a page that fits its window has no thumb", () => {
  assert.equal(thumbAt({ track: 900, view: 900, page: 900 }, 0), null);
  assert.equal(pageAt({ track: 900, view: 900, page: 900 }, 40), 0);
});

test("a thumb dragged somewhere takes the page where it would show it there", () => {
  for (const top of [0, 100, 421.5, 844]) {
    assert.ok(Math.abs(thumbAt(gospel, pageAt(gospel, top)).top - top) < 1e-9);
  }
  // Dragged past the ends of the bar.
  assert.equal(pageAt(gospel, -300), 0);
  assert.equal(pageAt(gospel, 2000), 112_000 - 900);
});
