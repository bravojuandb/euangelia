import { useLayoutEffect, useRef } from "react";
import { pageAt, thumbAt } from "./scrollbar.js";

// A press on the bar, off the thumb, turns a page, and goes on while held.
const PAGE = 0.875;
const HELD_AFTER = 400;
const HELD_EVERY = 80;

function measure(track) {
  const { clientHeight, scrollHeight } = document.documentElement;
  return { track: track.clientHeight, view: clientHeight, page: scrollHeight };
}

// Sets the thumb where the page is.
function drawThumb(track, { style }) {
  const thumb = thumbAt(measure(track), window.scrollY);
  style.visibility = thumb ? "visible" : "hidden";
  if (thumb) {
    style.height = `${thumb.length}px`;
    style.transform = `translateY(${thumb.top}px)`;
  }
}

// The page's scrollbar where there is a mouse, in place of the browser's.
// A pixel of the bar is over a hundred of a Gospel, and the browser's own
// moves the page before it has drawn the text there: in a fast drag the paper
// showed empty, and flickered. This one asks for the new place with
// scrollTo, and the browser keeps the text it shows until it has drawn the
// next. The rest is as before: the wheel, the keys and the touch screens
// scroll the page by themselves, and without script the browser's bar stays
// (index.css). Only for the mouse, so hidden from screen readers.
export function PageScrollbar() {
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  // The thumb being dragged: how far down it the pointer took it (null when
  // it is not), where it is wanted, and the frame that will take it there.
  const dragRef = useRef({ grab: null, wanted: 0, frame: 0 });
  const heldRef = useRef(0);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    const drag = dragRef.current;
    let frame = 0;
    const schedule = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        drawThumb(track, thumb);
      });
    };

    const { dataset } = document.documentElement;
    dataset.ownScrollbar = "";
    drawThumb(track, thumb);
    // The page grows as a Gospel loads, with no scroll.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    observer.observe(track);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      delete dataset.ownScrollbar;
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(drag.frame);
      clearTimeout(heldRef.current);
    };
  }, []);

  // A page towards the pointer, until the thumb is under it.
  const turnPage = (pointer, wait) => {
    const { top, bottom } = thumbRef.current.getBoundingClientRect();
    if (pointer >= top && pointer <= bottom) {
      return;
    }
    const way = pointer < top ? -1 : 1;
    window.scrollBy({ top: way * PAGE * document.documentElement.clientHeight, behavior: "instant" });
    heldRef.current = setTimeout(() => turnPage(pointer, HELD_EVERY), wait);
  };

  const onPointerDown = (event) => {
    if (event.button !== 0) {
      return;
    }
    // The drag goes on with the pointer off the bar, and off the window.
    event.target.setPointerCapture(event.pointerId);
    if (event.target === thumbRef.current) {
      dragRef.current.grab = event.clientY - thumbRef.current.getBoundingClientRect().top;
    } else {
      turnPage(event.clientY, HELD_AFTER);
    }
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (drag.grab === null) {
      return;
    }
    drag.wanted = event.clientY - drag.grab;
    // Once per frame at most.
    drag.frame ||= requestAnimationFrame(() => {
      drag.frame = 0;
      const track = trackRef.current;
      window.scrollTo({ top: pageAt(measure(track), drag.wanted), behavior: "instant" });
      drawThumb(track, thumbRef.current);
    });
  };

  const release = () => {
    dragRef.current.grab = null;
    clearTimeout(heldRef.current);
  };

  return (
    <div
      ref={trackRef}
      className="page-scrollbar"
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onLostPointerCapture={release}
      // As with the browser's: the focus and the selection stay where they
      // are, and it is not a click on the page, which closes a word's card.
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => event.stopPropagation()}
    >
      <div ref={thumbRef} className="page-scrollbar-thumb" />
    </div>
  );
}
