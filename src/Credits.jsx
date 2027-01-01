import { useRef } from "react";
import { version } from "../package.json";
import ldvm from "./assets/ldvm.svg";
import sello from "./assets/sello.webp";
import { AUTHOR, CONTACT_EMAIL, LANG, gospelPagePath } from "./config.js";
import { longDate } from "./liturgyText.js";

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

function Seal() {
  return <img className="colophon" src={sello} alt="" width="64" height="64" />;
}

// The foot of the page: the emblem, and the maker's seal, which opens a window
// with what a book says of itself at its end: who made it, how to write to
// them, its sources and their licenses, and its version. `ui`: UI[lang];
// `gospel`: the id of the Gospel being read.
export function Credits({ ui, lang, gospel }) {
  const windowRef = useRef(null);
  const { credits } = ui;
  const close = () => windowRef.current.close();

  return (
    <>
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
        <button
          type="button"
          className="seal-button"
          aria-haspopup="dialog"
          onClick={() => windowRef.current.showModal()}
        >
          <Seal />
          <span>{credits.title}</span>
        </button>
      </footer>

      <dialog
        ref={windowRef}
        className="guide credits-window"
        aria-label={credits.title}
        onClick={(event) => {
          // A click on the backdrop lands on the <dialog> itself.
          if (event.target === windowRef.current) {
            close();
          }
        }}
      >
        {/* Stays in view as the window scrolls. */}
        <div className="credits-close">
          <button type="button" className="commentary-close" aria-label={ui.close} title={ui.close} onClick={close}>
            ×
          </button>
        </div>
        <div className="credits">
          <Seal />
          <p className="maker-name">{AUTHOR}</p>
          {/* The address in full, so a reader without a mail program can copy it;
              and the static page of the Gospel being read, in the language of
              the interface: its chapters, readable without script. */}
          <p className="contact">
            <a href={`mailto:${CONTACT_EMAIL}`} title={credits.contact}>
              {CONTACT_EMAIL}
            </a>
            {"\u00a0· "}
            <ExternalLink href="https://www.instagram.com/euangelia_org/">Instagram</ExternalLink>
            {"\u00a0· "}
            <a href={gospelPagePath(lang, gospel)}>{credits.chapterIndex}</a>
          </p>
          <h2>{credits.sources}</h2>
          {/* One row per text: what it is, then its edition and terms. The
              translations follow the order of the language buttons. */}
          <dl className="sources">
            <div>
              <dt>{credits.greek}</dt>
              <dd>
                <ExternalLink href="https://github.com/Faithlife/SBLGNT">SBL Greek New Testament</ExternalLink>, ©
                2010 Society of Biblical Literature {credits.and} Logos Bible Software,{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>
                {credits.semicolon}
                {credits.greekNote}
              </dd>
            </div>
            <div>
              <dt>{credits.latin}</dt>
              <dd>
                <ExternalLink href="https://github.com/BibleGet-I-O/Clementine-Vulgate">
                  Clementine Vulgate Project
                </ExternalLink>
                , {credits.publicDomain}
                {credits.semicolon}
                {credits.latinNote}
              </dd>
            </div>
            <div>
              <dt>{credits.spanish}</dt>
              <dd>
                <ExternalLink href="https://es.wikisource.org/wiki/La_Sagrada_Biblia_(XIII)">
                  Torres Amat, 1836
                </ExternalLink>
                , {credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{credits.german}</dt>
              <dd>
                <ExternalLink href="https://k-bibel.de/ARN/Matth%C3%A4us1">Allioli-Arndt, 1914</ExternalLink>,{" "}
                {credits.publicDomain}
                {credits.semicolon}
                {credits.arndtDigitalText}{" "}
                <ExternalLink href="https://k-bibel.de">K-Bibel.de</ExternalLink>
              </dd>
            </div>
            <div>
              <dt>{credits.english}</dt>
              <dd>
                <ExternalLink href="https://ebible.org/find/details.php?id=engDRA">Douay-Rheims, 1899</ExternalLink>,{" "}
                {credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{credits.french}</dt>
              <dd>
                <ExternalLink href="https://fr.wikisource.org/wiki/Bible_Crampon_1923">Bible Crampon, 1923</ExternalLink>
                , {credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{credits.italian}</dt>
              <dd>
                <ExternalLink href="https://parolaviva.art/bibbia">Bibbia Martini, 1769–1781</ExternalLink>,{" "}
                {credits.publicDomain}
                {credits.semicolon}
                {credits.digitalText}{" "}
                <ExternalLink href="https://parolaviva.art/opendata">Parola Viva</ExternalLink> (Giovanni Novelli),{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>
              </dd>
            </div>
            <div>
              <dt>{credits.polish}</dt>
              <dd>
                <ExternalLink href="https://pl.wikisource.org/wiki/Biblia_Wujka_(1923)">Biblia Wujka, 1923</ExternalLink>
                , {credits.publicDomain}
              </dd>
            </div>
            <div>
              <dt>{credits.commentary}</dt>
              <dd>
                <ExternalLink href="https://github.com/HistoricalChristianFaith/Writings-Database">
                  Catena Aurea, Oxford 1841–1845
                </ExternalLink>
                , {credits.publicDomain}
                {credits.semicolon}
                {credits.digitalText} HistoricalChristianFaith {credits.and}{" "}
                <ExternalLink href="https://ccel.org/ccel/aquinas/catena1">CCEL</ExternalLink>
                {credits.semicolon}
                {/* The only place that says how the Spanish version was made. */}
                {credits.catenaSpanish}
              </dd>
            </div>
            <div>
              <dt>{credits.dictionary}</dt>
              <dd>
                <ExternalLink href="https://github.com/ubsicap/ubs-open-license/tree/HEAD/dictionaries/greek">
                  UBS Dictionary of the Greek New Testament
                </ExternalLink>
                , © 2023 United Bible Societies,{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</ExternalLink>
                {credits.semicolon}
                {credits.dictionaryNote}
              </dd>
            </div>
            <div>
              <dt>{credits.parsing}</dt>
              <dd>
                <ExternalLink href="https://github.com/Clear-Bible/macula-greek">
                  MACULA Greek Linguistic Datasets
                </ExternalLink>
                , © 2022–2024 Biblica, Inc.,{" "}
                <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>
                {credits.semicolon}
                {credits.parsingNote}
              </dd>
            </div>
            <div>
              <dt>{ui.imitatio}</dt>
              <dd>
                <ExternalLink href="https://la.wikisource.org/wiki/De_imitatione_Christi">
                  De imitatione Christi
                </ExternalLink>
                , {credits.publicDomain}
              </dd>
            </div>
          </dl>
          <p className="notices">
            <ExternalLink href={`${import.meta.env.BASE_URL}THIRD-PARTY-NOTICES.txt`}>{credits.notices}</ExternalLink>
          </p>
          <p className="version">
            <ExternalLink href="https://github.com/bravojuandb/euangelia">Euangelia {version}</ExternalLink>
            {"\u00a0· "}
            {credits.lastRevision} <time dateTime={__LAST_REVISION__}>{longDate(lang, __LAST_REVISION__, "long")}</time>
          </p>
        </div>
      </dialog>
    </>
  );
}
