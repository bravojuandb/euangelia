import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { saveReadingPlace } from "./settings.js";

function scrollBehavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

// Jumps to a chapter heading or a verse row; false if it is not on the page.
// At once: a smooth scroll takes the browser a second and a half, to the next
// chapter as to the last, over text it has no time to draw.
function scrollToPlace(chapter, verse) {
  const element = document.getElementById(
    verse ? `verse-${chapter}-${verse}` : `chapter-${chapter}`,
  );
  if (!element) {
    return false;
  }
  element.scrollIntoView({ behavior: "instant", block: verse ? "center" : "start" });
  return true;
}

// How far down the window the sticky nav and column headers reach, where
// they show.
function coveredTop(nav) {
  return Math.max(
    0,
    ...[nav, document.querySelector(".parallel-header")]
      .filter((element) => element && getComputedStyle(element).display !== "none")
      .map((element) => element.getBoundingClientRect().bottom),
  );
}

// The room left over the verse the reader comes back to.
const RESUME_GAP = 8;

// Back where the reader left off: the verse at the top of the text, just
// under the sticky nav and column headers; the chapter's heading over it,
// when it opens the chapter.
function resumeAt(place, nav) {
  const row = document.getElementById(`verse-${place.chapter}-${place.verse}`);
  if (!row) {
    return;
  }
  const divider = row.previousElementSibling;
  const target = divider?.matches(".chapter-divider") ? divider : row;
  window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top, behavior: "auto" });
  // The nav and headers now stick to the top of the window: clear them.
  window.scrollBy({ top: -(coveredTop(nav) + RESUME_GAP), behavior: "auto" });
}

// Find the first block that ends below the line. Past the end of the
// text we save the last verse, but have no point to hold on the screen.
function blockAtLine(blocks, line) {
  if (!blocks.length || blocks[0].getBoundingClientRect().top > line) {
    return null;
  }
  let low = 0;
  let high = blocks.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (blocks[middle].getBoundingClientRect().bottom > line) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  return blocks[low];
}

// The verse just below the sticky nav and column headers.
function placeAtTop(nav) {
  const rows = document.querySelectorAll(".reader .parallel-verse-row");
  const row = blockAtLine(rows, coveredTop(nav) + RESUME_GAP + 1);
  if (!row) {
    return null;
  }
  const [, chapter, verse] = row.id.split("-");
  return { chapter: Number(chapter), verse: Number(verse) };
}

// What the reader's place is measured on: the verses, and the lines of a
// commentary open between them.
const READING_BLOCKS = ".reader .parallel-verse-row, .reader .commentary-excerpt > *";

// The point of the text at the top of the window, just under the sticky nav
// and column headers: the block there, and how far into it the line falls
// (or, in the space between two, how far over the next). The line is kept
// as it was, in the window, so that a nav that grows or tucks away later
// does not move the place. Null at the head of the page, before the text
// reaches the line, and at its foot, past the text.
function readingAnchor(nav) {
  const blocks = document.querySelectorAll(READING_BLOCKS);
  const line = coveredTop(nav) + RESUME_GAP + 1;
  const block = blockAtLine(blocks, line);
  if (!block) {
    return null;
  }
  const { top, bottom, height } = block.getBoundingClientRect();
  if (bottom <= line) {
    return null;
  }
  return top < line
    ? { block, line, gap: 0, into: (line - top) / height }
    : { block, line, gap: top - line, into: 0 };
}

// The same point of the text back on the same line, once the text has been
// laid out anew.
function keepAnchor({ block, line, gap, into }) {
  const { top, height } = block.getBoundingClientRect();
  const shift = top - (line + gap - into * height);
  if (Math.abs(shift) >= 1) {
    window.scrollBy({ top: shift, behavior: "instant" });
  }
}

// How long after the page last moved it is taken to be still moving: in a
// smooth scroll to the head of the text, or carried on by a finger.
const STILL_AFTER = 150;

// Keeps the reader's place when the text is laid out anew: at another size
// (A−/A+), with texts shown or hidden, with its columns side by side or
// stacked, in a window resized or a phone turned. The place is taken as the
// reader scrolls, and put back once the new layout is in, before it is
// painted. `layout` names the layout; `text`, what is being read: a place
// taken in one text is not put back in another. A page on its way somewhere
// is let be: a new layout then (another Gospel's texts arriving as the page
// glides up to its head) must not stop it.
function useKeepPlace(navRef, layout, text) {
  const anchorRef = useRef(null);
  const movedAtRef = useRef(-Infinity);
  // Where putting the place back left the page. That scroll is not the
  // reader's: the place stays as the reader left it, on its line, until the
  // reader moves on. Taken anew, it would slip to the line of the new
  // layout (stacked, the column headers are gone and the line is higher).
  const keptAtRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const take = () => {
      frame = 0;
      if (window.scrollY === keptAtRef.current) {
        return;
      }
      keptAtRef.current = null;
      const anchor = readingAnchor(navRef.current);
      anchorRef.current = anchor && { ...anchor, text };
    };
    const schedule = () => {
      if (window.scrollY !== keptAtRef.current) {
        movedAtRef.current = performance.now();
      }
      if (!frame) {
        frame = requestAnimationFrame(take);
      }
    };
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [navRef, text]);

  // Restore on a change of layout, using the reading now on the page.
  const restore = useEffectEvent(() => {
    const anchor = anchorRef.current;
    const still = performance.now() - movedAtRef.current > STILL_AFTER;
    if (still && anchor?.text === text && anchor.block.isConnected) {
      keepAnchor(anchor);
      keptAtRef.current = window.scrollY;
    }
  });
  useLayoutEffect(() => {
    restore();
  }, [layout]);
}

function useSavePlace(navRef, gospel) {
  // Where the reader is in the Gospel, kept as they read: a moment after
  // the page stops scrolling, and when it is left. Only in the reader:
  // the Gospel of the day is read from its start. It listens before the page
  // is painted, so as to hear the jump to the place it opens at.
  useLayoutEffect(() => {
    if (!gospel) {
      return undefined;
    }
    let timer = 0;
    const save = () => {
      timer = 0;
      const place = placeAtTop(navRef.current);
      saveReadingPlace(place && { gospel, ...place });
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(save, 500);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        clearTimeout(timer);
        save();
      }
    };
    window.addEventListener("scroll", schedule, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", schedule);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [navRef, gospel]);
}

// App chooses the reading and the verse to mark. This hook moves the page
// to it, waiting for the texts when necessary.
export function useReadingPosition({ navRef, initial, gospel, isDaily, allTextsShown, layout, text }) {
  const dailyHeadingRef = useRef(null);
  // A place to scroll to once its Gospel has loaded: from the address, or
  // where the reader left off (`resume`).
  const pendingPlaceRef = useRef(
    initial.view !== "reader"
      ? null
      : (initial.place ?? (initial.resume && { ...initial.resume, resume: true })),
  );

  // Jump to the place named in the address, or back to where the reader
  // left off, once its text is on the page, and before it is painted: the
  // head of the Gospel does not show first.
  useLayoutEffect(() => {
    const place = pendingPlaceRef.current;
    if (!allTextsShown || !place) {
      return;
    }
    pendingPlaceRef.current = null;
    if (place.resume) {
      resumeAt(place, navRef.current);
    } else {
      scrollToPlace(place.chapter, place.verse);
    }
    // The Gospel and the view are dependencies too: a Gospel already loaded
    // is ready at once.
  }, [allTextsShown, gospel, isDaily, navRef]);

  useSavePlace(navRef, !isDaily && allTextsShown ? gospel : null);
  useKeepPlace(navRef, layout, text);

  function cancelJump() {
    pendingPlaceRef.current = null;
  }

  // A new address supersedes any jump still waiting for the text,
  // even within the same Gospel or when leaving the reader.
  function followAddress(place) {
    cancelJump();
    if (place.daily) {
      if (!isDaily) {
        window.scrollTo({ top: 0 });
      }
    } else if (!place.chapter) {
      window.scrollTo({ top: 0 });
    } else if (!isDaily && place.gospel === gospel && allTextsShown) {
      scrollToPlace(place.chapter, place.verse);
    } else {
      pendingPlaceRef.current = place;
    }
  }

  function goTo(chapter, verse) {
    if (!scrollToPlace(chapter, verse)) {
      return false;
    }
    cancelJump();
    return true;
  }

  function startGospel() {
    cancelJump();
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }

  function startDay() {
    cancelJump();
    // From a Gospel, the day opens at the top; from another day, back to the
    // top of the reading if the reader had scrolled into it.
    const heading = dailyHeadingRef.current;
    if (!isDaily) {
      window.scrollTo({ top: 0 });
    } else if (heading && heading.getBoundingClientRect().top < 0) {
      heading.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    }
  }

  function focusNoteMarker(row) {
    const marker = document.querySelector(`#verse-${row.chapter}-${row.verse} .note-marker`);
    if (!marker) {
      return;
    }
    const { top, bottom } = marker.getBoundingClientRect();
    if (top < coveredTop(navRef.current) || bottom > window.innerHeight) {
      scrollToPlace(row.chapter, row.verse);
    }
    marker.focus({ preventScroll: true });
  }

  return {
    dailyHeadingRef,
    followAddress,
    goTo,
    startGospel,
    startDay,
    cancelJump,
    focusNoteMarker,
    coveredTop: () => coveredTop(navRef.current),
  };
}
