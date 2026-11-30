import assert from "node:assert/strict";
import { test } from "node:test";
import { analyticsPath } from "./analytics.js";

test("a counted path names the chapter or the day's Gospel, never the verse or the date", () => {
  const paths = {
    "#john/3/16": "/john/3",
    "#john/3": "/john/3",
    "#john": "/john",
    "#matthew/28/20": "/matthew/28",
    "#today": "/today",
    "#2026-11-25": "/date",
    "#1583-01-01": "/date",
    "": "/",
    "#": "/",
    "#toggle-goatcounter": "/",
    "#john/3/16?name=reader": "/john/3",
    "#unknown/3": "/",
  };
  for (const [hash, path] of Object.entries(paths)) {
    assert.equal(analyticsPath(hash), path, hash);
  }
});
