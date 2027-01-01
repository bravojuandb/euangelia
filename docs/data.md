# The texts: data files, sources and corrections

How the texts in `public/data/` are laid out, how they are built from their sources, and every change made to those sources on the way. The sources and their licenses are listed in the [README](../README.md#text-sources).

## The data files

The texts live in `public/data/<gospel>/`, one file per text, so the reader downloads only the columns it shows:

- `verses.json`: the verses in reading order, as `[chapter, verse]` pairs: `[[1, 1], [1, 2], …]`
- `greek.json`, `latin.json`, and one file per translation, named by its id in [src/config.js](../src/config.js) (`torres-amat.json`, `arndt.json`, `wujek.json`, `crampon.json`, `martini.json`, `douay-rheims.json`): one string per verse, in the same order; `""` where that text lacks the verse
- `words.json`: the headword and the parsing of each Greek word (see [The Greek words](#the-greek-words))
- `senses.json`: the sense of each Greek word in its verse, as a number in the dictionary. The reader downloads it, with `words.json` and the dictionary, when the card of a word is first opened ([src/WordCard.jsx](../src/WordCard.jsx))
- `variants.json`: the words that other manuscripts change as the Latin does, for the card to say so (see [Where the Greek and the Latin follow different manuscripts](#where-the-greek-and-the-latin-follow-different-manuscripts)). Written by hand, and downloaded with the card
- `catena.json`: the Catena Aurea on that Gospel (see [catena.md](catena.md)), downloaded only when the commentary is switched on
- `catena.es.json`: the same in a Spanish version from Newman's English (see [catena.md](catena.md#the-spanish-version)), which the reader loads instead with the Spanish translation: the same excerpts in the same order, with the Fathers' names in Spanish
- `public/data/lexicon/<language>.json`: the dictionary of the Greek words, in English, Spanish and French (see [The dictionary](#the-dictionary))
- `public/data/lexicon/examples.json`: a verse of the Gospels for each sense of the dictionary, in any language (see [The dictionary](#the-dictionary))
- `public/data/lectionary.json`: the Gospel of each liturgical day, built from [scripts/lectionary.tsv](../scripts/lectionary.tsv) (see [gospel-of-the-day.md](gospel-of-the-day.md))

A language can have several translations: each is an entry in `VERNACULARS` in [src/config.js](../src/config.js), and its description for the reading guide goes under `about` in [src/i18n.js](../src/i18n.js).

## Regenerating the data

The data files are built from the sources with Python 3.9+ (standard library only):

```sh
python3 scripts/fetch_sources.py        # download into scripts/sources/ (not committed)
python3 scripts/fetch_sources.py --check # verify local source files against the manifest
python3 scripts/build_data.py --check   # report: renumbering, gaps, length outliers
python3 scripts/build_data.py           # write public/data/<gospel>/*.json
python3 scripts/build_words.py          # write public/data/<gospel>/words.json, from greek.json and MACULA
python3 scripts/build_lexicon.py        # write public/data/lexicon/ and <gospel>/senses.json, from words.json and the UBS dictionary
python3 scripts/build_catena.py         # write public/data/<gospel>/catena.json (Python 3.11+)
```

`fetch_sources.py --only texts`, `--only fathers` or `--only lexicon` downloads one part. The lexicon is `lexicon/macula.tsv`, the analysis of each word of the SBLGNT, from [MACULA Greek](https://github.com/Clear-Bible/macula-greek) (CC BY 4.0), and `lexicon/ubs-<language>.json`, the [UBS Dictionary of the Greek New Testament](https://github.com/ubsicap/ubs-open-license/tree/HEAD/dictionaries/greek) in English, Spanish and French (CC BY-SA 4.0).

`npm test` checks the files the scripts wrote, with [src/corpus.test.js](../src/corpus.test.js), and the deployment publishes nothing if it fails. Each Gospel has its `verses.json` and the eight texts, all valid JSON, each with one entry per verse; the Gospels have 1071, 678, 1151 and 879 verses in 28, 16, 24 and 21 chapters; no verse appears twice or out of order; no text has a U+FFFD replacement character or a control character; and the commentary and the Lectionary point only to verses that exist. Each version of the commentary has every excerpt of the English, with the same author, verses and work, and as many paragraphs. Each Greek word has its headword and a complete parsing, and the dictionary has every headword, with the same senses in its three languages. The test also lists the twelve verses that are empty: the eleven the SBLGNT omits and Matthew 14:12 in Torres Amat (see [Changes to each text](#changes-to-each-text)). A verse that becomes empty after a rebuild, or one of these that gains a text, makes it fail, and the list is changed by hand once the change is checked.

The [source manifest](../scripts/sources.lock.json) records fingerprints for the inputs used to generate the published data. GitHub downloads use commit hashes and Wikisource downloads use revision IDs. eBible.org, Parola Viva, K-Bibel.de and CCEL supply files at live URLs. If those files change or a transcluded Wikisource page changes, an archived copy of the matching inputs is needed for an exact rebuild. To review a source update, download the current editions to a separate directory with `python3 scripts/fetch_sources.py --latest --dest /path/to/review`.

[scripts/build_data.py](../scripts/build_data.py) records the re-numbering and editorial corrections for each book. The builder checks that their source text matches the expected wording.

## Changes to each text

### Greek

The SBLGNT is copyright 2010 by the Society of Biblical Literature and Logos Bible Software. Here its variation-unit signs (⸀ ⸁ ⸂ ⸃ ⸄ ⸅) are removed, since the apparatus is not included; the double brackets ⟦ ⟧ are kept because they mark passages as later additions (the shorter ending after Mark 16:8, Mark 16:9–20 and John 7:53–8:11). As a critical text it omits Matthew 17:21, 18:11, 23:14; Mark 7:16, 9:44, 9:46, 11:26, 15:28; Luke 17:36, 23:17; and John 5:4, so those verses have no Greek.

### Latin

The Clementine Vulgate Project asks users to acknowledge the source and state their changes: here its layout marks for poetry, line breaks and paragraphs (`[ ] / \`) are removed, and `œ` characters damaged by a Windows-1252 conversion are restored.

### Spanish

The Spanish column uses Torres Amat (1836) because the usual modern Catholic translations (Nácar-Colunga, Bover-Cantera, the Biblia de Jerusalén, the Biblia de Navarra) are still under copyright.

The Spanish text is the Wikisource transcription of the 1836 edition, with its orthography (*á*, *Jesus*, *habia*). The words Torres Amat printed in italics as his own additions are kept as plain text. Where the transcription has no verse anchor or a mistyped one, verses are numbered in sequence. Transcription slips are corrected against the scans, including `deSpertaron` for `despertaron` in Matthew 8:25, `Joseph pu` for `Joseph pues` in Matthew 27:59 and `oira` for `otra` in Luke 17:35. A reading of the whole text corrected some 520 more: misread letters (`homo` for `horno` in Matthew 13:50, `risos` for `ricos` in Luke 6:24), words dropped or changed (*la Ley fue dada* in John 1:17, *te conjuro* in Mark 5:7) and accents as the printing has them (*él*, *mí*, *sí*, *está*, *díjoles*, *¿cómo?*, *¿quién?*, *lábios*, *salísteis*, *habian*). The one-letter words are always accented (*á*, *ó*, *é*), and so are *entónces*, *hé aquí* and *Israél*, as the printing does. Forms the 1836 printing itself uses, such as *immediatamente* or *no lo creis*, are kept. The dashes that close some paragraphs are dropped. The 1836 printing itself skips from Matthew 14:11 “...en una fuente,” to 14:13, so the rest of 14:11 and all of 14:12 are missing in Spanish. [1836 facsimile](https://es.wikisource.org/wiki/Archivo:La_Sagrada_Biblia_(XIII).djvu)

### German

The German text is Allioli's translation from the Vulgate as revised by Augustin Arndt (1914), in the digital edition made by the Familie der Heiligen Herzen Jesu und Mariens (FJM) and served by K-Bibel.de, one XML file per chapter, which follows the Vulgate numbering. Only the German verses are kept: the Latin beside them, the chapter introductions, the notes, the note calls and the cross-references are left out. K-Bibel.de's text writes *ss* after a short vowel, as German has been spelled since 1996 (*dass*, *muss*, *lässt*; *daß* never appears), and keeps *ß* after a long one (*Füßen*, *groß*); the rest keeps the language of 1914, with its own variants (*geheiliget* and *geheiligt*, *Kniee* and *Knie*). Both are kept as K-Bibel.de gives them. One slip is corrected: `Arpharad` for *Arphaxad* in Luke 3:36, as the Vulgate and Allioli's edition of 1839 have it. A check of every word against a German word list and of the punctuation found nothing else to correct. *Schaaren* (Matthew 8:18) and *Specereien* (Mark 16:1), beside the usual *Scharen* and *Spezereien*, are kept: no facsimile of the 1914 printing was at hand to tell a slip from the printing's own spelling.

### Polish

The Polish text is kept as transcribed on Wikisource, including the 1923 orthography (e.g. *jéj*, *woléj*). Where Wikisource marks a misprint, the corrected form is used. Chapter numbers are taken from the sequence of verses, since a few anchors carry the previous chapter's number. The transcription splits Luke 3:28, 4:42 and 19:47 into two verses each; they are joined again.

### French

The French text is the Wikisource transcription of the 1923 Crampon, with its notes and section headings left out. Like the Vulgate, it joins Matthew 17:14–15 and Mark 4:40–41, divides Matthew 17:27 in two and numbers Mark 9:1 as 8:39. Those verses follow the reader's common numbering. Elsewhere its verses keep their own bounds, even where they follow the Vulgate's rather than the Greek's (John 7:20, 10:42, 16:5), and where a section heading falls inside a verse, the text after it stays in that verse (Mark 6:6, John 5:18, 19:17). The 1923 printing sets the verse numbers in the margin, one to a line, and the transcription opens two verses early: Matthew 11:8 begins at *Qu’êtes-vous donc allés voir* and John 5:40 at *et vous ne voulez pas venir*, as the printing has them. Seven guillemets that close a quotation and that the transcription turns the wrong way are corrected (Matthew 21:25; Mark 12:37, 14:45; John 4:50, 6:64, 10:42, 12:36). [Crampon facsimile](https://commons.wikimedia.org/wiki/File:La_Sainte_Bible,_trad_Crampon,_%C3%A9dition_1923.djvu)

### Italian

The Italian text is Parola Viva's digital edition of Martini, which follows the Vulgate numbering. Six reading slips are corrected (`|oro`, `accontarono`, `l'Angolo`, `Silone`, `parificarsi`, `siami`). In eight places the digital text reads *noi* ("we") where the printing has *nol* (*non lo*), which turns a denial into its opposite: Mark 4:27; Luke 22:57, 24:16; John 7:35, 8:55, 9:21 (twice) and 12:42, as in *che noi nol troveremo* (John 7:35). The end of John 11:56 in the printed edition supplies the sentence missing from the digital text, placed here in John 11:57 under the reader's numbering. [Martini facsimile](https://www.e-rara.ch/content/titleinfo/14883025), [p. 325](https://www.e-rara.ch/download/pdf/14913624.pdf#page=56)

### English

The English text is the eBible.org USFM edition of the Douay-Rheims. Strong's numbers and paragraph signs (¶) are removed. The Douay-Rheims follows the Latin Vulgate. In Luke 17:35–36, `keft` in the digital source is corrected to `left`. [Douay-Rheims, Luke 17](https://drbo.org/chapter/49017.htm)

## The Greek words

`words.json` gives the headword (lemma) and the parsing of each of the 64,686 Greek words, from [MACULA Greek](https://github.com/Clear-Bible/macula-greek) (CC BY 4.0), which analyses the SBLGNT itself. [scripts/build_words.py](../scripts/build_words.py) describes the format, ties the words to `greek.json` and stops if the two texts differ: they have the same words in the same order, apart from accents, capitals and the spelling of Moses in John 8:5 (*Μωσῆς* here, *Μωϋσῆς* in MACULA).

The analysis was compared with [MorphGNT](https://github.com/morphgnt/sblgnt), an independent one, which is not used in the site, and John 7:53–8:11, which MorphGNT lacks, was read word by word. The UBS dictionary, which lists its words by verse, was a third check on the headwords. These are the corrections:

- **Headwords:** 286 forms of *αὐτός* ("him, her, them") filed under *ἑαυτοῦ* ("himself"); *δεῖ* ("it is necessary", 33 words) and *δέομαι* ("to beg", 6) filed under *δέω* ("to bind"); *ἐρρέθη* ("it was said", 6) under *ῥέω* ("to flow"); *ἤρχοντο* and *ἤρχετο* ("were coming", John 4:30, 6:17, 8:2) under *ἄρχω*; *ἀπολελυμένην* (Matthew 5:32, Luke 16:18) under *ἀπολείπω*, and *καταβιβασθήσῃ* (Luke 10:15) under *καταβαίνω*. *εἰδώς* ("knowing", 12) under *ὁράω* ("to see"); *παρεῖναι* ("to neglect", Luke 11:42) under *πάρειμι* ("to be present"); *ἀναθήμασιν* ("offerings", Luke 21:5) under *ἀνάθεμα* ("curse"); and *ψιχίων* ("crumbs", 2) under *ψίξ*. *Θαρσέω*, *ἐλεέω*, *ἐλαία*, *μακράν* and *ἱερόν* have one headword each, where MACULA uses two.
- **Parsings:** thirteen words, in Matthew 25:43 and 26:69; Mark 1:5, 8:25 and 14:67; Luke 3:1, 3:33, 9:33, 10:32, 10:39 and 10:42; John 8:4 and 8:9. *Τοῦ πονηροῦ* ("from evil", or "from the Evil One") is "masculine or neuter" in Matthew 5:37 and 6:13 and John 17:15, where the form does not tell.
- **Passive in form, active in sense:** 328 forms of 22 verbs, as *ἀπεκρίθη* ("he answered"), *ἐπορεύθη* ("he went") and *ἐφοβήθη* ("he was afraid"). The card adds "active in meaning" to their parsing. They come from MACULA's codes, read place by place beside the Vulgate, and every passive form of these verbs is included. Two verbs of those codes are left out: *γίνομαι*, since *γενηθήτω* is *fiat* ("be it done", Matthew 6:10), and *δαιμονίζομαι* ("vexed by a devil"). *Μιμνῄσκομαι* ("to remember") is added. Passives of feeling, as *ἐκπλήσσομαι* ("to be astonished"), are not marked.
- **Left out:** the case MACULA gives to some adverbs, and the tense it gives to *ἰδού* and other particles.

Where another form has two readings, the file keeps MACULA's.

## The dictionary

The dictionary is the [UBS Dictionary of the Greek New Testament](https://github.com/ubsicap/ubs-open-license/tree/HEAD/dictionaries/greek), © United Bible Societies, 2023, adapted from the *Semantic Dictionary of Biblical Greek* and from Louw and Nida's *Greek-English Lexicon of the New Testament Based on Semantic Domains*. It is under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so are the files made from it, `public/data/lexicon/{en,es,fr,examples}.json` and `public/data/<gospel>/senses.json`, and the rewordings in `scripts/lexicon_{en,es,fr}.json`; the rest of the repository keeps its own licenses. [scripts/build_lexicon.py](../scripts/build_lexicon.py) describes the format and holds every change:

- **What is kept:** the glosses and the definition of each sense of the 2,940 headwords of the Gospels, with their senses elsewhere in the New Testament. The notes, the semantic domains and the links between entries are left out. Senses with the same words are joined, and so are *λέγω* and *εἶπον*. Of the entry *ὁράω*, *ἰδού* and *ἴδε* keep only the senses they have.
- **Written for this site**, and marked with a 1: *εἰμί* and *μήτι*, which the source has without any sense; *ὁμοιάζω* (Mark 14:70), which it lacks; and a sense "brother, relative" of *ἀδελφός* and "sister, relative" of *ἀδελφή*, for the brothers and sisters of Jesus (and Mary's sister, John 19:25), since the word alone does not tell the degree; and a sense "to overturn" of *ἀναστρέφω*, for the tables of the money changers in John 2:15, where the source follows an edition with another verb, *ἀνατρέπω*.
- **Reworded**, and marked with a 2, after a review one by one for this site: in Spanish, 2,332 senses of 1,432 headwords ([scripts/lexicon_es.json](../scripts/lexicon_es.json)), from the 100 most frequent words, from those that touch on the faith, were badly translated or had misprints, from those that told what the verse means and left out the word it has (for ἄρτος, in “our daily bread”, only “food”), and from those whose glosses were not the same part of speech as the Greek word: the dictionary groups words by concept, and gave the noun μαρτυρία, “testimony”, the gloss of a verb, “to testify”. For these last, the word the Clementine Vulgate has in the same verses helped to choose among the possible translations, and the Greek decided where the two differ. The same faults were then mended in the other languages, after the Spanish texts: 807 senses of 589 headwords in English ([lexicon_en.json](../scripts/lexicon_en.json)) and 1,256 of 896 in French ([lexicon_fr.json](../scripts/lexicon_fr.json)). In many of these, glosses of another part of speech were only left out; no native speaker has checked the new wordings. The words of the verse that the glosses left out were put back in Spanish, and in English and French only those that matter most. Eighteen of these definitions, in the three languages, follow the reading of the Church, where the source's went against it or left it out: the "brothers" of Jesus and the sons of the other Mary (*Ἰάκωβος*, *Ἰούδας*, *Ἰωσήφ*, *Ἰωσῆς*, *Σίμων*), eternal life (*ζωή*), the visions (*ὅραμα*, *ὀπτασία*), Abraham's bosom (*κόλπος*, *Ἀβραάμ*), the Wisdom of God (*σοφία*), the new birth and Baptism (*γεννάω*, *ἄνωθεν*, *βαπτίζω*), and “breaking bread” and the Eucharist (*ἄρτος*, *κλάω*). In every other Spanish definition, "pertinente a" becomes "relativo a" and "marcador de", "indica"; these carry no mark.
- **Given another sense than the source's:** 73 words, those of *ἀδελφός* and *ἀδελφή* among them, where the source's does not fit the verse or, for *Ἰησοῦς* in Luke 10:39 and John 8:9 and *συνείδησις* in John 8:9, is missing. For *νεκρός* in Luke 15:24, “this my son was dead”, it gives “useless”. `MOVED` in the script lists them all, with the reasons.
- **Idioms:** 425 senses, 225 of them in the Gospels, belong to a word only within a phrase, as *γαστήρ* in "to have in the womb". The source opens their definitions with "(an idiom, literally: …)". The script takes that label out and gives these senses a fourth item, and the card says "Here, in an expression". Where the glosses do not have the phrase between brackets, the English and French definitions open with it ("Literally, “to lift up the soul of someone”: …"); in Spanish the glosses have it. Five of these phrases are corrected in French.
- **Supplied**, and marked with a 2: in Spanish and French, three senses of *μόνος* and one of *ὀπίσω*, which the source leaves untranslated; in English, the glosses of two of those senses of *μόνος*; in French, the glosses of two senses of *οὐ*, and one of *βάθος*, left in English.
- **Corrected:** brackets left open, remains of the source's markup, characters that are not seen and a few misprints. The source follows many a Greek word with a list of links that names it again ("derived from *παῖς* 'child', *παῖς*, *τέκνον*"), and such lists are left out. The references in Spanish are written as in the rest of the site (*Mt 5,3*). The wording is otherwise that of the source.

The rewordings were drafted with the help of Claude (Anthropic) and reviewed by Juan Bravo.

The dictionary also lists the words of the New Testament that have each sense, by their place in the verse. It follows another critical edition, so the places do not always match the SBLGNT. A word takes the sense given for its place (93.1% of the words) or, failing that, the only one given to the same headword elsewhere in the verse (2.4%). In 565 places a word has more than one sense, as in *ἄνωθεν* ("from above", "again") in John 3:3, and the file keeps them all. The other 4.4% have none, nearly half of them forms of *εἰμί*.

The card of a word ([src/WordCard.jsx](../src/WordCard.jsx)) shows the sense its verse has first, and folds the others that the Gospels have, each with a link to a verse that has it. Where the file has none for the word, the card lists those of the Gospels and says that the dictionary does not tell. It does not tell which senses are marked with a 1 or a 2: its foot says once that the dictionary is adapted by Euangelia, as the license asks. The names of the parsings in the six languages are in [src/parsing.js](../src/parsing.js), and a test checks that each one is translated. The languages with a dictionary are listed in [src/config.js](../src/config.js) (`LEXICON_LANGUAGES`); the others read the English dictionary, and the card says so.

The verse of each sense is in `public/data/lexicon/examples.json`, for 4,660 of the 6,087 senses: the first verse where the word has that sense, but rather one where it has no other and is said only once. The other 1,427 senses are of the Acts, the Epistles and the Apocalypse. They stay in the files, with no verse, and the card leaves them out, since a reader of the Gospels has no text to see them in. The verses of *εἰμί*, which the dictionary does not place either, were chosen by hand (`OWN_EXAMPLES` in the script).

## Where the Greek and the Latin follow different manuscripts

In some verses the SBLGNT has a word that other Greek manuscripts do not, and the Vulgate, with the translations made from it, goes with the others: in Mark 1:41 Jesus is *ὀργισθείς*, "angry", and beside it *misertus*, "having compassion", for *σπλαγχνισθείς*. Whoever opened the card would take it for a mistake, so the card says it under the sense: "Other manuscripts read *σπλαγχνισθείς*, “moved with compassion”, as the Vulgate does."

It does so in 29 verses, in `public/data/<gospel>/variants.json`: the numbers of the words in the verse, from 0, the same words as the text has them (`here`, which a test compares with `greek.json`), the other reading (`reading`, or `null` where the others have nothing in their place) and what it means in the six languages.

- **Matthew** 11:19, 14:24, 24:36, 24:42, 27:16 and 27:17
- **Mark** 1:41, 6:20, 9:31, 9:40, 10:34 and 11:8
- **Luke** 4:44, 5:39, 9:10, 9:35, 10:42, 11:53, 21:36, 23:15 and 24:17
- **John** 1:18, 1:34, 6:69, 7:50, 8:38, 9:4, 9:35 and 11:31

They were found by comparing the SBLGNT, word by word, with the Byzantine text of Robinson and Pierpont and with the Clementine Vulgate, and each of the other readings is in the SBLGNT's own apparatus, from the repository of the [text](https://github.com/Faithlife/SBLGNT). A rare word may have escaped the comparison. Left without a notice:

- **Small differences**, as names of places (*Gadarenes*, *Gerasenes*) and shades of meaning.
- **Places where the Vulgate stands apart** and those sources show no Greek for it: Luke 2:38 (*Israël*), 11:13 (*spiritum bonum*) and 14:5 (*asinus*); John 10:16 (*ovile*), 12:32 (*omnia*), 21:16 (*agnos*) and 21:22 (*Sic*).
- **Words that the Latin has and the Greek lacks**, which have no card.

The wordings in Spanish, English, French, Italian, German and Polish were drafted with the help of Claude (Anthropic); no native speaker has checked those that are not Spanish.

## The Imitation of Christ

Under the title the page shows one of 50 sentences of the *Imitation of Christ* (Thomas à Kempis, *De imitatione Christi*), in Latin, on Christ, the Gospel and Scripture, chosen at random on each visit. They live in [src/imitatio.json](../src/imitatio.json) with their book, chapter and section. The text is the Latin Wikisource transcription, books I–IV at revisions 193274, 193196, 193197 and 193198, with its spelling (*æ*, *Jesu*, *charitate*) and punctuation. Four transcription slips in the sentences quoted are corrected: `eloquenda` for `eloquentia` (I, 5, 1), `regare` for `regnare` (II, 1, 5), `regnis` for `regni` (II, 11, 1) and `Opertebat` for `Oportebat` (II, 12, 6).

On hover or focus the Latin gives way to a translation in the language of the interface. These translations were made for this site from the Latin, since the historical ones are not all available in the public domain, and are kept beside each sentence (`es`, `en`, `fr`, `it`, `pl`, `de`).

`python3 scripts/check_imitatio.py` downloads those revisions and checks that every sentence appears word for word in its section.

## Verse numbering

Rows follow the Greek verse numbering. The reader aligns the other editions where they group, number or order the text differently.

- Matthew 5:4–5 puts those who mourn before the meek in all columns, following the Greek. The other seven editions print these two beatitudes in the reverse order.
- Matthew 17:14 is split into 17:14–15 (17:15–26 become 17:16–27).
- Mark 4:40 is split into 4:40–41, and Mark 8:39 becomes 9:1 (9:1–49 become 9:2–50; the Polish text follows the Vulgate here too).
- Luke 17:35–37 keeps the women at the mill in 17:35, the two men in the field in 17:36 and the question and answer together in 17:37. The seven editions that join the two scenes and separate the question and answer are divided and joined accordingly.
- John 6:51–52 form 6:51 (6:53–72 become 6:52–71), and John 11:56 is split into 11:56–57 (the Douay-Rheims already divides it there).

In a few places the Vulgate ends a verse a few words earlier or later than the Greek (e.g. Luke 1:32–33, 9:42–44; Matthew 15:5–6, 16:2–3), so a phrase may sit in the neighbouring row.
