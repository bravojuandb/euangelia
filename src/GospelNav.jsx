import { useRef } from "react";
import { parseReference } from "./text.js";

// The chapter buttons and the reference field for a whole Gospel.
// App resets the draft when the reader follows a link or marks a verse.
export function GospelNav({
  ui,
  gospel,
  chapters,
  currentChapter,
  chipsRef,
  target,
  reference,
  onEdit,
  onGoTo,
}) {
  const keepSelectionRef = useRef(false);
  const example = ui.fieldReference(...gospel.example);
  const value = reference?.draft ?? (target ? ui.fieldReference(target.chapter, target.verse) : "");

  function submit(event) {
    event.preventDefault();
    const text = value.trim();
    if (!text) {
      return;
    }
    const parsed = parseReference(text);
    if (!parsed) {
      onEdit({ ...reference, error: ui.badReference(example) });
    } else if (!onGoTo(parsed.chapter, parsed.verse)) {
      onEdit({ ...reference, error: ui.notFound(ui.gospels[gospel.id].short, text) });
    }
  }

  return (
    <div className="reader-nav-row">
      <span className="nav-label" aria-hidden="true">
        {ui.chapter}
      </span>
      <div ref={chipsRef} className="chapter-chips">
        {chapters.map((chapter) => (
          <button
            key={chapter}
            type="button"
            className="chapter-chip"
            aria-label={`${ui.chapter} ${chapter}`}
            aria-current={chapter === currentChapter ? "true" : undefined}
            onClick={() => onGoTo(chapter)}
          >
            {chapter}
          </button>
        ))}
      </div>

      <form className="reference-form" role="search" onSubmit={submit}>
        <label className="visually-hidden" htmlFor="reference">
          {ui.referenceLabel(example)}
        </label>
        <input
          id="reference"
          className="reference-input"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder={example}
          value={value}
          aria-invalid={Boolean(reference?.error)}
          aria-describedby="reference-error"
          onChange={(event) => onEdit({ draft: event.target.value })}
          // The verse shown is selected on entering the field, by a
          // click as by the keyboard, so what is typed replaces it;
          // once in, a click places the caret as usual.
          onFocus={(event) => event.target.setSelectionRange(0, event.target.value.length)}
          onMouseDown={(event) => {
            keepSelectionRef.current = document.activeElement !== event.currentTarget;
          }}
          onMouseUp={(event) => {
            if (keepSelectionRef.current) {
              keepSelectionRef.current = false;
              event.preventDefault();
            }
          }}
        />
        <button type="submit" className="reference-submit">
          {ui.go}
        </button>
        <p id="reference-error" className="reference-error" aria-live="polite">
          {reference?.error}
        </p>
      </form>
    </div>
  );
}
