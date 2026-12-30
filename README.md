<h1><img src="design/euangelia-marco.svg" alt="Euangelia" width="100%"></h1>

**[euangelia.org](https://euangelia.org)** sets the four Gospels side by side, verse by verse, in three versions: the Greek original, the Latin Vulgate and a historical translation into a modern language.

The Greek is a modern critical edition, and the Latin is the version the Western Church read for centuries. With the three in parallel columns, you can compare the wording and see where the translations differ. Each Greek word opens a card with its parsing and its meaning. The site also gives the Gospel of the day in the Roman Rite and the *Catena Aurea*, the commentary that Thomas Aquinas gathered from the Church Fathers. Every edition and its license are credited on the site and [below](#text-sources).

## Contents

- [What it offers](#what-it-offers)
  - [The reader](#the-reader)
  - [The Greek words](#the-greek-words)
  - [The Gospel of the day](#the-gospel-of-the-day)
  - [The commentary of the Fathers](#the-commentary-of-the-fathers)
- [Text sources](#text-sources)
- [Privacy](#privacy)
- [The repository](#the-repository)
- [Development](#development)
- [Documentation](#documentation)
- [License](#license)
- [Credits and contact](#credits-and-contact)

## What it offers

### The reader

Matthew, Mark, Luke and John, in three columns:

- **Greek:** the critical text of the SBL Greek New Testament.
- **Latin:** the Clementine Vulgate.
- **A modern language:** a historical Catholic translation in Spanish (Torres Amat), German (Allioli-Arndt), English (Douay-Rheims), French (Crampon), Italian (Martini) or Polish (Wujek).

You can hide any of the columns. The interface follows the language of the translation you choose. Each language has one translation for now; when one has more, a menu under its button lets you pick.

Every verse has its own address, such as `#john/3/16`, which you can share: whoever opens it lands on the verse, highlighted. A few verses are missing from some editions, or from their transcriptions; where that happens, the column says so.

### The Greek words

Click or tap a word of the Greek text, and a card opens beside it, or at the foot of a phone's screen:

- its dictionary form and its parsing, in the six languages of the interface;
- what it means in that verse, where the dictionary tells, and its other senses in the Gospels, each with a link to a verse that has it;
- on some words that matter to the faith, a note on how the Church reads them, with links to the Catechism (in Spanish only for now);
- a link to the word in the great dictionaries of ancient Greek, at [Logeion](https://logeion.uchicago.edu/).

The definitions are in Spanish, English and French; the other languages show the English ones. From the keyboard, Tab enters the Greek text, the arrows go from word to word and Enter opens the card. The parsing comes from MACULA Greek, and the definitions from the UBS Dictionary of the Greek New Testament, partly reworded for this site. [docs/data.md](docs/data.md#the-greek-words) lists every change.

### The Gospel of the day

The Gospel read at Mass on each day in the Roman Rite, taken from the Lectionary and shown in the reader's three columns. Open today's with `#today`, or any date from 1583 onward, such as `#2026-11-25`.

The dates follow the current rules of the General Roman Calendar, which keep Epiphany on January 6 and move the Ascension and Corpus Christi to Sunday. Local calendars, and those of earlier centuries, may differ. [docs/gospel-of-the-day.md](docs/gospel-of-the-day.md) explains what is covered and where the data comes from.

### The commentary of the Fathers

The *Catena Aurea* of Saint Thomas Aquinas: for each verse, a chain of passages from the Church Fathers. It is in the English of the Oxford edition; readers of the Spanish translation get a Spanish version made from that English. A red asterisk marks each verse with commentary; click or tap it, and the Fathers' words open under the verse. [docs/catena.md](docs/catena.md) tells where the text comes from and how it was prepared.

## Text sources

| Column  | Edition | Source | License |
| ------- | ------- | ------ | ------- |
| Greek   | SBL Greek New Testament (SBLGNT) v1.2, ed. Michael W. Holmes | [Faithlife/SBLGNT](https://github.com/Faithlife/SBLGNT) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Latin   | Clementine Vulgate Project, digitized by Michael Tweedale and contributors, chiefly from the Colunga–Turrado edition (Madrid, 1946) | [BibleGet-I-O/Clementine-Vulgate](https://github.com/BibleGet-I-O/Clementine-Vulgate) (`src/utf8/{Mt,Mc,Lc,Jo}.lat`), [edition details](https://www.stepbible.org/version.jsp?version=VulgCT) | Public domain |
| Spanish | *La Sagrada Biblia*, Félix Torres Amat, drawing on the translation by José Miguel Petisco. Vol. XIII, Paris, 1836, reprint of the second Madrid edition | [Wikisource](https://es.wikisource.org/wiki/La_Sagrada_Biblia_(XIII)), [translation history](https://phte.upf.edu/dhte/hebreo/biblia-antiguo-testamento-y-nuevo-testamento/) | Public domain |
| German  | The Allioli Bible, tr. from the Vulgate by Joseph Franz von Allioli, revised by Augustin Arndt SJ, 1914 | [K-Bibel.de](https://k-bibel.de/ARN/Matth%C3%A4us1) (`/BibleAppXmlData/Arndt_1914/<book><chapter>.xml`) | Text in the public domain; digital text by the Familie der Heiligen Herzen Jesu und Mariens (FJM), via K-Bibel.de |
| Polish  | *Biblia Wujka*, tr. Jakub Wujek. British and Foreign Bible Society, Warsaw, 1923 | [Wikisource](https://pl.wikisource.org/wiki/Biblia_Wujka_(1923)) | Public domain |
| French  | *La Sainte Bible*, tr. Augustin Crampon, revised in 1923 by Jesuits and professors of Saint-Sulpice | [Wikisource](https://fr.wikisource.org/wiki/Bible_Crampon_1923), [BnF catalogue](https://catalogue.bnf.fr/ark:/12148/cb319787847) | Public domain |
| Italian | La Sacra Bibbia, tr. Antonio Martini (1769–1781) | [Parola Viva open data](https://parolaviva.art/opendata) (`/api/v1/bibbia/{mt,mc,lc,gv}/<chapter>.json`), by Giovanni Novelli | Text in the public domain; Parola Viva's data [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| English | Douay-Rheims, Challoner revision (1749–1752), American edition of 1899 | [eBible.org](https://ebible.org/find/details.php?id=engDRA) (`engDRA_usfm.zip`) | Public domain |
| Commentary | Thomas Aquinas, *Catena Aurea*, English translation, Oxford, 1841–1845, ed. J. H. Newman | [HistoricalChristianFaith/Writings-Database](https://github.com/HistoricalChristianFaith/Writings-Database) (`Thomas Aquinas/Catena Aurea/`); Matthew 15 from [CCEL](https://ccel.org/ccel/aquinas/catena1) | Public domain |
| Commentary | *Catena Aurea*, Spanish version from Newman's English, 2026 | Made for this site; see [docs/catena.md](docs/catena.md#the-spanish-version) | — |
| Dictionary | *UBS Dictionary of the Greek New Testament*, © 2023 United Bible Societies, in English, Spanish and French, adapted here | [ubsicap/ubs-open-license](https://github.com/ubsicap/ubs-open-license/tree/HEAD/dictionaries/greek) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Parsing | MACULA Greek Linguistic Datasets, © 2022–2024 Biblica, Inc., with corrections made here | [Clear-Bible/macula-greek](https://github.com/Clear-Bible/macula-greek/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Catholic notes | 22 notes on words of the Gospels, in Spanish, 2026 | Made for this site; see [docs/data.md](docs/data.md#the-dictionary) | — |
| Title | Thomas à Kempis, *De imitatione Christi*, Latin: 50 sentences, one shown under the title, with translations made for this site | [Wikisource](https://la.wikisource.org/wiki/De_imitatione_Christi) | Public domain |

The SBLGNT is © 2010 Society of Biblical Literature and Logos Bible Software. The [notes on each text](docs/data.md#changes-to-each-text), on [the Greek words](docs/data.md#the-greek-words) and on [the dictionary](docs/data.md#the-dictionary) list every change made here to the sources. The [source manifest](scripts/sources.lock.json) records a fingerprint of each downloaded file and the Wikisource revision used.

The German digital text is the work of the Family of the Sacred Hearts of Jesus and Mary (*Familie der Heiligen Herzen Jesu und Mariens*, FJM), a Catholic community, and of K-Bibel.de. The 1914 Fraktur printing was typed by hand within the community over seven years, then corrected with Michael Ullinger of K-Bibel.de and checked against the independent digitization of the St. Ulrich Verlag. Euangelia uses it with K-Bibel.de's permission.

## Privacy

The site is static: there are no accounts and no cookies. Visits are counted with [GoatCounter](https://www.goatcounter.com), which sets no cookies either. It records only the Gospel and chapter read, or that the Gospel of the day was opened; never the verse, the date, or anything that could identify you. Your settings are saved in your own browser and go nowhere else.

## The repository

| Path | What it holds |
| ---- | ------------- |
| [src/](src/) | The web app, in React: the reader, the cards of the Greek words, the Gospel of the day, the commentary, the liturgical calendar, and the interface in six languages |
| [public/data/](public/data/) | The texts, the parsing and dictionary of the Greek words, the commentary and the Lectionary, as JSON written by the scripts |
| [scripts/](scripts/) | Python scripts that download the sources, correct them, align them verse by verse, and write `public/data/` |
| [seo/](seo/) | The code that writes, at build time, a static page for each Gospel and each chapter in all six languages, a Markdown copy of each page, the sitemap and `llms.txt`: what search engines, programs and AI agents read |
| [public/](public/) | Files served as they are: the icons, the link-preview image, `robots.txt`, the 404 page, the stylesheet of the static pages, GoatCounter's script, and the headers Cloudflare Pages uses for previews |
| [docs/](docs/) | How the texts were prepared, how the Gospel of the day and the commentary work, and how the site is deployed |
| [design/](design/) | The seal and the L.D.V.M emblem at the foot of the site, and the banner at the top of this README |

## Development

```sh
npm install
npm run dev     # start the dev server
npm run build   # production build in dist/
npm run lint
npm test        # the texts, the liturgical calendar and the pages for search engines
```

You need Node.js 20.19 or later. The site is built with the version in [.node-version](.node-version).

[.env](.env) is committed on purpose. It holds two values, neither of them secret: `VITE_SITE_URL`, the site's public address, and `VITE_GOATCOUNTER_CODE`, its name on GoatCounter. Secrets belong in `.env.local`, which git ignores.

## Documentation

- [docs/data.md](docs/data.md): the data files, how to rebuild them from their sources, and every correction and change of numbering made to each text, to the parsing and to the dictionary.
- [docs/gospel-of-the-day.md](docs/gospel-of-the-day.md): the liturgical calendar, the Lectionary table, and how both were checked.
- [docs/catena.md](docs/catena.md): where the Catena Aurea comes from, and how each passage is tied to its verse.
- [docs/deployment.md](docs/deployment.md): how the site is published and released: GitHub Pages, the DNS at Cloudflare, the previews on Cloudflare Pages, the checks on pull requests, the pages for search engines, and the analytics.
- [CHANGELOG.md](CHANGELOG.md): what changed in each version.

## License

The code is under the MIT license, in [LICENSE](LICENSE). Each text keeps the license of its source, as listed under [Text sources](#text-sources).

The dictionary is the exception to keep in mind when reusing the repository: the files made from it, `public/data/lexicon/en.json`, `es.json`, `fr.json` and `examples.json` and `public/data/<gospel>/senses.json`, and the rewordings in `scripts/lexicon_{en,es,fr}.json`, are under CC BY-SA 4.0, not MIT. Whoever adapts them must share the result under the same license.

The typeface is [EB Garamond](https://github.com/octaviopardo/EBGaramond12), under the SIL Open Font License 1.1, installed from [Fontsource](https://fontsource.org/fonts/eb-garamond). The [third-party notices](public/THIRD-PARTY-NOTICES.txt) give the full terms.

## Credits and contact

The idea, the design, the choice of texts and the philological review are the work of Juan Bravo. Euangelia was built with the help of Claude (Anthropic).

Thanks to Michael Ullinger (K-Bibel.de) and to the FJM for the German text.

Contact: [contacto@euangelia.org](mailto:contacto@euangelia.org)
