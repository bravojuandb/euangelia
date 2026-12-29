import { Fragment, memo, useState } from "react";
import { flushSync } from "react-dom";

// A verse in Greek whose words open their cards (WordCard.jsx). A Gospel has
// some 18,000 words, and an element for each made the page heavy to scroll:
// a verse is plain text until the pointer or the keyboard comes to it, and
// only then is it set word by word.
// The words are found by their number, in data-word, and their row answers for
// them (ParallelReader.jsx). Only one verse at a time has them as buttons, the
// one the keyboard is in: the Tab key stops once in the whole text, and a
// screen reader does not call every word a button.
// `cursor`: the word the Tab key goes to, or null in the other verses.
// `open`: the word whose card is open, or null.
// Memoized: only the verses touched by a change are drawn again.
export const GreekVerse = memo(function GreekVerse({ text, className, lang, cursor, open }) {
  // Once visited it stays in words: a text selected in it is not lost.
  const [visited, setVisited] = useState(false);
  if (!visited && cursor === null && open === null) {
    return (
      <p
        className={className}
        lang={lang}
        onPointerEnter={() => setVisited(true)}
        // A click may come first, as from a screen reader: the words are set
        // before the row looks for the one under it.
        onClick={() => flushSync(() => setVisited(true))}
      >
        {text}
      </p>
    );
  }
  return (
    <p className={className} lang={lang} onPointerEnter={() => setVisited(true)}>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span
            className={i === open ? "word is-open" : "word"}
            data-word={i}
            {...(cursor !== null && {
              role: "button",
              tabIndex: i === cursor ? 0 : -1,
              "aria-haspopup": "dialog",
              "aria-expanded": i === open,
            })}
          >
            {word}
          </span>
        </Fragment>
      ))}
    </p>
  );
});
