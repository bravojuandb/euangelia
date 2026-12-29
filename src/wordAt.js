// The Greek word clicked, if any. The verse may have been set in words by this
// very click (GreekVerse.jsx), which then fell on the verse: the word is the
// one now at that point.
export function wordAt(event) {
  return (
    event.target.closest?.(".word") ??
    (event.target.closest?.(".verse")
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest(".word")
      : null)
  );
}
