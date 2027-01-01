import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { LANG } from "./config.js";
import { describeParsing } from "./parsing.js";
import { wordAt } from "./wordAt.js";

const DICTIONARY_URL = "https://github.com/ubsicap/ubs-open-license/tree/HEAD/dictionaries/greek";
const ANALYSIS_URL = "https://github.com/Clear-Bible/macula-greek";

// The space between the card and the word, and the edges of the window.
const GAP = 8;
const MARGIN = 12;
// Under this height, the side of the word with more room is taken.
const ENOUGH = 340;

// Where the cards rise from the foot of the screen, as the sheets do
// (.word-card in App.css).
const PHONE = "(max-width: 720px)";

// A link that opens in a new tab, so the reader keeps their place.
function External({ href, children, ...rest }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  );
}

// Sets the card by its word: under it, or over it if there is more room
// there. It is placed on the page, not in the window, so it scrolls with the
// text. `coveredTop`: how far down the nav and column headers reach.
function placeCard(card, word, coveredTop) {
  if (window.matchMedia(PHONE).matches) {
    card.removeAttribute("style");
    return;
  }
  const { clientHeight } = document.documentElement;
  // Without the page's scrollbar (PageScrollbar.jsx).
  const { clientWidth } = document.getElementById("root");
  // The first line of a word broken in two.
  const box = word.getClientRects()[0] ?? word.getBoundingClientRect();
  const below = clientHeight - box.bottom - GAP - MARGIN;
  const above = box.top - coveredTop - GAP - MARGIN;
  const under = below >= ENOUGH || below >= above;
  const left = Math.max(MARGIN, Math.min(box.left, clientWidth - card.offsetWidth - MARGIN));
  Object.assign(card.style, {
    left: `${left + window.scrollX}px`,
    top: under ? `${box.bottom + window.scrollY + GAP}px` : "auto",
    // Held by its foot when over the word: it grows upwards.
    bottom: under ? "auto" : `${clientHeight - box.top - window.scrollY + GAP}px`,
    maxHeight: `${Math.max(200, under ? below : above)}px`,
  });
}

// The word as it stands in the text, without the marks around it.
function bare(word) {
  return word.replace(/^[^\p{L}]+|[^\p{L}\p{M}]+$/gu, "");
}

// `example` (optional): the link to a verse that has the sense.
function Sense({ sense: [glosses, definition], example }) {
  return (
    <>
      {(glosses || example) && (
        <p className="word-glosses">
          {glosses}
          {glosses && example && " · "}
          {example}
        </p>
      )}
      {definition && <p className="word-definition">{definition}</p>}
    </>
  );
}

// `example`: a verse as in its address, "matthew/1/20". It opens in a new tab:
// the card, with its other senses, stays as it was.
function Example({ example, lang, referenceTo }) {
  const [gospel, chapter, verse] = example.split("/");
  return (
    <External className="word-example" href={`#${example}`} lang={lang}>
      {referenceTo(gospel, Number(chapter), Number(verse))}
    </External>
  );
}

// Where other manuscripts, and the Latin with them, have another word, or none:
// the translations beside the Greek then say something else.
function Variant({ variant, lang, words }) {
  if (!variant.reading) {
    return <p className="word-variant">{words.missing}</p>;
  }
  const [before, after] = words.variant(variant[lang]);
  return (
    <p className="word-variant">
      {before}
      <span lang={LANG.greekText}>{variant.reading}</span>
      {after}
    </p>
  );
}

function Entry({ data, row, word, lang, words, referenceTo, onUnfold }) {
  const lemma = data.words.lemmas[data.words.verses[row.index][2 * word]];
  const parsing = data.words.parsings[data.words.verses[row.index][2 * word + 1]];
  const senses = data.lexicon[lemma];
  // Its senses here: one, several, or none where the dictionary is silent.
  const here = [data.senses[row.index][word]].flat().filter(Boolean);
  const [, , , isIdiom] = here.length === 1 ? senses[here[0] - 1] : [];
  const variant = data.variants[`${row.chapter}:${row.verse}`];
  // The others the Gospels have, each with a verse.
  const examples = data.examples[lemma];
  const others = senses
    .map((sense, i) => ({ sense, example: examples[i], n: i + 1 }))
    .filter(({ example, n }) => example && !here.includes(n));
  const list = (
    <ol className="word-senses">
      {others.map(({ sense, example, n }) => (
        <li key={n}>
          <Sense sense={sense} example={<Example example={example} lang={lang} referenceTo={referenceTo} />} />
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <p className="word-lemma">
        <span lang={LANG.greekText}>{lemma}</span>
      </p>
      <p className="word-parsing">{describeParsing(parsing, lang)}</p>

      {here.length > 0 ? (
        <section lang={data.lexiconLang}>
          <h3 className="word-label" lang={lang}>
            {here.length > 1 ? words.severalHere : isIdiom ? words.hereIdiom : words.here}
          </h3>
          {here.map((n) => (
            <Sense key={n} sense={senses[n - 1]} />
          ))}
        </section>
      ) : (
        <section lang={data.lexiconLang}>
          <h3 className="word-label" lang={lang}>
            {words.senses}
          </h3>
          <p className="word-unknown" lang={lang}>
            {words.unknownHere}
          </p>
          {list}
        </section>
      )}

      {variant?.words.includes(word) && <Variant variant={variant} lang={lang} words={words} />}

      {here.length > 0 && others.length > 0 && (
        <details className="guide-fold word-others" onToggle={onUnfold}>
          <summary>{words.others(others.length)}</summary>
          <div lang={data.lexiconLang}>{list}</div>
        </details>
      )}

      {/* Logeion has the great dictionaries of ancient Greek, LSJ first; few proper names. */}
      {!parsing.startsWith("noun proper") && (
        <p className="word-lsj">
          <External href={`https://logeion.uchicago.edu/${encodeURIComponent(lemma)}`} title={words.lsjTitle}>
            {words.lsj}
          </External>
        </p>
      )}

      {/* The license of the dictionary asks to say that it was changed: here, once for every sense. */}
      <p className="word-credits">
        {data.lexiconLang !== lang && <>{words.inEnglish} </>}
        {words.dictionary} <External href={DICTIONARY_URL}>UBS</External>, {words.adapted}, CC BY-SA 4.0 ·{" "}
        {words.analysis}{" "}
        <External href={ANALYSIS_URL}>MACULA Greek</External>, CC BY 4.0
      </p>
    </>
  );
}

// The card of a Greek word: what form it is, what it means in its verse, and
// what else it can mean in the Gospels. Beside the word, or at the foot of a phone's screen.
// It does not block the page: another word opens its own card at once.
// `row`: { gospel, chapter, verse, index }; `word`: its number in the verse;
// `text`: the word as printed; `reference`: "Jn 1,1"; `referenceTo(gospel,
// chapter, verse)`: the same for another verse; `data`, `error`: from
// useWordData (data.js); `words`: UI[lang].word; `coveredTop()`: how far down
// the window the nav and column headers reach; `onClose(back)`: closes it, and
// goes back to the word if `back`.
export function WordCard({ row, word, text, reference, referenceTo, lang, data, error, words, coveredTop, onClose }) {
  const ref = useRef(null);
  const anchor = () => document.querySelector(`#verse-${row.chapter}-${row.verse} [data-word="${word}"]`);

  const place = useEffectEvent(() => {
    const element = anchor();
    if (element) {
      placeCard(ref.current, element, coveredTop());
    }
  });

  // On a phone the card comes up over the text, and grows when its other
  // senses are unfolded: the word is kept in view.
  const reveal = () => {
    const element = anchor();
    if (element && window.matchMedia(PHONE).matches) {
      const hidden = element.getBoundingClientRect().bottom + 2 * GAP - ref.current.getBoundingClientRect().top;
      if (hidden > 0) {
        window.scrollBy({ top: hidden, behavior: "instant" });
      }
    }
  };
  const onReady = useEffectEvent(reveal);

  useLayoutEffect(() => {
    const card = ref.current;
    card.showPopover();
    card.focus({ preventScroll: true });
  }, []);

  // Another text size or another layout moves the word.
  useLayoutEffect(() => {
    place();
  });
  const ready = Boolean(data);
  useLayoutEffect(() => {
    onReady();
  }, [ready]);

  const onKeyDown = useEffectEvent((event) => {
    // The guide, open over the page, is closed first.
    if (event.key === "Escape" && !event.target.closest?.("dialog")) {
      event.preventDefault();
      onClose(true);
    }
  });
  const onClick = useEffectEvent((event) => {
    // A word answers for itself (ParallelReader.jsx).
    if (!event.target.closest?.(".word-card") && !wordAt(event)) {
      onClose(false);
    }
  });
  useEffect(() => {
    const keydown = (event) => onKeyDown(event);
    const click = (event) => onClick(event);
    const resize = () => place();
    // Before the listener that closes a commentary (App.jsx), which lets be a
    // key already answered.
    window.addEventListener("keydown", keydown, true);
    document.addEventListener("click", click);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("keydown", keydown, true);
      document.removeEventListener("click", click);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="word-card"
      popover="manual"
      role="dialog"
      aria-labelledby="word-card-title"
      aria-busy={!data && !error}
      tabIndex={-1}
    >
      <header className="word-header">
        <h2 id="word-card-title" className="word-form">
          <span lang={LANG.greekText}>{bare(text)}</span>
          <span className="word-reference"> · {reference}</span>
        </h2>
        <button
          type="button"
          className="commentary-close"
          aria-label={words.close}
          title={words.close}
          onClick={() => onClose(true)}
        >
          ×
        </button>
      </header>
      {data ? (
        <Entry
          data={data}
          row={row}
          word={word}
          lang={lang}
          words={words}
          referenceTo={referenceTo}
          onUnfold={reveal}
        />
      ) : (
        <p className="word-status" role="status">
          {error ? words.error : words.loading}
        </p>
      )}
    </div>
  );
}
