import { Fragment, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { version } from "../package.json";
import "./App.css";
import ldvm from "./assets/ldvm.webp";
import sello from "./assets/sello.webp";
import {
  AUTHOR,
  CHAPTER_LABELS,
  COLUMN_IDS,
  CONTACT_EMAIL,
  FONT_SCALES,
  GOSPELS,
  LANG,
  VERNACULAR_LANGUAGES,
  VERNACULARS,
  catenaLanguage,
  gospelPagePath,
} from "./config.js";
import { CommentaryPanel } from "./Commentary.jsx";
import { DailyHeading, DailyNav } from "./DailyGospel.jsx";
import IMITATIO from "./imitatio.json";
import { useCatena, useGospelData, useLectionary } from "./data.js";
import ParallelReader from "./ParallelReader.jsx";
import { ScrollArrows } from "./ScrollArrows.jsx";
import { useReaderNav } from "./useReaderNav.js";
import { useReadingPosition } from "./useReadingPosition.js";
import { useToday } from "./useToday.js";
import { useWidth } from "./useWidth.js";
import { WelcomeDialog } from "./WelcomeDialog.jsx";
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
import { parseReference, toGreekNumeral, toRomanNumeral } from "./text.js";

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
  // A sentence of the Imitation of Christ under the title, new on each visit.
  const [motto] = useState(() => IMITATIO[Math.floor(Math.random() * IMITATIO.length)]);
  const [selectedGospel, setSelectedGospel] = useState(initial.gospel);
  const [selectedVernacular, setSelectedVernacular] = useState(initial.vernacular);
  const [columns, setColumns] = useState(initial.columns);
  const [fontScale, setFontScale] = useState(initial.fontScale);
  const [welcomed, setWelcomed] = useState(initial.welcomed);
  const [target, setTarget] = useState(initial.place?.verse ? initial.place : null);
  // What the reader is typing in the reference field; null when not typing,
  // and the field shows the verse marked.
  const [referenceDraft, setReferenceDraft] = useState(null);
  // A click into the reference field: its mouseup must not undo the
  // selection made on focus.
  const keepSelectionRef = useRef(false);
  const [referenceError, setReferenceError] = useState("");
  // "reader": a whole Gospel; "daily": the Gospel of a day.
  const [view, setView] = useState(initial.view);
  // The commentary of the Fathers (the Catena Aurea) beside the verses.
  const [showCatena, setShowCatena] = useState(initial.catena);
  // The verse whose commentary is open: { gospel, index } of its row.
  const [openNote, setOpenNote] = useState(null);
  // The day whose Gospel is read; null is today.
  const [dailyDate, setDailyDate] = useState(initial.date);
  // Which of the day's Gospels is shown; null is the one the Lectionary puts first.
  const [chosenOption, setChosenOption] = useState(initial.option);
  const guideRef = useRef(null);
  const settingsSheetRef = useRef(null);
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
    setReferenceDraft(null);
    setReferenceError("");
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
  function passageReference(start, end) {
    const [c1, v1] = start;
    const [c2, v2] = end;
    const ref =
      c1 !== c2 ? `${c1}:${v1}-${c2}:${v2}` : v1 !== v2 ? `${c1}:${v1}-${v2}` : `${c1}:${v1}`;
    return `${words.books[shownGospel]} ${words.reference(ref)}`;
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

  const loadError = data.error || (isDaily && lectionary.error);
  const isLoading =
    !loadError &&
    (visibleColumns.length === 0 || (isDaily && (!reading || dailyRows.length === 0)));

  // The reference field shows the verse marked, by a click or by a jump to
  // it, so the reader sees where it is and can come back to it ("Go");
  // empty, with its example, when no verse is. What the reader types stays
  // until they go to it or mark another verse.
  const reference =
    referenceDraft ?? (target ? ui.fieldReference(target.chapter, target.verse) : "");
  // A verse of the Gospel being read, as an example of what to type.
  const referenceExample = ui.fieldReference(...currentGospel.example);

  function goTo(chapter, verse = null) {
    if (!position.goTo(chapter, verse)) {
      return false;
    }
    setTarget(verse ? { chapter, verse } : null);
    setReferenceDraft(null);
    setReferenceError("");
    writeLocation(selectedGospel, chapter, verse);
    return true;
  }

  function handleReferenceSubmit(event) {
    event.preventDefault();
    const text = reference.trim();
    if (!text) {
      return;
    }
    const parsed = parseReference(text);
    if (!parsed) {
      setReferenceError(ui.badReference(referenceExample));
    } else if (!goTo(parsed.chapter, parsed.verse)) {
      setReferenceError(ui.notFound(gospelName.short, text));
    }
  }

  function selectGospel(id) {
    if (id === selectedGospel && !isDaily) {
      return;
    }
    setView("reader");
    setSelectedGospel(id);
    setTarget(null);
    setReferenceDraft(null);
    setReferenceError("");
    writeLocation(id);
    position.startGospel();
  }

  function selectVernacular(id) {
    setSelectedVernacular(id);
    setColumns(withVernacular);
    setReferenceError("");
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
    // A click that ends a text selection is not a request to highlight.
    if (window.getSelection()?.toString()) {
      return;
    }
    const isTarget = target?.chapter === verse.chapter && target?.verse === verse.verse;
    setTarget(isTarget ? null : { chapter: verse.chapter, verse: verse.verse });
    setReferenceDraft(null);
    setReferenceError("");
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

  const fontIndex = FONT_SCALES.indexOf(fontScale);

  // The columns and the commentary: a row of the nav on wide screens, a
  // sheet on phones. `prefix` keeps the ids of the two copies apart.
  function readingToggles(prefix, labelClass) {
    return (
      <>
        <span id={`${prefix}columns-label`} className={labelClass}>
          {ui.columnsGroup}
        </span>
        <div
          className="segmented column-toggles"
          role="group"
          aria-labelledby={`${prefix}columns-label`}
        >
          {COLUMN_IDS.map((id) => {
            const shown = columns.includes(id);
            return (
              <button
                key={id}
                type="button"
                className="segment"
                aria-pressed={shown}
                disabled={shown && columns.length === 1}
                onClick={() => toggleColumn(id)}
              >
                {ui.columns[id].label}
              </button>
            );
          })}
        </div>

        {/* One entry for the commentary, named by the work it draws on. */}
        <div className="segmented column-toggles commentary-toggle">
          <button
            type="button"
            className="segment"
            aria-pressed={showCatena}
            title={ui.catena.title}
            onClick={() => {
              setShowCatena((shown) => !shown);
              setOpenNote(null);
            }}
          >
            <span lang={LANG.latin}>Catena Aurea</span>
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="app-shell" style={{ "--reader-font-scale": fontScale }}>
      <header className="masthead">
        <h1>Euangelia</h1>
        {/* The Latin gives way to a translation on hover, or on a tap or
            keyboard focus, where there is no pointer to hover with. */}
        <figure className="motto" tabIndex={0}>
          <blockquote>
            <span className="motto-latin" lang={LANG.latin}>
              {motto.text}
            </span>
            <span className="motto-translation" lang={currentVernacular.lang}>
              {motto[currentVernacular.lang]}
            </span>
          </blockquote>
          <figcaption>
            <cite>{ui.imitatio}</cite>, {toRomanNumeral(motto.ref[0])}, {motto.ref[1]}, {motto.ref[2]}
          </figcaption>
        </figure>

        <div className="settings">
          {/* Named on wide screens, like the rows of chapters and columns under it. */}
          <span className="nav-label settings-label" aria-hidden="true">
            {ui.textRow}
          </span>
          <div className="setting setting-daily">
            <span id="daily-label" className="setting-label">
              {words.title}
            </span>
            <div className="segmented" role="group" aria-labelledby="daily-label">
              <button
                type="button"
                className="segment"
                aria-pressed={isDaily}
                title={words.title}
                onClick={() => openDay(today)}
              >
                {words.today}
              </button>
            </div>
          </div>

          <div className="setting setting-gospels">
            <span id="gospel-label" className="setting-label">
              {ui.gospelGroup}
            </span>
            <div className="segmented" role="group" aria-labelledby="gospel-label">
              {GOSPELS.map((gospel) => (
                <button
                  key={gospel.id}
                  type="button"
                  className="segment"
                  aria-pressed={!isDaily && selectedGospel === gospel.id}
                  onClick={() => selectGospel(gospel.id)}
                >
                  {ui.gospels[gospel.id].short}
                </button>
              ))}
            </div>
          </div>

          <div className="setting setting-vernacular">
            <span id="language-label" className="setting-label">
              {ui.languageGroup}
            </span>
            <div className="segmented" role="group" aria-labelledby="language-label">
              {VERNACULAR_LANGUAGES.map(({ lang, label, translations }) => {
                if (translations.length === 1) {
                  const [vernacular] = translations;
                  return (
                    <button
                      key={lang}
                      type="button"
                      className="segment"
                      lang={lang}
                      aria-pressed={selectedVernacular === vernacular.id}
                      onClick={() => selectVernacular(vernacular.id)}
                    >
                      {label}
                    </button>
                  );
                }
                // While another language is chosen the menu shows no choice,
                // so that picking any translation counts as a change.
                const isCurrent = currentVernacular.lang === lang;
                return (
                  <label
                    key={lang}
                    className={`segment segment-menu${isCurrent ? " is-current" : ""}`}
                    lang={lang}
                  >
                    <span>
                      {label}
                      <span className="segment-arrow" aria-hidden="true">
                        ▾
                      </span>
                    </span>
                    {isCurrent && (
                      <span className="segment-edition">{currentVernacular.edition}</span>
                    )}
                    <select
                      aria-label={label}
                      value={isCurrent ? currentVernacular.id : ""}
                      onChange={(event) => selectVernacular(event.target.value)}
                    >
                      {!isCurrent && <option value="" disabled hidden />}
                      {translations.map((vernacular) => (
                        <option key={vernacular.id} value={vernacular.id}>
                          {vernacular.note}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Text size and the reading guide: tools, with no label of their own. */}
          <div className="setting setting-tools">
            <div className="segmented text-size" role="group" aria-label={ui.textSize}>
              <button
                type="button"
                className="segment"
                aria-label={ui.smaller}
                title={ui.smaller}
                disabled={fontIndex <= 0}
                onClick={() => changeFontScale(-1)}
              >
                A−
              </button>
              <button
                type="button"
                className="segment"
                aria-label={ui.larger}
                title={ui.larger}
                disabled={fontIndex >= FONT_SCALES.length - 1}
                onClick={() => changeFontScale(1)}
              >
                A+
              </button>
              <button
                type="button"
                className="segment guide-button"
                aria-label={ui.guide}
                title={ui.guide}
                onClick={openGuide}
              >
                ?
              </button>
            </div>
          </div>

          {/* Phones: the translation as a menu; the reading options and the
              settings open as sheets from the foot of the screen. */}
          <div className="mobile-bar">
            <label className="visually-hidden" htmlFor="vernacular-select">
              {ui.languageGroup}
            </label>
            <span className="mobile-select">
              <select
                id="vernacular-select"
                value={selectedVernacular}
                onChange={(event) => selectVernacular(event.target.value)}
              >
                {VERNACULAR_LANGUAGES.flatMap(({ label, translations }) =>
                  translations.map((vernacular) => (
                    <option key={vernacular.id} value={vernacular.id} lang={vernacular.lang}>
                      {translations.length > 1 ? `${label} · ${vernacular.edition}` : label}
                    </option>
                  )),
                )}
              </select>
            </span>
            <button type="button" className="segment sheet-button" popoverTarget="reading-sheet">
              {ui.readingOptions}
            </button>
            <button
              type="button"
              className="segment sheet-button"
              popoverTarget="settings-sheet"
              aria-label={ui.settings}
              title={ui.settings}
            >
              Aa
            </button>
          </div>
        </div>
      </header>

      <div
        id="reading-sheet"
        className="sheet"
        popover="auto"
        role="dialog"
        aria-labelledby="reading-sheet-title"
      >
        <p id="reading-sheet-title" className="sheet-title">
          {ui.readingOptions}
        </p>
        {readingToggles("sheet-", "sheet-label")}
        <button
          type="button"
          className="text-button sheet-close"
          popoverTarget="reading-sheet"
          popoverTargetAction="hide"
        >
          {ui.close}
        </button>
      </div>

      <div
        ref={settingsSheetRef}
        id="settings-sheet"
        className="sheet"
        popover="auto"
        role="dialog"
        aria-labelledby="settings-sheet-title"
      >
        <p id="settings-sheet-title" className="sheet-title">
          {ui.settings}
        </p>
        <span id="sheet-text-size-label" className="sheet-label">
          {ui.textSize}
        </span>
        <div className="segmented" role="group" aria-labelledby="sheet-text-size-label">
          <button
            type="button"
            className="segment"
            aria-label={ui.smaller}
            disabled={fontIndex <= 0}
            onClick={() => changeFontScale(-1)}
          >
            A−
          </button>
          <button
            type="button"
            className="segment"
            aria-label={ui.larger}
            disabled={fontIndex >= FONT_SCALES.length - 1}
            onClick={() => changeFontScale(1)}
          >
            A+
          </button>
        </div>
        <button
          type="button"
          className="text-button sheet-guide"
          onClick={() => {
            settingsSheetRef.current?.hidePopover();
            openGuide();
          }}
        >
          {ui.guide}
        </button>
        <button
          type="button"
          className="text-button sheet-close"
          popoverTarget="settings-sheet"
          popoverTargetAction="hide"
        >
          {ui.close}
        </button>
      </div>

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
                  onClick={() => goTo(chapter)}
                >
                  {chapter}
                </button>
              ))}
            </div>

            <form className="reference-form" role="search" onSubmit={handleReferenceSubmit}>
              <label className="visually-hidden" htmlFor="reference">
                {ui.referenceLabel(referenceExample)}
              </label>
              <input
                id="reference"
                className="reference-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder={referenceExample}
                value={reference}
                aria-invalid={Boolean(referenceError)}
                aria-describedby="reference-error"
                onChange={(event) => {
                  setReferenceDraft(event.target.value);
                  setReferenceError("");
                }}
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
                {referenceError}
              </p>
            </form>
          </div>
        )}

        <div className="reader-nav-row reader-tools">
          {readingToggles("", "nav-label")}
        </div>
      </nav>

      <main
        ref={readerRef}
        data-catena={showCatena ? "" : undefined}
        className={`reader ${visibleColumns.length > 1 ? "is-multi" : "is-single"}${stacked ? " is-stacked" : ""}`}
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
          />
        )}
      </main>

      <ScrollArrows words={ui.scroll} />

      {/* The maker's mark and name first, then the version, which links to
          the source code, and the sources and licenses folded away under a
          summary that opens them. */}
      <footer className="credits">
        {/* Laus Deo Virginique Matri: praise to God and to the Virgin Mother. */}
        <img className="emblem" src={ldvm} alt="L.D.V.M" lang={LANG.latin} width="150" height="20" />
        <img className="colophon" src={sello} alt="JB" width="64" height="64" />
        <p className="maker-name">{AUTHOR}</p>
        {/* The address in full, so a reader without a mail program can copy it. */}
        <p className="contact">
          <a href={`mailto:${CONTACT_EMAIL}`} title={ui.credits.contact}>
            {CONTACT_EMAIL}
          </a>
        </p>
        <p className="social">
          <ExternalLink href="https://www.instagram.com/euangelia_org/">Instagram · @euangelia_org</ExternalLink>
        </p>
        {/* The static page of the Gospel being read, in the language of the
            interface: its chapters, readable without script. */}
        <p className="chapter-pages">
          <a href={gospelPagePath(currentVernacular.lang, currentGospel.id)}>{ui.credits.chapterIndex}</a>
        </p>
        <p className="version">
          <ExternalLink href="https://github.com/bravojuandb/euangelia">Euangelia {version}</ExternalLink>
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
        <p className="revision">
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
