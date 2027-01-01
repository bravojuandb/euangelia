# Changelog

The versions of Euangelia, newest first. The numbers follow [Semantic Versioning](https://semver.org/): a new major number for changes that break addresses or settings, a minor one for new features, a patch for fixes.

## 1.12.0 — 2027-01-01

### The Greek words

- The card says "Here, in an expression" when a word has its sense only within a phrase, as _γαστήρ_ in "to have in the womb". 225 senses found in the Gospels are of this kind.
- The parsing says "active in meaning" of the 328 passive forms that are not passive in sense, as _ἀπεκρίθη_, "he answered".
- In 29 verses the card tells that other manuscripts have another word, and that the Vulgate goes with them. In Mark 1:41 the Greek has _ὀργισθείς_, "angry", and the Latin _misertus_, "having compassion".
- The verses of a word's other senses open in a new tab, so the card stays open.
- The foot of the card says once that the dictionary is adapted, instead of under each sense.
- The Catholic notes, which were only in Spanish, are removed.

### The dictionary

- _Ἀποκρίνομαι_ is now "to answer" also where nobody has asked. 32 senses found in the Gospels have a new translation in Spanish, and five in English and in French. Four more words are under the sense that fits their verse, and one parsing is corrected, in Luke 9:33.

### The reader

- A chapter or a verse opens at once, without gliding over the text between.
- A link to a verse opens at that verse and in the site's own typeface, with nothing else shown before.
- On a computer, the page has its own scrollbar, in the colours of the site, which keeps the text in sight in a fast drag. The Gospel of the day has its own calendar; touch screens keep the system's.
- The foot of the page is simpler. The seal opens a window with the credits, the sources and the contact, the L.D.V.M. emblem unfolds its words with their translation, and the links to the Gospels in each language are folded.
- The red line beside an open commentary is thicker, and the bands at the top fade out beyond the frame.

### The site

- The sitemap gives each page the date of the last change to its own texts, style or code. Until now every page took the date of the last publication.

## 1.11.0 — 2026-12-30

### The Greek words

- The other senses on the card of a word are now only those the word has in the Gospels, each with a link to a verse: for _γυνή_, "wife · Mt 1:20". The link opens the reader there. The 1,427 senses found only in the Acts, the Epistles and the Apocalypse no longer show.
- The data that load when the first word is opened are now some 280 to 330 kB, compressed.

### The dictionary

- The Spanish translation of every sense found in the Gospels was read again, and 1,440 senses have a new one. It changes on the cards of 6,211 of the 64,686 words of the text. In English 277 senses have a new translation, and in French 414.
- Three faults were mended above all. Some translations were wrong, as the source made its Spanish from its English. Some told what the verse means and left out its word: for _ἄρτος_, in "our daily bread", only "food". And in some idioms a noun had the translation of a verb: _γυνή_ was "to marry", and is now "wife (to take a wife = to marry)".
- 45 words are now under the sense that fits their verse: "this my son was dead" (Luke 15:24) had "useless". _Ἀναστρέφω_ has a new sense, "to overturn", for the tables of the money changers (John 2:15).
- Eighteen definitions follow the reading of the Church, on eternal life, Baptism and the breaking of bread among others, and the proper names in Spanish have their Catholic forms.
- Many misprints are corrected, among them 315 misspelled forms in French and 132 in Spanish.
- In all, 2,320 senses are now reworded for this site in Spanish, 802 in English and 1,246 in French. No native speaker has checked the English and the French. `docs/data.md` lists every change.

## 1.10.0 — 2026-12-29

### The Greek words

- A click or a tap on a word of the Greek text opens its card, beside the word or at the foot of a phone's screen. It gives the word's dictionary form, its parsing, what it means in that verse, its other senses in the New Testament, and a link to it in the great dictionary of ancient Greek, Liddell-Scott-Jones, at Logeion. Another word opens its own card, and the same one closes it. From the keyboard, Tab enters the Greek text, the arrows go from word to word and Enter opens the card.
- The parsing, of all 64,686 words, is in the six languages of the interface. The dictionary is in Spanish, English and French; the German, Italian and Polish readers see the English one, and the card says so. Where the dictionary does not tell which sense a verse has, the card says that too, and lists them all.
- In Spanish, 22 notes tell how the Church reads some words that matter to the faith, with links to the Catechism. They show in 74 places of the Gospels.
- The data load when the first word is opened, not before: some 250 to 300 kB, compressed.

### The dictionary

- The definitions are those of the _UBS Dictionary of the Greek New Testament_, and the parsing is that of MACULA Greek, compared with other sources and corrected where it erred.
- Part of the dictionary is reworded for this site: 806 senses in Spanish, 502 in English and 567 in French. The reworded senses are marked on the card. Many had a gloss of another kind of word than the Greek: the noun _μαρτυρία_ was given as "to witness", and is now "testimony, witness". The Clementine Vulgate helped to choose among the possible translations. The rewordings were drafted with the help of Claude and reviewed by Juan Bravo; no native speaker has checked the English and the French.
- `docs/data.md` lists every change made to the two sources.

### Licenses

- The dictionary, and the files made from it, are under CC BY-SA 4.0, not under the MIT license of the code; the parsing is under CC BY 4.0. The README, the third-party notices and the reader's own sources credit both.

## 1.9.1 — 2026-12-22

### The reader

- On phones, switching on the commentary of the Fathers no longer moves the text away from the verse being read: the margin makes room for the asterisks at once, instead of when they arrive, and the reader keeps its place.
- A verse link opened while a Gospel is still loading takes the reader to that verse, and the last link followed wins: an earlier one no longer pulls the reader back.
- The Gospel of the day changes at midnight, in the reader's own time, even in a page left open past it.
- Back, after "Read it in context", returns to the reading chosen for the day, such as one of the Masses of Christmas, instead of the first one.
- An old or damaged setting no longer resets the others: the columns and the translation are checked one by one, and only the one that is not valid returns to its default.

### The pages of each chapter

- A verse link such as `/juan/3/#v16` shows the verse below the column headers, not hidden under them.

### The texts

- The German text credits the Family of the Sacred Hearts of Jesus and Mary (FJM), which digitized it, beside K-Bibel.de, which serves it: in the reader's sources in every language, on the German pages and in their Markdown. The README tells how the community typed the 1914 printing by hand and checked it with K-Bibel.de, and thanks them both.

### The site

- The L.D.V.M. emblem at the foot of the reader has its final stop, and is drawn as a vector, sharp at any size.
- The reader's code is split: the reading position and the scrolling, and the controls, have their own files, and `App.jsx` is half as long. Nothing changes for readers.
- Tests in a real browser, with Playwright, follow the reader's navigation: the cases above, the reference field, a change of language and the menus on phones. `npm run test:browser` runs them after a build.

## 1.9.0 — 2026-12-11

### The site

- The pages of each Gospel and chapter take the reader's masthead: the red rule under the name, and a row with "Today", the four Gospels in spaced capitals and the six languages, in the look of the reader's buttons, with the page's own Gospel and language marked as the reader marks its choices. "Today" opens the Gospel of the day in the reader. On phones, where the reader offers the translations in a menu, the languages keep a row of their own.
- "Open in the reader" is a button, with what the reader adds under it: the Gospel of the day and the _Catena Aurea_. It stands under the heading of each page, and again at the end of each chapter, between the chapters before and after, which take the look of the reader's buttons too.
- The titles, descriptions, texts and addresses of the pages do not change.

### The reader

- Opened from the pages of each Gospel and chapter, whose links name the language, the reader no longer asks for one on a first visit.

## 1.8.1 — 2026-12-10

### Search engines

- The home page links to the page of each Gospel in every language, in its own HTML, under the reader: a line for each language, as in "I Vangeli in greco, latino e italiano: Matteo · Marco · Luca · Giovanni". Search engines reach every Gospel's page from the home page, and not only the one Gospel whose page the reader's foot links to. Without script, the links show under the notice that the reader needs it.
- The home page's structured data names Euangelia as the organization that publishes the site, with its logo and its pages on Instagram and GitHub.
- The page of each Gospel is titled by the name people search for, as in "Vangelo di Giovanni in greco, latino e italiano", and its description says that it holds the full text, and how many chapters. Its heading keeps the formal name, "Vangelo secondo Giovanni". The German pages keep their title, "Evangelium nach Johannes", which is also the usual name. The pages of the chapters do not change.

#### What to measure

In Search Console, Performance, compare the days after this version is published with as many days before it, counted from 2026-12-02: the pages in French, Italian and Polish went up on 2026-12-01, and before then Search Console has almost nothing. Up to 2026-12-08 the site had 26 clicks and 1,041 impressions; the 17 Gospel pages that showed had 15 clicks in 304 impressions, and the 210 chapter pages 9 clicks in 765. The whole site still gains impressions as Google finds its pages, so set each change against the pages of the chapters, which it leaves alone.

- **The links on the home page.** The impressions of the Gospels' pages, with this page filter (regex), which takes the 20 pages that existed before the German ones:

  ```text
  ^https://euangelia\.org/(?:(?:en|fr|it|pl)/)?[a-z]+/$
  ```

  Look at /it/matteo/ and /it/luca/, which had no impressions. The German pages went up on 2026-12-09 and have no period before to compare with; they are measured apart, with `^https://euangelia\.org/de/[a-z]+/$`. In Links › Internal links, each Gospel's page gains a link from `/`. Also the impressions of `/`.
- **The structured data.** The URL Inspection of `/`, or Google's Rich Results Test, finds it without errors. Then the search "euangelia" (8 impressions at position 4.4 before). Its effect cannot be told apart from the links'.
- **The titles and descriptions.** The click-through rate of /it/giovanni/ (1 click in 84 impressions, 1.2%, at position 11.4 before) and of /it/marco/ (11 in 98, 11%, at position 8.6), compared at similar positions. The searches with "testo" or "texto", at positions 30 to 58 before.

## 1.8.0 — 2026-12-10

### The reader

- The reading guide says more plainly how to share a verse and how to open the commentary, in Spanish, English, French, Italian and Polish: copy the link, and tap or click the red asterisk.
- The French and Polish guides say where Epiphany, Ascension and Corpus Christi are kept on other days than in the reader: in France, Epiphany on the Sunday between January 2 and 8 and Ascension on Thursday; in Poland, Corpus Christi on Thursday.
- The French credits set a no-break space before their semicolons, in the reader and on the pages of each chapter.

### The texts

- The Italian text is checked against Martini's printed edition, and nine slips of its transcription are corrected. In eight places it read _noi_ ("we") where the printing has _nol_ (_non lo_), which turned a denial into its opposite: the parents of the man born blind say _nol sappiamo_ (John 9:21), and Peter _io nol conosco_ (Luke 22:57). John 9:28 reads _siam discepoli_.
- The French text is checked against the 1923 printing. Three half-verses that follow a section heading in the printing, missing until now, are restored (Mark 6:6, John 5:18, 19:17). Matthew 11:8 and John 5:40 begin where the printing begins them, so the reed shaken by the wind is back in Matthew 11:7. Seven guillemets that close a quotation are turned the right way round.

### The commentary of the Fathers

- In every language, the reading guide has a fold under its point on the commentary that says what the _Catena Aurea_ is: the chain of excerpts from the Fathers on the four Gospels that Saint Thomas Aquinas began in the 1260s.

## 1.7.0 — 2026-12-09

### The reader

- German joins the translations: the Allioli-Arndt (1914), Joseph Franz von Allioli's Catholic translation from the Vulgate as revised by Augustin Arndt, from the digital text of K-Bibel.de. The interface, the reading guide, the Gospel of the day and the sentences of the _Imitation of Christ_ speak German with it, and a browser set to German opens in it.
- The King James Version is withdrawn, since the reader offers only Catholic translations. English reads the Douay-Rheims, which opens for a reader who had chosen the King James.
- Choosing a translation shows its column if it was hidden.

### The texts

- The Spanish text is checked against the 1836 facsimile, and some 520 slips of its transcription are corrected: misread letters, dropped words and the accents the printing has, on the one-letter words (_á_, _é_, _ó_, _ú_), the questions (_¿cómo?_, _¿quién?_) and _entónces_, _hé aquí_ and _Israél_. Luke 5:23 reads _Levántate_, where the transcription had _Levanlate_.
- In the German text, Luke 3:36 reads _Arphaxad_, as the Vulgate does.

### The commentary of the Fathers

- When the commentary is in English and the interface in another language, a line beside its title says so: "Englische Übersetzung · Oxford, 1841–1845".

### The site

- Each Gospel and chapter has its own page in German (`/de/johannes/3/`), with the Allioli-Arndt beside the Greek and the Latin. The pages name all six languages, and the sitemap lists 558 pages.
- "Open in the reader" on these pages opens the reader in the page's language, even when the reader last read another.
- In the list of a Gospel's chapters, an opening that runs on into the next verse ends in "…" instead of a comma.

## 1.6.0 — 2026-12-05

### The reader

- The texts go one under another, verse by verse, whenever they do not fit side by side, and no longer only on phones: three texts on a tablet or in a narrow window, or any texts at a larger size. Side by side, each keeps room for a line that reads well. The pages of each chapter follow the same rule.
- The Gospel opens where the reader left off, unless the address names a place.
- The reader stays on their verse when the text is laid out anew: at another size (A−/A+), with a text shown or hidden, in a window resized or on a phone turned, even inside an open commentary.
- The box for a chapter and verse shows the verse marked, whether by a tap or by typing it, and is empty when none is. Entering it selects what it shows, so that typing replaces it, and "Go" brings the reader back to the marked verse.
- The box's example is a verse of the Gospel being read: Matthew 16:16, Mark 10:45, Luke 1:38, John 6:51. The reading guide gives John 6:51.
- On a tablet the head of the page takes less room, with the title beside the sentence of the _Imitation_. Between 1024 and 1300 px the row of choices stays whole.
- Once the band of choices sticks to the top of the screen, it fades out at its sides as it does at rest, past the frame, so that the text under it stays hidden.
- The headings of the columns hang from the rule above them, with no strip of page between.
- Chosen buttons no longer have thickened letters, which blurred on some screens.
- The keyboard's place is shown by a solid dark red outline, clear on every background.
- In the welcome window, the E of EUANGELIA is red, as in the title.

### The commentary of the Fathers

- A red asterisk of six drops marks the verses the Fathers comment on, in place of the dagger. It stands in the margin on the line of the verse number, and on a touch screen a tap near it opens the commentary too.
- The commentary is set in lines of some 65 letters and ends with where its words come from. A button at its foot closes it, as Escape does, and brings the reader and the keyboard back to the verse.
- The verse whose commentary is open is highlighted, and the Fathers' names are in red roman type.

### The site

- The pages of each chapter name the five languages under the title, always in the same order, with the page's own language marked, instead of only the other four.
- The third-party notices credit React and Vite, whose code is in the page's script.
- The icon no longer carries the site's former name, Euangelion, in its title.

## 1.5.0 — 2026-12-04

### The reader

- On a computer the head of the page takes less room, so the text starts higher: the title on the left, the sentence of the Imitation on the right, and the choices on a band under them. The Gospels and the translations are its first row, named "Text" like the rows "Chapter" and "Columns" under it, and the three rows start together.
- The name of the Gospel heads the text inside the frame, with its Greek and Latin titles under it only when their columns are shown.
- The headings of the columns are on the left, over the verse numbers, and name their edition: SBL Greek New Testament, 2010; Vulgata Clementina, 1592. The pages of each chapter name them too.
- The verses sit a little closer together, and their numbers are a size larger.
- The four Gospels are named in spaced capitals, like the titles of books.
- What is chosen is shown by its red underline and a dark brown, no longer by a tick. The pointer turns a choice the same brown.
- The commentary's button reads only "Catena Aurea"; with the pointer on it, and to screen readers, it says what it opens: the commentary of the Fathers.
- The red rule under the title, the band of choices, the headings of the columns and the bands of the chapters fade out at their sides. The rules across the text all run the same length and stop short of the red frame, and the rules of the chapter bands stand over those of the columns. Once the band of choices sticks to the top of the screen it turns solid, so the frame never shows through its ends.

### The site

- The foot of the page links to the list of chapters of the Gospel being read, in the language of the interface ("Índice de capítulos", `/juan/`), so the pages of each chapter can be reached from the site and not only from search engines.
- With the Spanish translation, the commentary of the Fathers is in Spanish: the *Catena Aurea* on the four Gospels in a Spanish version made from Newman's English, with the Fathers by their Spanish names (Crisóstomo, Agustín, la Glosa) and the pronouns for God in capitals, as the English has them. The other languages still read the English, and the foot of the page says how the Spanish version was made.
- The tests check the Spanish commentary against the English: every excerpt, on the same verses, from the same work, with as many paragraphs.

## 1.4.0 — 2026-12-01

### The site

- Each Gospel and chapter has its own page in French (`/fr/jean/3/`), Italian (`/it/giovanni/3/`) and Polish (`/pl/jan/3/`), as it already had in Spanish and English, with the Crampon, the Martini and the Biblia Wujka beside the Greek and the Latin. Each page links to the same chapter in the other four languages, and the sitemap lists all 465 pages.
- Programs and AI agents can read the texts as Markdown: each page has a twin beside it (`/juan/3.md`, `/en/john.md`), verse by verse, with the source and license of each text at its head. `/llms.txt` lists them all.

## 1.3.0 — 2026-11-30

### The site

- Search engines can find each chapter. Every Gospel and chapter has its own page, in Spanish (`/juan/3/`) and in English (`/en/john/3/`), with the translation, the Greek and the Latin already in the page, its own title and description, and a link that opens the reader at the same place. A sitemap lists them, and the home page has a title that says what the site is.
- The site opens in Spain during LaLiga matches. It is now served by GitHub Pages instead of Cloudflare Pages, whose addresses Spanish internet providers block while matches are on; Cloudflare keeps the domain, its DNS and the email. The Content-Security-Policy travels in the pages themselves. Browsers keep the files for ten minutes instead of a day, and Cloudflare Web Analytics is gone.
- The page no longer jumps while it opens. The foot of the page stays out of sight until the texts arrive, instead of showing and then being pushed away; the row of chapters keeps its height before its numbers appear; and the faces of EB Garamond that every page shows are fetched with the page, so the text no longer reflows when the font arrives late.
- A shared link shows its card in Spanish: "Euangelia · Los cuatro Evangelios", and a description short enough for a phone to show what matters, instead of a longer one in English and Spanish that phones cut off before the Spanish. The ichthys in its picture is larger, still whole where an app crops the picture to a square.
- The foot of the page links to Euangelia on Instagram, [@euangelia_org](https://www.instagram.com/euangelia_org/), under the contact address.
- The texts are checked before they are published. The tests now go through every file in `public/data/`: the verses of each Gospel and their order, one text per verse in each of the eight editions, the twelve verses known to be empty and no others, no broken or control characters, and commentary and Lectionary references only to verses that exist. Every pull request and every branch runs the lint, the tests and the build, and `npm test` works again on Node.js 20.19 and 22.
- The site counts its views with GoatCounter, without cookies: only the Gospel and chapter read, or the Gospel of the day, never the verse or the date.

## 1.2.0 — 2026-11-27

### The reader

- On wider screens the choices at the head of the page lose their headings ("Gospel of the day", "Gospel", "Translation"), as on phones: the buttons name themselves, and screen readers still hear the headings. Thin rules divide today, the Gospels, the translation and the tools, on one line on wide screens and in two rows on narrower ones.
- The commentary is one button, "Commentary", with "Catena Aurea" under it, set apart from the columns by a thin rule.
- The name of the Gospel above the text is set in red capitals, a size above the Greek and Latin titles under it.
- On phones the translation menu is as wide as the chosen translation, and in browsers that allow it, its list opens in the colours of the page.

### The site

- A new foot of the page: the emblem L.D.V.M (_Laus Deo Virginique Matri_) in red, the seal, the author's name with the contact address written out, and the version, which links to the source code. The sources, their licenses and the third-party notices are folded together under "Sources and licenses", one per line with the name of their text, and open with a tap. The page closes with the date of its last revision, written in the language of the interface.
- An address that does not exist gets a short "Page not found" page, in the five languages, with the status 404, instead of the reader. A stylesheet missing for a moment during a deployment can no longer be stored as a copy of the page, which left the site without its styles.
- Browsers keep the site's built files for a day instead of a year, so that a wrong copy cannot outlast a day.
- On iPhone the text keeps its size when the phone is turned sideways.

## 1.1.0 — 2026-11-26

### On phones

- The Gospel text shows on opening the page. The header is shorter and leaves out the sentence of the _Imitation of Christ_; the day's Gospel and the four Gospels share one row; the translation is chosen from a menu.
- The columns and the _Catena Aurea_ open from a "Reading" button, and the text size and the reading guide from an "Aa" button, each in a sheet that rises from the foot of the screen.
- The chapter bar slides away while reading down and comes back on the way up. It stays while it is being used, and the text does not move when it goes.
- More width for the text: a narrower column for the verse numbers and the language codes, and a finer double rule around the text.
- Shorter headings: the chapter in its three languages on one line, the announcement of the day's Gospel with its reference beside it, and the day's choice of Gospels as a menu.

### The reader

- The arrows to the head and to the foot of the page jump most of the way at once and glide over the last screen, instead of scrolling through the whole Gospel.

### The site

- A red ichthys (ΙΧΘΥΣ) as the icon in the browser tab and on a phone's home screen, and as the image shown when a link is shared.
- A new seal at the foot of the page.

## 1.0.0 — 2026-11-26

The first public version.

### The reader

- The four Gospels, verse by verse in parallel columns, with a historical translation in a modern language, the Greek of the SBL Greek New Testament and the Latin of the Clementine Vulgate.
- Translations: Spanish (Torres Amat, 1836), French (Crampon, 1923), Italian (Martini, 1769–1781), Polish (Biblia Wujka, 1923) and English (King James Version, 1769, and Douay-Rheims, 1899).
- A welcome window on the first visit, to choose the language to start in, each named in its own language.
- Under the title, a sentence of the _Imitation of Christ_ in Latin, on Christ, the Gospel or Scripture, different on each visit, with a translation on hover.
- An interface in the language of the chosen translation, with a reading guide.
- Chapter navigation, a chapter and verse typed as "3:16", "3,16" or "3.16", a highlighted verse, addresses that can be shared (`#john/3/16`), and seven text sizes.
- Columns that can be shown or hidden, and loaded only when shown.
- Arrows at the side to go to the head and to the foot of the page.

### The Gospel of the day

- Daily Gospel readings based on the current General Roman Calendar, with Epiphany on January 6 and Ascension and Corpus Christi on Sunday. The reader can browse civil dates from 1583 using the same calendar rules (`#today`, `#2026-11-24`).

### The commentary of the Fathers

- The _Catena Aurea_ of Saint Thomas Aquinas, in the English of the Oxford edition (1841–1845): a dagger marks the verses the Fathers comment on, and their words open under the verse.

### The site

- Published on Cloudflare Pages, with link previews, a home-screen icon, a Content-Security-Policy and long caching for the built files.
