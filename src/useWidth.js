import { useCallback, useState, useSyncExternalStore } from "react";

// The width of an element, kept up to date as the window changes.
// Returns [ref, width]: `ref` goes on the element; `width` is null until it
// is on the page. The ref keeps the element in state, so the first width is
// read before the page is first painted, not a frame later.
export function useWidth() {
  const [element, setElement] = useState(null);
  const subscribe = useCallback(
    (onChange) => {
      if (!element) {
        return () => {};
      }
      const observer = new ResizeObserver(onChange);
      observer.observe(element);
      return () => observer.disconnect();
    },
    [element],
  );
  const width = useSyncExternalStore(subscribe, () => element?.clientWidth ?? null);
  return [setElement, width];
}
