// The Fathers' words on a verse, from the Catena Aurea, shown under it in
// the reader: in Spanish with the Spanish translation, in English with the
// others (catenaLanguage in config.js).

// `comments`: [{ father, start: [chapter, verse], end: [chapter, verse], cite,
// paragraphs }], in the order of the Catena. `reference(start, end)` writes
// a passage's reference in the interface language; `words`: UI[lang].catena.
// `textLang`: the language of the excerpts. `onClose()`: closes it and goes
// back to its verse.
export function CommentaryPanel({ lang, textLang, comments, reference, words, onClose }) {
  // The Catena gives a passage, then the words on it: one heading per passage.
  const passages = [];
  for (const comment of comments) {
    const label = reference(comment.start, comment.end);
    const last = passages[passages.length - 1];
    if (last?.label === label) {
      last.comments.push(comment);
    } else {
      passages.push({ label, comments: [comment] });
    }
  }

  return (
    <aside className="commentary" aria-label={words.open(passages[0].label)}>
      <header className="commentary-header">
        <div className="commentary-heading">
          <span className="commentary-title">Catena Aurea</span>
          {/* Excerpts in another language than the interface are in English. */}
          {textLang !== lang && <span className="commentary-edition">{words.inEnglish}</span>}
        </div>
        <button
          type="button"
          className="commentary-close"
          aria-label={words.close}
          title={words.close}
          onClick={onClose}
        >
          ×
        </button>
      </header>
      {passages.map((passage, i) => (
        <section key={`${i}-${passage.label}`} className="commentary-passage">
          <h3 className="commentary-reference">{passage.label}</h3>
          {passage.comments.map((comment, i) => (
            <article key={i} className="commentary-excerpt" lang={textLang}>
              <h4 className="commentary-father">
                {comment.father || <span lang={lang}>{words.unattributed}</span>}
                {comment.cite && <span className="commentary-cite"> · {comment.cite}</span>}
              </h4>
              {comment.paragraphs.map((paragraph, j) => (
                <p key={j}>{paragraph}</p>
              ))}
            </article>
          ))}
        </section>
      ))}
      <p className="commentary-note">{words.note}</p>
      {/* At its end too, so a long commentary needs no scrolling back up to
          be closed. */}
      <footer className="commentary-footer">
        <button type="button" className="text-button" onClick={onClose}>
          {words.back}
        </button>
      </footer>
    </aside>
  );
}
