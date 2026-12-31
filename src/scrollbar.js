// The sums of the page's own scrollbar (PageScrollbar.jsx). `sizes`: { track,
// view, page }, the heights of the bar, the window and the whole page.

// A whole Gospel is so long that the thumb would shrink to a dot.
export const SHORTEST_THUMB = 56;

function within(value) {
  return Math.max(0, Math.min(1, value));
}

// The thumb's length, and how far down the bar it is with the page scrolled
// to `at`; null where there is nothing to scroll.
export function thumbAt({ track, view, page }, at) {
  if (page <= view || track <= SHORTEST_THUMB) {
    return null;
  }
  const length = Math.max(SHORTEST_THUMB, (track * view) / page);
  return { length, top: (track - length) * within(at / (page - view)) };
}

// How far down the page a thumb moved to `top` takes it.
export function pageAt(sizes, top) {
  const thumb = thumbAt(sizes, 0);
  return thumb ? (sizes.page - sizes.view) * within(top / (sizes.track - thumb.length)) : 0;
}
