import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTuckingNav } from "./useTuckingNav.js";

// The chapter whose divider has scrolled past the bottom of the sticky nav.
function useCurrentChapter(chapters, navRef) {
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    if (!chapters.length) {
      return undefined;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 100;
      let found = chapters[0];
      for (const chapter of chapters) {
        const divider = document.getElementById(`chapter-${chapter}`);
        if (!divider || divider.getBoundingClientRect().top > line) {
          break;
        }
        found = chapter;
      }
      setCurrent(found);
    };
    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [chapters, navRef]);

  return chapters.includes(current) ? current : (chapters[0] ?? null);
}

// Keep the chapter the reader has reached in view in the sticky navigation.
export function useReaderNav(chapters) {
  const navRef = useRef(null);
  const chipsRef = useRef(null);

  // Sticky column headers and scroll targets sit below the sticky nav. It
  // grows with the chapters' numbers: measured at once, before the page goes
  // to the place it opens at (useReadingPosition.js).
  useLayoutEffect(() => {
    const nav = navRef.current;
    const measure = () => {
      document.documentElement.style.setProperty("--nav-height", `${nav.offsetHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [chapters]);

  // The nav is marked with `data-stuck` while it sticks to the top of the
  // screen: App.css then gives it a shadow over the text. With the root's
  // top edge a pixel lower, the stuck nav is no longer wholly inside it.
  useEffect(() => {
    const nav = navRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const stuck = entry.intersectionRatio < 1 && entry.boundingClientRect.top <= 0;
        if (stuck) {
          nav.dataset.stuck = "";
        } else {
          delete nav.dataset.stuck;
        }
      },
      { rootMargin: "-1px 0px 0px 0px", threshold: 1 },
    );
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  // Phones: the nav slides away while reading down and returns on the way up.
  useTuckingNav(navRef);

  const currentChapter = useCurrentChapter(chapters, navRef);

  // Keep the current chapter chip in view when the chips overflow.
  useEffect(() => {
    const list = chipsRef.current;
    const chip = list?.querySelector('[aria-current="true"]');
    if (!list || !chip) {
      return;
    }
    list.scrollTo({ left: chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2 });
  }, [currentChapter]);

  return { navRef, chipsRef, currentChapter };
}
