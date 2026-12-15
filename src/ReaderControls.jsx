import { useRef, useState } from "react";
import { COLUMN_IDS, FONT_SCALES, GOSPELS, LANG, VERNACULAR_LANGUAGES } from "./config.js";
import { UI } from "./i18n.js";
import IMITATIO from "./imitatio.json";
import { LITURGY } from "./liturgyText.js";
import { toRomanNumeral } from "./text.js";

// The same choices appear in the navigation and in a sheet on phones.
// Each group has its own label, even when only one copy is visible.
export function ReadingToggles({ ui, columns, showCatena, onToggleColumn, onToggleCatena, sheet = false }) {
  const labelId = sheet ? "sheet-columns-label" : "columns-label";
  return (
    <>
      <span id={labelId} className={sheet ? "sheet-label" : "nav-label"}>
        {ui.columnsGroup}
      </span>
      <div className="segmented column-toggles" role="group" aria-labelledby={labelId}>
        {COLUMN_IDS.map((id) => {
          const shown = columns.includes(id);
          return (
            <button
              key={id}
              type="button"
              className="segment"
              aria-pressed={shown}
              disabled={shown && columns.length === 1}
              onClick={() => onToggleColumn(id)}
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
          onClick={onToggleCatena}
        >
          <span lang={LANG.latin}>Catena Aurea</span>
        </button>
      </div>
    </>
  );
}

function TextSizeButtons({ ui, fontScale, onChange, sheet = false }) {
  const fontIndex = FONT_SCALES.indexOf(fontScale);
  return (
    <>
      <button
        type="button"
        className="segment"
        aria-label={ui.smaller}
        title={sheet ? undefined : ui.smaller}
        disabled={fontIndex <= 0}
        onClick={() => onChange(-1)}
      >
        A−
      </button>
      <button
        type="button"
        className="segment"
        aria-label={ui.larger}
        title={sheet ? undefined : ui.larger}
        disabled={fontIndex >= FONT_SCALES.length - 1}
        onClick={() => onChange(1)}
      >
        A+
      </button>
    </>
  );
}

function TranslationButtons({ ui, currentVernacular, onSelect }) {
  return (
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
                aria-pressed={currentVernacular.id === vernacular.id}
                onClick={() => onSelect(vernacular.id)}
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
                onChange={(event) => onSelect(event.target.value)}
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
  );
}

// Phones show the translations in a single menu and open the two sheets
// from the foot of the screen.
function MobileBar({ ui, currentVernacular, onSelect }) {
  return (
    <div className="mobile-bar">
      <label className="visually-hidden" htmlFor="vernacular-select">
        {ui.languageGroup}
      </label>
      <span className="mobile-select">
        <select
          id="vernacular-select"
          value={currentVernacular.id}
          onChange={(event) => onSelect(event.target.value)}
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
  );
}

function Sheet({ ref, id, title, closeLabel, children }) {
  const titleId = `${id}-title`;
  return (
    <div ref={ref} id={id} className="sheet" popover="auto" role="dialog" aria-labelledby={titleId}>
      <p id={titleId} className="sheet-title">
        {title}
      </p>
      {children}
      <button
        type="button"
        className="text-button sheet-close"
        popoverTarget={id}
        popoverTargetAction="hide"
      >
        {closeLabel}
      </button>
    </div>
  );
}

// A null selection marks the Gospel of the day in the header.
export function ReaderHeader({
  selectedGospel,
  currentVernacular,
  fontScale,
  readingOptions,
  onToday,
  onSelectGospel,
  onSelectVernacular,
  onChangeFontScale,
  onGuide,
}) {
  const ui = UI[currentVernacular.lang];
  const words = LITURGY[currentVernacular.lang];
  const settingsSheetRef = useRef(null);
  // A sentence of the Imitation of Christ under the title, new on each visit.
  const [motto] = useState(() => IMITATIO[Math.floor(Math.random() * IMITATIO.length)]);

  return (
    <>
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
                aria-pressed={selectedGospel === null}
                title={words.title}
                onClick={onToday}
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
                  aria-pressed={selectedGospel === gospel.id}
                  onClick={() => onSelectGospel(gospel.id)}
                >
                  {ui.gospels[gospel.id].short}
                </button>
              ))}
            </div>
          </div>

          <TranslationButtons ui={ui} currentVernacular={currentVernacular} onSelect={onSelectVernacular} />

          <div className="setting setting-tools">
            <div className="segmented text-size" role="group" aria-label={ui.textSize}>
              <TextSizeButtons ui={ui} fontScale={fontScale} onChange={onChangeFontScale} />
              <button
                type="button"
                className="segment guide-button"
                aria-label={ui.guide}
                title={ui.guide}
                onClick={onGuide}
              >
                ?
              </button>
            </div>
          </div>

          <MobileBar ui={ui} currentVernacular={currentVernacular} onSelect={onSelectVernacular} />
        </div>
      </header>

      <Sheet id="reading-sheet" title={ui.readingOptions} closeLabel={ui.close}>
        <ReadingToggles ui={ui} {...readingOptions} sheet />
      </Sheet>

      <Sheet ref={settingsSheetRef} id="settings-sheet" title={ui.settings} closeLabel={ui.close}>
        <span id="sheet-text-size-label" className="sheet-label">
          {ui.textSize}
        </span>
        <div className="segmented" role="group" aria-labelledby="sheet-text-size-label">
          <TextSizeButtons ui={ui} fontScale={fontScale} onChange={onChangeFontScale} sheet />
        </div>
        <button
          type="button"
          className="text-button sheet-guide"
          onClick={() => {
            settingsSheetRef.current?.hidePopover();
            onGuide();
          }}
        >
          {ui.guide}
        </button>
      </Sheet>
    </>
  );
}
