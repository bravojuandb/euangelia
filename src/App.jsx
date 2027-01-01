import { Fragment, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { version } from "../package.json";
import "./App.css";
import ldvm from "./assets/ldvm.svg";
import sello from "./assets/sello.webp";
import {
  AUTHOR,
  CHAPTER_LABELS,
  COLUMN_IDS,
  CONTACT_EMAIL,
  FONT_SCALES,
  GOSPELS,
  LANG,
  VERNACULARS,
  catenaLanguage,
  gospelPagePath,
} from "./config.js";
import { CommentaryPanel } from "./Commentary.jsx";
import { DailyHeading, DailyNav } from "./DailyGospel.jsx";
import { useCatena, useGospelData, useLectionary, useWordData } from "./data.js";
import { GospelNav } from "./GospelNav.jsx";
import { PageScrollbar } from "./PageScrollbar.jsx";
import ParallelReader from "./ParallelReader.jsx";
import { ReaderHeader, ReadingToggles } from "./ReaderControls.jsx";
import { ScrollArrows } from "./ScrollArrows.jsx";
import { useReaderNav } from "./useReaderNav.js";
import { useReadingPosition } from "./useReadingPosition.js";
import { useToday } from "./useToday.js";
import { useWidth } from "./useWidth.js";
import { WelcomeDialog } from "./WelcomeDialog.jsx";
import { WordCard } from "./WordCard.jsx";
import { UI } from "./i18n.js";
import { fitsSideBySide } from "./layout.js";
import { lectionaryEntry, liturgicalDay } from "./liturgy.js";
import { COLUMN_WORDS, LITURGY, longDate } from "./liturgyText.js";
import {
  loadReadingPlace,
  loadSettings,
  parseLocation,
  readerLocation,
  rememberDailyReading,
  saveSettings,
  vernacularInLanguage,
  writeDailyLocation,
  writeLocation,
} from "./settings.js";
import { toGreekNumeral, toRomanNumeral } from "./text.js";

const NO_VERSES = [];

// Whether a row lies within one of a reading's [chapter, verse, chapter, verse] ranges.
function inSegments(row, segments) {
  return segments.some(
    ([c1, v1, c2, v2]) =>
      (row.chapter > c1 || (row.chapter === c1 && row.verse >= v1)) &&
      (row.chapter < c2 || (row.chapter === c2 && row.verse <= v2)),
  );
}

// An address that names a language, "#de/john/3", has done its work once the
// reader is in that language: it goes on as "#john/3", so that a reload or a
// shared link follows the translation chosen afterwards.
function dropLanguageFromAddress(place) {
  if (place.daily) {
    writeDailyLocation(place.date);
  } else {
    writeLocation(place.gospel, place.chapter, place.verse);
  }
}

// The columns shown, with the translation's among them: choosing a
// translation, or opening the reader in a language, shows it.
function withVernacular(columns) {
  return columns.includes("vernacular")
    ? columns
    : COLUMN_IDS.filter((id) => id === "vernacular" || columns.includes(id));
}

function initialState() {
  const settings = loadSettings();
  const place = readerLocation(window.location.hash, history.state);
  // An address decides the view; without one, the page opens as it was left.
  const daily = place ? Boolean(place.daily) : settings.view === "daily";
  return {
    ...settings,
    vernacular: place?.lang ? vernacularInLanguage(place.lang, settings.vernacular) : settings.vernacular,
    columns: place?.lang ? withVernacular(settings.columns) : settings.columns,
    // An address that names a language, as the pages of each chapter open the
    // reader, has answered the welcome's question: it does not open.
    welcomed: settings.welcomed || Boolean(place?.lang),
    view: daily ? "daily" : "reader",
    date: place?.daily ? place.date : null,
    option: place?.option ?? null,
    gospel: place?.gospel ?? settings.gospel,
    place: place?.chapter ? { chapter: place.chapter, verse: place.verse } : null,
    // Without an address, the Gospel opens where the reader left off.
    resume: !place && !daily ? loadReadingPlace(settings.gospel) : null,
  };
}

// A word of the Greek text on the page (GreekVerse.jsx).
function wordElement(row, word) {
  return document.querySelector(`#verse-${row.chapter}-${row.verse} [data-word="${word}"]`);
}

// A summary stays where it was clicked, whatever the browser does with the
// page as it unfolds or folds: what is under it moves, and nothing over it.
function keepInPlace({ currentTarget }) {
  const { top } = currentTarget.getBoundingClientRect();
  requestAnimationFrame(() => {
    const moved = currentTarget.getBoundingClientRect().top - top;
    if (Math.abs(moved) >= 1) {
      window.scrollBy({ top: moved, behavior: "instant" });
    }
  });
}

// A link to another site, opened in a new tab so the reader keeps their place.
function ExternalLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function App() {
  const [initial] = useState(initialState);
  const [selectedGospel, setSelectedGospel] = useState(initial.gospel);
  const [selectedVernacular, setSelectedVernacular] = useState(initial.vernacular);
  const [columns, setColumns] = useState(initial.columns);
  const [fontScale, setFontScale] = useState(initial.fontScale);
  const [welcomed, setWelcomed] = useState(initial.welcomed);
  const [target, setTarget] = useState(initial.place?.verse ? initial.place : null);
  // A draft and any error in it. Without a draft the field shows the marked verse.
  const [reference, setReference] = useState(null);
  // "reader": a whole Gospel; "daily": the Gospel of a day.
  const [view, setView] = useState(initial.view);
  // The commentary of the Fathers (the Catena Aurea) beside the verses.
  const [showCatena, setShowCatena] = useState(initial.catena);
  // The verse whose commentary is open: { gospel, index } of its row.
  const [openNote, setOpenNote] = useState(null);
  // The Greek word whose card is open: { gospel, index, word }, its verse's
  // row and its number in the verse.
  const [openWord, setOpenWord] = useState(null);
  // Where the keyboard left the Greek text: { place, index, word }.
  const [wordCursor, setWordCursor] = useState(null);
  // The day whose Gospel is read; null is today.
  const [dailyDate, setDailyDate] = useState(initial.date);
  // Which of the day's Gospels is shown; null is the one the Lectionary puts first.
  const [chosenOption, setChosenOption] = useState(initial.option);
  const guideRef = useRef(null);
  // The reader's width, which decides whether its texts fit side by side.
  const [readerRef, readerWidth] = useWidth();

  const currentVernacular = VERNACULARS.find(
    (vernacular) => vernacular.id === selectedVernacular,
  );
  const ui = UI[currentVernacular.lang];
  const words = LITURGY[currentVernacular.lang];

  const isDaily = view === "daily";
  const today = useToday(() => {
    // Only a reading that follows today changes at midnight.
    if (isDaily && dailyDate === null) {
      setChosenOption(null);
      setTarget(null);
      setOpenNote(null);
    }
  });
  const shownDate = dailyDate ?? today;
  const lectionary = useLectionary(isDaily);
  const day = useMemo(() => (isDaily ? liturgicalDay(shownDate) : null), [isDaily, shownDate]);
  const entry = useMemo(
    () => (day && lectionary.entries ? lectionaryEntry(lectionary.entries, day) : null),
    [day, lectionary.entries],
  );
  // An option saved in the history may no longer be in the Lectionary.
  const optionIndex =
    chosenOption !== null && entry?.options[chosenOption] ? chosenOption : (entry?.main ?? 0);
  const reading = entry?.options[optionIndex] ?? null;

  // The Gospel on the page: the chosen one, or the day's reading.
  const shownGospel = isDaily ? (reading?.gospel ?? null) : selectedGospel;
  const currentGospel = GOSPELS.find((gospel) => gospel.id === (shownGospel ?? selectedGospel));
  const gospelName = ui.gospels[selectedGospel];

  // Only the texts of the visible columns are downloaded. Greek and Latin
  // columns are named after their files; the vernacular column reads the
  // selected translation.
  const textNames = columns.map((id) => (id === "vernacular" ? currentVernacular.id : id));
  const data = useGospelData(shownGospel, textNames);
  // While a newly chosen translation loads, the column keeps the one it had.
  const shownVernacular = data.text(currentVernacular.id)
    ? currentVernacular
    : VERNACULARS.find((vernacular) => data.text(vernacular.id));
  const allTextsShown = Boolean(data.verses) && textNames.every((name) => data.text(name));

  // The language of the opening address is already applied (initialState).
  useEffect(() => {
    const place = parseLocation(window.location.hash);
    if (place?.lang) {
      dropLanguageFromAddress(place);
    }
  }, []);

  useEffect(() => {
    if (reading) {
      rememberDailyReading(shownDate, optionIndex);
    }
  }, [reading, shownDate, optionIndex]);

  useEffect(() => {
    saveSettings({
      gospel: selectedGospel,
      vernacular: selectedVernacular,
      columns,
      fontScale,
      welcomed,
      view,
      catena: showCatena,
    });
  }, [selectedGospel, selectedVernacular, columns, fontScale, welcomed, view, showCatena]);

  const pageTitle = isDaily ? words.title : gospelName.full;
  useEffect(() => {
    document.documentElement.lang = currentVernacular.lang;
    document.title = `${pageTitle} · EUANGELIA`;
  }, [currentVernacular.lang, pageTitle]);

  const rows = useMemo(
    () =>
      (data.verses ?? NO_VERSES).map(([chapter, verse], index) => ({ chapter, verse, index })),
    [data.verses],
  );

  // Each chapter once, in reading order.
  const chapters = useMemo(() => [...new Set(rows.map((row) => row.chapter))], [rows]);
  const { navRef, chipsRef, currentChapter } = useReaderNav(chapters);

  const columnDefs = {
    vernacular: {
      textLang: shownVernacular?.lang,
      textClass: "vernacular-text",
      note: shownVernacular?.note,
      texts: shownVernacular ? data.text(shownVernacular.id) : null,
      dividerLang: currentVernacular.lang,
      divider: (chapter) => `${ui.chapter} ${chapter}`,
    },
    greek: {
      textLang: LANG.greekText,
      textClass: "greek-text",
      texts: data.text("greek"),
      missing: ui.missingGreek,
      dividerLang: LANG.greekCaps,
      divider: (chapter) => `${CHAPTER_LABELS.greek} ${toGreekNumeral(chapter)}`,
    },
    latin: {
      textLang: LANG.latin,
      textClass: "latin-text",
      texts: data.text("latin"),
      dividerLang: LANG.latin,
      divider: (chapter) => `${CHAPTER_LABELS.latin} ${toRomanNumeral(chapter)}`,
    },
  };
  // A column just switched on appears once its text has arrived.
  const visibleColumns = columns
    .map((id) => ({ id, ...ui.columns[id], ...columnDefs[id] }))
    .filter((column) => column.texts);
  // Too narrow for its texts side by side, the reader sets them one under
  // another, verse by verse (App.css).
  const stacked =
    readerWidth !== null && !fitsSideBySide(readerWidth, visibleColumns.length, fontScale);
  const { dailyHeadingRef, ...position } = useReadingPosition({
    navRef,
    initial,
    gospel: selectedGospel,
    isDaily,
    allTextsShown,
    // On phones, switching the commentary on or off also changes the width
    // of the text. The margin makes room for the asterisks.
    layout: `${readerWidth} ${fontScale} ${showCatena} ${visibleColumns.map((column) => column.id).join()}`,
    text: isDaily ? `daily ${shownDate} ${chosenOption}` : `reader ${selectedGospel}`,
  });

  // An address edited by hand, or back/forward between shared links, or a
  // link on the page ("Read it in context").
  const onHashChange = useEffectEvent(() => {
    const place = readerLocation(window.location.hash, history.state);
    if (!place) {
      return;
    }
    if (place.lang) {
      setSelectedVernacular((current) => vernacularInLanguage(place.lang, current));
      setColumns(withVernacular);
      dropLanguageFromAddress(place);
    }
    position.followAddress(place);
    setOpenWord(null);
    if (place.daily) {
      setView("daily");
      setDailyDate(place.date);
      setChosenOption(place.option ?? null);
      setTarget(null);
      return;
    }
    setView("reader");
    setSelectedGospel(place.gospel);
    setTarget(place.verse ? { chapter: place.chapter, verse: place.verse } : null);
    setReference(null);
  });
  useEffect(() => {
    const listener = () => onHashChange();
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);

  // The Gospel's name at the head of the text, in the languages of the columns
  // shown: the translation's in red, then the Greek and the Latin under it.
  // Without the translation's column, its name stays for screen readers.
  const shownIds = new Set(visibleColumns.map((column) => column.id));
  const gospelSubtitle = [
    shownIds.has("greek") && { lang: LANG.greekCaps, text: currentGospel.heading },
    shownIds.has("latin") && { lang: LANG.latin, text: currentGospel.subheading },
  ].filter(Boolean);
  const gospelHeading = (
    <header className="gospel-heading">
      <h2 className={shownIds.has("vernacular") ? "gospel-title" : "visually-hidden"}>{gospelName.full}</h2>
      {gospelSubtitle.length > 0 && (
        <p className="gospel-subtitle">
          {gospelSubtitle.map((part, i) => (
            <Fragment key={part.lang}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <span lang={part.lang}>{part.text}</span>
            </Fragment>
          ))}
        </p>
      )}
    </header>
  );

  // The day's reading: its verses, and its announcement in each column's language.
  const dailyRows = useMemo(
    () => (reading ? rows.filter((row) => inSegments(row, reading.segments)) : NO_VERSES),
    [rows, reading],
  );
  const pericopeHeading = reading
    ? visibleColumns.map((column) => {
        const columnWords = column.id === "vernacular" ? words : COLUMN_WORDS[column.textLang];
        return {
          lang: column.textLang,
          title: columnWords.incipit[reading.gospel],
          reference: `${columnWords.books[reading.gospel]} ${columnWords.reference(reading.ref)}`,
        };
      })
    : null;

  // The Catena's words on the shown verses, each under the first verse of its
  // passage that is on the page (a day's reading may begin within a passage).
  const catenaLang = catenaLanguage(currentVernacular.lang);
  const catena = useCatena(shownGospel, showCatena, catenaLang);
  const shownRows = isDaily ? dailyRows : rows;
  const notesByRow = useMemo(() => {
    if (!catena || !data.verses) {
      return null;
    }
    const position = new Map(data.verses.map(([c, v], index) => [`${c}:${v}`, index]));
    const shown = new Set(shownRows.map((row) => row.index));
    const byRow = new Map();
    for (const [father, c1, v1, c2, v2, cite, paragraphs] of catena.comments) {
      const first = position.get(`${c1}:${v1}`);
      const last = position.get(`${c2}:${v2}`);
      for (let index = first; index <= last; index += 1) {
        if (shown.has(index)) {
          const comment = {
            father: catena.fathers[father],
            start: [c1, v1],
            end: [c2, v2],
            cite,
            paragraphs,
          };
          byRow.set(index, [...(byRow.get(index) ?? []), comment]);
          break;
        }
      }
    }
    return byRow;
  }, [catena, data.verses, shownRows]);

  // Closes a verse's commentary and goes back to the verse: the focus on its
  // marker, so the keyboard and screen readers go on from there, and the
  // verse in view if the reader had read on below it (or it lies under the
  // sticky nav or column headers).
  function closeNote(row) {
    flushSync(() => setOpenNote(null));
    position.focusNoteMarker(row);
  }

  // Escape closes the commentary open, as its buttons do; but not from a
  // window opened over the page (the guide), which Escape closes first.
  const onEscape = useEffectEvent((event) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.target.closest?.("dialog")) {
      return;
    }
    const row = shownRows.find((shown) => shown.index === openNote.index);
    if (row) {
      closeNote(row);
    }
  });
  const noteIsOpen = openNote?.gospel === shownGospel;
  useEffect(() => {
    if (!noteIsOpen) {
      return;
    }
    const listener = (event) => onEscape(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [noteIsOpen]);

  // "Mt 5, 14-16" in the interface language.
  function passageReference(start, end, gospel = shownGospel) {
    const [c1, v1] = start;
    const [c2, v2] = end;
    const ref =
      c1 !== c2 ? `${c1}:${v1}-${c2}:${v2}` : v1 !== v2 ? `${c1}:${v1}-${v2}` : `${c1}:${v1}`;
    return `${words.books[gospel]} ${words.reference(ref)}`;
  }

  const notes = notesByRow && {
    label: (row) =>
      notesByRow.has(row.index)
        ? ui.catena.open(passageReference([row.chapter, row.verse], [row.chapter, row.verse]))
        : null,
    open: openNote?.gospel === shownGospel ? openNote.index : null,
    onToggle: (row) =>
      setOpenNote((open) =>
        open?.gospel === shownGospel && open.index === row.index
          ? null
          : { gospel: shownGospel, index: row.index },
      ),
    render: (row) => (
      <CommentaryPanel
        lang={currentVernacular.lang}
        textLang={catenaLang}
        comments={notesByRow.get(row.index)}
        reference={passageReference}
        words={ui.catena}
        onClose={() => closeNote(row)}
      />
    ),
  };

  // The cards of the Greek words. The Tab key enters the Greek at the verse
  // marked, or else the first; the arrows go from word to word and from verse
  // to verse. Marking another verse, or opening another text, starts anew.
  const greekTexts = shownIds.has("greek") ? columnDefs.greek.texts : null;
  const greekRows = greekTexts ? shownRows.filter((row) => greekTexts[row.index]) : NO_VERSES;
  const shownWord =
    openWord?.gospel === shownGospel ? greekRows.find((row) => row.index === openWord.index) : undefined;
  const wordData = useWordData(
    shownGospel,
    currentVernacular.lang,
    shownWord ? `${openWord.index} ${openWord.word}` : null,
  );
  const cursorPlace = [view, shownGospel, isDaily && shownDate, optionIndex, target?.chapter, target?.verse].join();
  function firstWord() {
    const marked = target
      ? greekRows.find(
          (row) =>
            row.chapter > target.chapter || (row.chapter === target.chapter && row.verse >= target.verse),
        )
      : undefined;
    const row = marked ?? greekRows[0];
    return row ? { index: row.index, word: 0 } : null;
  }

  function toggleWord(row, word) {
    // A click that ends a text selection is not a request to open a card.
    if (window.getSelection()?.toString()) {
      return;
    }
    setWordCursor({ place: cursorPlace, index: row.index, word });
    setOpenWord((open) =>
      open?.gospel === shownGospel && open.index === row.index && open.word === word
        ? null
        : { gospel: shownGospel, index: row.index, word },
    );
  }

  function moveWord(event, row, word) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const last = (verse) => greekTexts[verse.index].split(" ").length - 1;
    const i = greekRows.indexOf(row);
    const before = greekRows[i - 1];
    const after = greekRows[i + 1];
    let next = null;
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        toggleWord(row, word);
        return;
      case "ArrowRight":
        next = word < last(row) ? [row, word + 1] : after && [after, 0];
        break;
      case "ArrowLeft":
        next = word > 0 ? [row, word - 1] : before && [before, last(before)];
        break;
      case "ArrowDown":
        next = after && [after, Math.min(word, last(after))];
        break;
      case "ArrowUp":
        next = before && [before, Math.min(word, last(before))];
        break;
      case "Home":
        next = [row, 0];
        break;
      case "End":
        next = [row, last(row)];
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next) {
      flushSync(() => setWordCursor({ place: cursorPlace, index: next[0].index, word: next[1] }));
      wordElement(next[0], next[1])?.focus();
    }
  }

  const wordCards = greekTexts && {
    cursor: wordCursor?.place === cursorPlace ? wordCursor : firstWord(),
    open: shownWord ? openWord : null,
    onOpen: toggleWord,
    onKey: moveWord,
  };

  const loadError = data.error || (isDaily && lectionary.error);
  const isLoading =
    !loadError &&
    (visibleColumns.length === 0 || (isDaily && (!reading || dailyRows.length === 0)));

  function goTo(chapter, verse = null) {
    if (!position.goTo(chapter, verse)) {
      return false;
    }
    setTarget(verse ? { chapter, verse } : null);
    setReference(null);
    writeLocation(selectedGospel, chapter, verse);
    return true;
  }

  function selectGospel(id) {
    if (id === selectedGospel && !isDaily) {
      return;
    }
    setView("reader");
    setSelectedGospel(id);
    setTarget(null);
    setReference(null);
    writeLocation(id);
    position.startGospel();
  }

  function selectVernacular(id) {
    setSelectedVernacular(id);
    setColumns(withVernacular);
    // Keep what the reader typed, but clear any message in the old language.
    setReference((current) => current?.error ? { draft: current.draft } : current);
  }

  function toggleColumn(id) {
    setColumns((shown) =>
      shown.includes(id)
        ? shown.filter((column) => column !== id)
        : COLUMN_IDS.filter((column) => column === id || shown.includes(column)),
    );
  }

  // The Gospel of a day; null is today.
  function openDay(date) {
    const next = date === today ? null : date;
    setView("daily");
    setDailyDate(next);
    setChosenOption(null);
    setTarget(null);
    writeDailyLocation(next);
    position.startDay();
  }

  function toggleVerse(verse) {
    // A click that ends a text selection is not a request to highlight; nor
    // one that closes the card of a word (WordCard.jsx).
    if (window.getSelection()?.toString() || shownWord) {
      return;
    }
    const isTarget = target?.chapter === verse.chapter && target?.verse === verse.verse;
    setTarget(isTarget ? null : { chapter: verse.chapter, verse: verse.verse });
    setReference(null);
    // The address of the day's Gospel names the day, not a verse.
    if (!isDaily) {
      position.cancelJump();
      writeLocation(selectedGospel, verse.chapter, isTarget ? null : verse.verse);
    }
  }

  function changeFontScale(step) {
    setFontScale((scale) => {
      const index = FONT_SCALES.indexOf(scale);
      return FONT_SCALES[Math.min(FONT_SCALES.length - 1, Math.max(0, index + step))];
    });
  }

  function openGuide() {
    setWelcomed(true);
    guideRef.current?.showModal();
  }

  const readingOptions = {
    columns,
    showCatena,
    onToggleColumn: toggleColumn,
    onToggleCatena() {
      setShowCatena((shown) => !shown);
      setOpenNote(null);
    },
  };

  return (
    <div className="app-shell" style={{ "--reader-font-scale": fontScale }}>
      <ReaderHeader
        selectedGospel={isDaily ? null : selectedGospel}
        currentVernacular={currentVernacular}
        fontScale={fontScale}
        readingOptions={readingOptions}
        onToday={() => openDay(today)}
        onSelectGospel={selectGospel}
        onSelectVernacular={selectVernacular}
        onChangeFontScale={changeFontScale}
        onGuide={openGuide}
      />

      {!welcomed && (
        <WelcomeDialog
          current={selectedVernacular}
          onChoose={selectVernacular}
          onClose={() => setWelcomed(true)}
        />
      )}

      <nav ref={navRef} className="reader-nav" aria-label={pageTitle}>
        {isDaily ? (
          <DailyNav lang={currentVernacular.lang} date={shownDate} today={today} onGoTo={openDay} />
        ) : (
          <GospelNav
            ui={ui}
            gospel={currentGospel}
            chapters={chapters}
            currentChapter={currentChapter}
            chipsRef={chipsRef}
            target={target}
            reference={reference}
            onEdit={setReference}
            onGoTo={goTo}
          />
        )}

        <div className="reader-nav-row reader-tools">
          <ReadingToggles ui={ui} {...readingOptions} />
        </div>
      </nav>

      <main
        ref={readerRef}
        data-catena={showCatena ? "" : undefined}
        className={`reader ${visibleColumns.length > 1 ? "is-multi" : "is-single"}${stacked ? " is-stacked" : ""}${isDaily ? "" : " is-gospel"}`}
      >
        {loadError ? (
          <p className="status-message">{ui.loadError}</p>
        ) : isLoading ? (
          <p className="status-message is-loading">{ui.loading}</p>
        ) : isDaily ? (
          <>
            <div ref={dailyHeadingRef} className="daily-heading-anchor">
              <DailyHeading
                lang={currentVernacular.lang}
                day={day}
                entry={entry}
                chosen={optionIndex}
                onChoose={(index) => {
                  setChosenOption(index);
                  setTarget(null);
                }}
                contextHref={`#${reading.gospel}/${dailyRows[0].chapter}/${dailyRows[0].verse}`}
              />
            </div>
            <ParallelReader
              rows={dailyRows}
              columns={visibleColumns}
              target={target}
              onToggleVerse={toggleVerse}
              missing={ui.missing}
              heading={pericopeHeading}
              notes={notes}
              words={wordCards}
            />
          </>
        ) : (
          <ParallelReader
            rows={rows}
            columns={visibleColumns}
            target={target}
            onToggleVerse={toggleVerse}
            missing={ui.missing}
            title={gospelHeading}
            notes={notes}
            words={wordCards}
          />
        )}
      </main>

      {shownWord && (
        <WordCard
          key={`${shownGospel} ${openWord.index} ${openWord.word}`}
          row={{ ...shownWord, gospel: shownGospel }}
          word={openWord.word}
          text={greekTexts[openWord.index].split(" ")[openWord.word]}
          reference={passageReference(
            [shownWord.chapter, shownWord.verse],
            [shownWord.chapter, shownWord.verse],
          )}
          referenceTo={(gospel, ...verse) => passageReference(verse, verse, gospel)}
          lang={currentVernacular.lang}
          data={wordData.data}
          error={wordData.error}
          words={ui.word}
          coveredTop={position.coveredTop}
          onClose={(back) => {
            setOpenWord(null);
            if (back) {
              wordElement(shownWord, openWord.word)?.focus({ preventScroll: true });
            }
          }}
        />
      )}

      <ScrollArrows words={ui.scroll} />
      <PageScrollbar />

      {/* The maker's mark and name first, then the sources and licenses
          folded away under a summary that opens them, and last the version,
          which links to the source code, with the day of its last revision. */}
      <footer className="credits">
        {/* A click on the emblem unfolds the words its letters stand for. */}
        <details className="emblem">
          <summary onClick={keepInPlace}>
            <img src={ldvm} alt="L.D.V.M." lang={LANG.latin} width="150" height="20" />
          </summary>
          <div className="emblem-words">
            <p className="emblem-latin" lang={LANG.latin}>
              Laus Deo, Virginique Matri.
            </p>
            <p>{ui.laus}</p>
          </div>
        </details>
        <img className="colophon" src={sello} alt="JB" width="64" height="64" />
        <p className="maker-name">{AUTHOR}</p>
        {/* The address in full, so a reader without a mail program can copy it. */}
        <p className="contact">
          <a href={`mailto:${CONTACT_EMAIL}`} title={ui.credits.contact}>
            {CONTACT_EMAIL}
          </a>
          {"\u00a0· "}
          <ExternalLink href="https://www.instagram.com/euangelia_org/">Instagram</ExternalLink>
        </p>
        {/* The static page of the Gospel being read, in the language of the
            interface: its chapters, readable without script. */}
        <p className="chapter-pages">
          <a href={gospelPagePath(currentVernacular.lang, currentGospel.id)}>{ui.credits.chapterIndex}</a>
        </p>
        <details className="sources-fold">
          <summary>{ui.credits.sources}</summary>
          {/* One row per text: what it is, then its edition and terms. The
              translations follow the order of the language buttons. */}
          <dl className="sources">
            <div>
              <dt>{ui.credits.greek}</dt>
              <dd>
                <ExternalLink href="https://github.com/Faithlife/SBLGNT">SBL Greek New Testament</ExternalLink>, ©
                2010 Society of Biblical Literature {ui.credits.and} Logos Bible Software,{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>
                {ui.credits.semicolon}
                {ui.credits.greekNote}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.latin}</dt>
              <dd>
                <ExternalLink href="https://github.com/BibleGet-I-O/Clementine-Vulgate">
                  Clementine Vulgate Project
                </ExternalLink>
                , {ui.credits.publicDomain}
                {ui.credits.semicolon}
                {ui.credits.latinNote}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.spanish}</dt>
              <dd>
                <ExternalLink href="https://es.wikisource.org/wiki/La_Sagrada_Biblia_(XIII)">
                  Torres Amat, 1836
                </ExternalLink>
                , {ui.credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.german}</dt>
              <dd>
                <ExternalLink href="https://k-bibel.de/ARN/Matth%C3%A4us1">Allioli-Arndt, 1914</ExternalLink>,{" "}
                {ui.credits.publicDomain}
                {ui.credits.semicolon}
                {ui.credits.arndtDigitalText}{" "}
                <ExternalLink href="https://k-bibel.de">K-Bibel.de</ExternalLink>
              </dd>
            </div>
            <div>
              <dt>{ui.credits.english}</dt>
              <dd>
                <ExternalLink href="https://ebible.org/find/details.php?id=engDRA">Douay-Rheims, 1899</ExternalLink>,{" "}
                {ui.credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.french}</dt>
              <dd>
                <ExternalLink href="https://fr.wikisource.org/wiki/Bible_Crampon_1923">Bible Crampon, 1923</ExternalLink>
                , {ui.credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.italian}</dt>
              <dd>
                <ExternalLink href="https://parolaviva.art/bibbia">Bibbia Martini, 1769–1781</ExternalLink>,{" "}
                {ui.credits.publicDomain}
                {ui.credits.semicolon}
                {ui.credits.digitalText}{" "}
                <ExternalLink href="https://parolaviva.art/opendata">Parola Viva</ExternalLink> (Giovanni Novelli),{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>
              </dd>
            </div>
            <div>
              <dt>{ui.credits.polish}</dt>
              <dd>
                <ExternalLink href="https://pl.wikisource.org/wiki/Biblia_Wujka_(1923)">Biblia Wujka, 1923</ExternalLink>
                , {ui.credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.commentary}</dt>
              <dd>
                <ExternalLink href="https://github.com/HistoricalChristianFaith/Writings-Database">
                  Catena Aurea, Oxford 1841–1845
                </ExternalLink>
                , {ui.credits.publicDomain}
                {ui.credits.semicolon}
                {ui.credits.digitalText} HistoricalChristianFaith {ui.credits.and}{" "}
                <ExternalLink href="https://ccel.org/ccel/aquinas/catena1">CCEL</ExternalLink>
                {ui.credits.semicolon}
                {/* The only place that says how the Spanish version was made. */}
                {ui.credits.catenaSpanish}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.dictionary}</dt>
              <dd>
                <ExternalLink href="https://github.com/ubsicap/ubs-open-license/tree/HEAD/dictionaries/greek">
                  UBS Dictionary of the Greek New Testament
                </ExternalLink>
                , © 2023 United Bible Societies,{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</ExternalLink>
                {ui.credits.semicolon}
                {ui.credits.dictionaryNote}
              </dd>
            </div>
            <div>
              <dt>{ui.credits.parsing}</dt>
              <dd>
                <ExternalLink href="https://github.com/Clear-Bible/macula-greek">
                  MACULA Greek Linguistic Datasets
                </ExternalLink>
                , © 2022–2024 Biblica, Inc.,{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>
                {ui.credits.semicolon}
                {ui.credits.parsingNote}
              </dd>
            </div>
            <div>
              <dt>{ui.imitatio}</dt>
              <dd>
                <ExternalLink href="https://la.wikisource.org/wiki/De_imitatione_Christi">
                  De imitatione Christi
                </ExternalLink>
                , {ui.credits.publicDomain}
              </dd>
            </div>
          </dl>
          <p className="notices">
            <ExternalLink href={`${import.meta.env.BASE_URL}THIRD-PARTY-NOTICES.txt`}>
              {ui.credits.notices}
            </ExternalLink>
          </p>
        </details>
        <p className="version">
          <ExternalLink href="https://github.com/bravojuandb/euangelia">Euangelia {version}</ExternalLink>
          {"\u00a0· "}
          {ui.credits.lastRevision}{" "}
          <time dateTime={__LAST_REVISION__}>
            {longDate(currentVernacular.lang, __LAST_REVISION__, "long")}
          </time>
        </p>
      </footer>

      <dialog
        ref={guideRef}
        className="guide"
        aria-labelledby="guide-title"
        onClick={(event) => {
          // A click on the backdrop lands on the <dialog> itself.
          if (event.target === guideRef.current) {
            guideRef.current.close();
          }
        }}
      >
        <div className="guide-body">
          <h2 id="guide-title">{ui.guideTitle}</h2>
          <ul>
            {ui.guideItems.map((item, i) => (
              <li key={item}>
                {item}
                {/* The last point is the Catena's: what it is, folded under it. */}
                {i === ui.guideItems.length - 1 && (
                  <details className="guide-fold">
                    <summary>{ui.guideCatena.summary}</summary>
                    <p>{ui.guideCatena.text}</p>
                  </details>
                )}
              </li>
            ))}
            <li>{ui.about[currentVernacular.id]}</li>
          </ul>
          <form method="dialog">
            <button type="submit" className="text-button">
              {ui.close}
            </button>
          </form>
        </div>
      </dialog>
    </div>
  );
}

export default App;
