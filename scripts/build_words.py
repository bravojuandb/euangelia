"""Build public/data/<gospel>/words.json: the lemma and parsing of each Greek word.

Usage: python3 scripts/build_words.py [--sources DIR] [--out DIR] [--check]

Run scripts/fetch_sources.py and scripts/build_data.py first: the words are
tied to the Greek of public/data/<gospel>/greek.json. The analysis is that of
MACULA Greek (CC BY 4.0), which parses the SBLGNT itself, word by word.

Each file holds:

  lemmas    the headwords of the Gospel, in Greek alphabetical order
  parsings  the parsings, each as words in a fixed order (see PARTS below):
            "noun nominative singular masculine",
            "verb aorist indicative active third singular"; "passive
            deponent" is passive in form and active in sense (DEPONENTS)
  verses    one list per verse, in the order of verses.json, with two numbers
            per word: its place in `lemmas`, then its place in `parsings`

The words of a verse are what spaces separate in greek.json. The script stops
if a verse has other words than MACULA's, or if a correction no longer finds
the words it was written for. --check prints the report without writing files.
"""

import argparse
import collections
import csv
import json
import pathlib
import re
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
BOOKS = {"matthew": "MAT", "mark": "MRK", "luke": "LUK", "john": "JHN"}

CLASSES = {
    "noun": "noun",
    "det": "article",
    "adj": "adjective",
    "pron": "pronoun",
    "num": "numeral",
    "verb": "verb",
    "adv": "adverb",
    "prep": "preposition",
    "conj": "conjunction",
    "ptcl": "particle",
    "intj": "interjection",
}

# The kinds worth telling apart, by part of speech.
TYPES = {
    "noun": {"proper"},
    "adjective": {"possessive"},
    "pronoun": {"personal", "demonstrative", "relative", "interrogative", "indefinite"},
}
# MACULA counts these pronouns as personal; its parsing code tells them apart.
CODE_TYPES = {"C": "reciprocal", "F": "reflexive"}

# What a parsing says, in order. MACULA also gives a case to some adverbs
# (from the adjective they come from) and a tense to ἰδού; they are left out.
DECLINED = ("case", "number", "gender")
PARTS = {
    "noun": DECLINED,
    "article": DECLINED,
    "adjective": ("degree", *DECLINED),
    "pronoun": ("person", *DECLINED),
    "adverb": ("degree",),
}
FINITE = ("tense", "mood", "voice", "person", "number")
MOODS = {
    "infinitive": ("tense", "mood", "voice"),
    "participle": ("tense", "mood", "voice", *DECLINED),
    "": (),  # the Aramaic verbs, which have no Greek parsing
}
PERSONS = {"1": "first", "2": "second", "3": "third"}
# "I" and "you" have a person even where MACULA's code lacks it.
LEMMA_PERSONS = {"ἐγώ": "first", "σύ": "second"}

# Headwords corrected, each checked against MorphGNT and the form itself:
# (MACULA's headword, the right one, how many words, which ones). `which` gets
# the word in lower case and its parsing code.
LEMMA_FIXES = [
    # "Him, her, them" filed under "himself", which has a rough breathing.
    ("ἑαυτοῦ", "αὐτός", 286, lambda form, code: code.startswith("P-") and form.startswith("αὐ")),
    # Three verbs share δέω: "to bind", "it is necessary" and "to beg".
    ("δέω", "δεῖ", 33, lambda form, code: form in ("δεῖ", "δέῃ", "δεῖν")),
    ("δέω", "δέομαι", 6, lambda form, code: form in ("δεήθητε", "ἐδεήθη", "ἐδεῖτο", "ἐδεήθην")),
    # "It was said", not "it flowed".
    ("ῥέω", "λέγω", 6, lambda form, code: form == "ἐρρέθη"),
    ("ἀπολείπω", "ἀπολύω", 2, lambda form, code: form == "ἀπολελυμένην"),
    ("καταβαίνω", "καταβιβάζω", 1, lambda form, code: form == "καταβιβασθήσῃ"),
    # "They were coming" (John 4:30, 6:17, 8:2), not "they were beginning".
    ("ἄρχω", "ἔρχομαι", 3, lambda form, code: form in ("ἤρχοντο", "ἤρχετο")),
    # "Knowing", not "seeing"; "crumbs"; "offerings", not "a curse"; "to
    # neglect", not "to be present": the UBS dictionary tells them apart.
    ("ὁράω", "οἶδα", 12, lambda form, code: form == "εἰδὼς"),
    ("ψίξ", "ψιχίον", 2, lambda form, code: True),
    ("ἀνάθεμα", "ἀνάθημα", 1, lambda form, code: True),
    ("πάρειμι", "παρίημι", 1, lambda form, code: form == "παρεῖναι"),
    # One headword where MACULA uses two for the same word.
    ("ἐλεάω", "ἐλεέω", 15, lambda form, code: True),
    ("μακρός", "μακράν", 2, lambda form, code: code == "ADV"),
    ("θαρρέω", "θαρσέω", 2, lambda form, code: True),
    ("Ἐλαιῶν", "ἐλαία", 2, lambda form, code: True),
    ("ἱερός", "ἱερόν", 27, lambda form, code: code.startswith("N-")),
]

# Parsings corrected: (reference, form): the features the form really has.
PARSING_FIXES = {
    ("MAT 25:43!12", "ἀσθενὴς"): {"case": "nominative"},
    ("MAT 26:69!17", "ἦσθα"): {"voice": "active"},
    ("MRK 8:25!11", "διέβλεψεν"): {"number": "singular"},
    ("MRK 14:67!14", "ἦσθα"): {"voice": "active"},
    # As elsewhere: the names of a man or a region are proper nouns, and "a
    # Levite" is not (John 1:19).
    ("MRK 1:5!7", "Ἰουδαία"): {"type": "proper"},
    ("LUK 3:1!28", "Τραχωνίτιδος"): {"type": "proper"},
    ("LUK 3:33!4", "Ἀδμὶν"): {"type": "proper"},
    ("LUK 9:33!5", "διαχωρίζεσθαι"): {"voice": "middle"},  # like the other presents in -μαι
    ("LUK 10:32!4", "Λευίτης"): {"type": "common"},
    ("LUK 10:39!14", "Ἰησοῦ"): {"type": "proper"},
    ("LUK 10:42!1", "ὀλίγων"): {"number": "plural"},
    ("JHN 8:4!5", "αὕτη"): {"type": "demonstrative"},
    ("JHN 8:9!9", "ἐξήρχοντο"): {"voice": "middle"},
    # "From evil", or "from the Evil One": the form does not say.
    ("MAT 5:37!15", "τοῦ"): {"gender": "masculine or neuter"},
    ("MAT 5:37!16", "πονηροῦ"): {"gender": "masculine or neuter"},
    ("MAT 6:13!11", "τοῦ"): {"gender": "masculine or neuter"},
    ("MAT 6:13!12", "πονηροῦ"): {"gender": "masculine or neuter"},
    ("JHN 17:15!14", "τοῦ"): {"gender": "masculine or neuter"},
    ("JHN 17:15!15", "πονηροῦ"): {"gender": "masculine or neuter"},
}

# Verbs whose passive forms have an active sense: ἀπεκρίθη is "he answered".
# They come from MACULA's codes, which miss a few places; each place was read
# beside the Vulgate. Two that the codes have are left out, γίνομαι (γενηθήτω,
# "fiat", "be it done") and δαιμονίζομαι ("vexed by a devil"), and μιμνῄσκομαι,
# "to remember", is added, as ἀναμιμνῄσκω is there.
DEPONENTS = {
    "ἀγαλλιάω", "ἀναμιμνῄσκω", "ἀνταποκρίνομαι", "ἀποκρίνομαι", "ἀπολογέομαι", "αὐλίζομαι", "βούλομαι",
    "δέομαι", "διαλέγομαι", "δύναμαι", "ἐμβριμάομαι", "ἐνθυμέομαι", "ἐπαισχύνομαι", "ἐπιμελέομαι",
    "μεταμέλομαι", "μιμνῄσκομαι", "παρακαθέζομαι", "πορεύομαι", "σπλαγχνίζομαι", "συγχαίρω", "φοβέομαι",
    "χαίρω",
}

# Words the two texts spell differently: the reader's and MACULA's.
SPELLINGS = {("JHN 8:5!5", "μωσησ", "μωυσησ")}


def nfc(text):
    return unicodedata.normalize("NFC", text)


def letters(word):
    """The bare letters of a word: no accents, capitals, signs or final sigma."""
    plain = unicodedata.normalize("NFD", word.lower())
    return "".join(c for c in plain if c.isalpha() and c != "ʼ").replace("ς", "σ")


def read_macula(path):
    """MACULA's rows on the four Gospels: {(book, chapter, verse): [row, …]}."""
    verses = collections.defaultdict(list)
    with path.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file, delimiter="\t", quoting=csv.QUOTE_NONE):
            match = re.fullmatch(r"(\w+) (\d+):(\d+)!(\d+)", row["ref"])
            if match and match[1] in BOOKS.values():
                verse = verses[match[1], int(match[2]), int(match[3])]
                verse.append(row)
                if int(match[4]) != len(verse):
                    raise SystemExit(f"{row['ref']}: MACULA's words are not in order")
    return verses


def correct(verses):
    """Applies the corrections to MACULA's rows, and checks that each is used."""
    counts = [0] * len(LEMMA_FIXES)
    pending = dict(PARSING_FIXES)
    for rows in verses.values():
        for row in rows:
            # "οὕτω(ς)" is filed as οὕτω.
            row["lemma"] = given = re.sub(r"\(.*\)", "", nfc(row["lemma"]))
            form = nfc(row["text"])
            for i, (wrong, right, _, which) in enumerate(LEMMA_FIXES):
                if given == wrong and which(form.lower(), row["morph"]):
                    row["lemma"] = right
                    counts[i] += 1
            row.update(pending.pop((row["ref"], form), {}))
    for (wrong, right, expected, _), count in zip(LEMMA_FIXES, counts):
        if count != expected:
            raise SystemExit(f"{wrong} -> {right}: {count} words corrected, {expected} expected")
    if pending:
        raise SystemExit(f"parsings to correct not found: {list(pending)}")


def parsing(row):
    code = row["morph"].split("-")
    # A noun by its code is a noun, though its column says it began as an
    # adjective (χήρα, "widow").
    noun = code[0] == "N" and row["class"] == "adj"
    word_class = "noun" if noun else CLASSES[row["class"]]
    kind = CODE_TYPES.get(code[0], row["type"]) if word_class == "pronoun" else row["type"]
    features = dict(row)
    if word_class == "pronoun" and code[0] in ("P", "F", "S"):
        # The person is only in the code: P-1GS, F-3ASM.
        features["person"] = LEMMA_PERSONS.get(row["lemma"]) or PERSONS.get(code[1][0], "")
        if kind == "personal" and features["person"]:
            features["gender"] = ""  # "I" and "you" have none
    if word_class == "verb":
        parts = MOODS.get(row["mood"], FINITE)
        if row["voice"] == "passive" and row["lemma"] in DEPONENTS:
            features["voice"] = "passive deponent"
    else:
        parts = PARTS.get(word_class, ())
    if kind in TYPES.get(word_class, ()) or kind in CODE_TYPES.values():
        word_class = f"{word_class} {kind}"
    return " ".join([word_class, *(features[part] for part in parts if features[part])])


def build(gospel, macula, data):
    book = BOOKS[gospel]
    verses = json.loads((data / gospel / "verses.json").read_text(encoding="utf-8"))
    texts = json.loads((data / gospel / "greek.json").read_text(encoding="utf-8"))
    analysed = []
    for (chapter, verse), text in zip(verses, texts, strict=True):
        words = text.split()
        rows = macula.pop((book, chapter, verse), [])
        if len(words) != len(rows):
            raise SystemExit(f"{gospel} {chapter}:{verse}: {len(words)} words, {len(rows)} in MACULA")
        for word, row in zip(words, rows):
            pair = letters(word), letters(row["text"])
            if pair[0] != pair[1] and (row["ref"], *pair) not in SPELLINGS:
                raise SystemExit(f"{row['ref']}: {word} is {row['text']} in MACULA")
        analysed.append([(row["lemma"], parsing(row)) for row in rows])

    lemmas = sorted({lemma for words in analysed for lemma, _ in words}, key=lambda w: (letters(w), w))
    parsings = sorted({parsed for words in analysed for _, parsed in words})
    lemma_index = {lemma: i for i, lemma in enumerate(lemmas)}
    parsing_index = {parsed: i for i, parsed in enumerate(parsings)}
    return {
        "lemmas": lemmas,
        "parsings": parsings,
        "verses": [
            [n for lemma, parsed in words for n in (lemma_index[lemma], parsing_index[parsed])]
            for words in analysed
        ],
    }


def write_words(words, path):
    """One line for each list of names, and one per verse."""
    compact = {"ensure_ascii": False, "separators": (",", ":")}
    verses = ",\n".join(json.dumps(verse, **compact) for verse in words["verses"])
    path.write_text(
        f'{{\n"lemmas":{json.dumps(words["lemmas"], **compact)},\n'
        f'"parsings":{json.dumps(words["parsings"], **compact)},\n'
        f'"verses":[\n{verses}\n]\n}}\n',
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    here = pathlib.Path(__file__).resolve().parent
    parser.add_argument("--sources", type=pathlib.Path, default=here / "sources")
    parser.add_argument("--out", type=pathlib.Path, default=ROOT / "public" / "data")
    parser.add_argument("--check", action="store_true", help="report only, do not write files")
    args = parser.parse_args()

    macula = read_macula(args.sources / "lexicon" / "macula.tsv")
    correct(macula)
    built = {gospel: build(gospel, macula, args.out) for gospel in BOOKS}
    if macula:
        raise SystemExit(f"verses only in MACULA: {list(macula)}")
    for gospel, words in built.items():
        count = sum(len(verse) for verse in words["verses"]) // 2
        print(f"{gospel}: {count} words, {len(words['lemmas'])} lemmas, {len(words['parsings'])} parsings")
        if not args.check:
            write_words(words, args.out / gospel / "words.json")


if __name__ == "__main__":
    main()
