import { LOCATION_CHANGE, parseLocation } from "./settings.js";

// The path counted for an address: the Gospel and chapter being read, or
// the Gospel of the day. It never holds the verse or the date, so a count
// says what was read, not where a reader stopped or which day they opened.
//   #john/3/16 → /john/3    #john → /john    #today → /today
//   #2026-11-25 → /date     no address, or one the reader cannot open → /
export function analyticsPath(hash) {
  const place = parseLocation(hash);
  if (!place) {
    return "/";
  }
  if (place.daily) {
    return place.date ? "/date" : "/today";
  }
  return place.chapter ? `/${place.gospel}/${place.chapter}` : `/${place.gospel}`;
}

// Counts a view with GoatCounter, which sets no cookies, each time the path
// above changes: once when the page opens and again when the reader moves to
// another chapter, Gospel or day. Choosing a verse in the same chapter is not
// a new view. `code` names the site at GoatCounter; without one, nothing is
// loaded. count.js is served from public/, not from GoatCounter.
export function startAnalytics(code) {
  if (!code) {
    return;
  }
  let counted = null;
  let first = true;

  const count = () => {
    const path = analyticsPath(window.location.hash);
    if (path === counted || !window.goatcounter?.count) {
      return;
    }
    counted = path;
    window.goatcounter.count({
      path,
      // document.title follows the page only after React has drawn it.
      title: path,
      // The page that sent the reader here belongs to the first view only.
      ...(first ? {} : { referrer: "" }),
    });
    first = false;
  };

  const script = document.createElement("script");
  script.async = true;
  script.src = `${import.meta.env.BASE_URL}count.js`;
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  // The page counts its own views, by path; count.js would count the bare
  // address once on load, and no element has a click to count.
  script.dataset.goatcounterSettings = JSON.stringify({ no_onload: true, no_events: true });
  script.addEventListener("load", count);
  document.head.append(script);

  window.addEventListener("hashchange", count);
  window.addEventListener(LOCATION_CHANGE, count);
}
