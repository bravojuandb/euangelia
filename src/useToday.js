import { useEffect, useEffectEvent, useState } from "react";
import { todayISO } from "./liturgy.js";

// Keep today in the reader's local time, even if the tab sleeps past midnight.
export function useToday(onDayChange) {
  const [today, setToday] = useState(todayISO);
  const update = useEffectEvent((date) => {
    if (date !== today) {
      setToday(date);
      onDayChange();
    }
  });

  useEffect(() => {
    let timer;
    function refresh() {
      const now = new Date();
      // The next local midnight can be more or less than 24 hours away.
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      clearTimeout(timer);
      timer = setTimeout(refresh, midnight - now);
      update(todayISO(now));
    }

    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return today;
}
