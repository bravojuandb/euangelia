"""Build the Greek dictionary of the reader from that of the UBS.

Usage: python3 scripts/build_lexicon.py [--sources DIR] [--out DIR] [--check]

Run scripts/fetch_sources.py and scripts/build_words.py first. The source is
the UBS Dictionary of the Greek New Testament (CC BY-SA 4.0), and so the files
written here are under that license too:

  public/data/lexicon/<language>.json
      {headword: [[glosses, definition], …]}: the senses of each headword of
      words.json, in the same order in every language. A third item tells
      where a text is not the dictionary's: 1, a sense written for this site;
      2, one of the dictionary reworded here; 0, neither, before a fourth. A
      fourth, 1, tells that the word has the sense in an idiom
  public/data/lexicon/examples.json
      {headword: ["matthew/1/20", …]}: a verse of the Gospels that has each
      sense, in the order of the files above, or null where none has it
  public/data/<gospel>/senses.json
      one list per verse, in the order of verses.json, with one entry per
      Greek word: the number of its sense there, counted from 1; a list of
      them where the dictionary gives several; or 0 where it does not say

The dictionary lists the words of the New Testament that have each sense, by
their place in the verse, but follows an edition that is not the SBLGNT. A
word takes the sense given for its place. If there is none, it takes the one
the dictionary gives to the same headword elsewhere in the verse, when no
other word has taken it and there is only one. MOVED has the last word.

The texts reworded here are in scripts/lexicon_<language>.json, as {headword:
{sense: [glosses, definition]}}, where null keeps the dictionary's.
--check writes nothing.
"""

import argparse
import collections
import json
import pathlib
import re

from build_words import BOOKS, ROOT, letters, nfc

LANGUAGES = ("en", "es", "fr")
BOOK_NUMBERS = {"matthew": 40, "mark": 41, "luke": 42, "john": 43}

# Headwords of words.json that the dictionary files under another one, and
# does not list among its alternates. The places it gives confirm each.
HEADWORDS = {
    "ἀνέχομαι": "ἀνέχω",
    "ἅλα": "ἅλς",
    "Βηθσαϊδάν": "Βηθσαϊδά",
    "δεσμόν": "δεσμός",
    "ἐκτενέστερον": "ἐκτενής",
    "ἔσθω": "ἐσθίω",
    "εὐκοπώτερος": "εὔκοπος",
    "Ζηλωτής": "ζηλωτής",
    "Ἰωβήλ": "Ἰωβήδ",
    "Κορβᾶν": "κορβᾶν",
    "λεμά": "λαμά",
    "Μαριάμ": "Μαρία",
    "μόνον": "μόνος",
    "Ναζαρέθ": "Ναζαρά",
    "Ναζαρέτ": "Ναζαρά",
    "οὔ": "οὐ",
    "περισσότερον": "περισσός",
    "πετρῶδες": "πετρώδης",
    "πυκνά": "πυκνός",
    "τάχιον": "ταχύς",
    "τοὔνομα": "ὄνομα",
    "τρίτον": "τρίτος",
    "ὕστερον": "ὕστερος",
    "Φαρές": "Φάρες",
}
# The dictionary has εἶπον, "I said", apart from λέγω.
ALSO = {"λέγω": "εἶπον"}
# "Behold!" is filed under "to see": only its own senses are kept.
ONLY_USED = {"ἰδού", "ἴδε"}

# Entries written for this site. The dictionary has εἰμί and μήτι with no
# senses at all, and lacks ὁμοιάζω, a reading of the SBLGNT in Mark 14:70.
OWN_ENTRIES = {
    "εἰμί": {
        "en": [
            ("to be", "to have a quality or an identity, as in “X is Y”"),
            ("to be, to be found", "to be in a place or in a situation"),
            ("to exist, there is", "to have existence"),
            ("to happen, to take place", "to come about, said of events"),
            ("to mean", "to be the same as, or to stand for, something else"),
            ("to belong to, to be of", "to be someone's, or to come from somewhere"),
        ],
        "es": [
            ("ser", "tener una cualidad o una identidad, como en «X es Y»"),
            ("estar, encontrarse", "hallarse en un lugar o en una situación"),
            ("existir, haber", "tener existencia"),
            ("suceder, tener lugar", "producirse, dicho de un hecho"),
            ("significar, querer decir", "equivaler a otra cosa o representarla"),
            ("pertenecer a, ser de", "ser propio de alguien o proceder de un lugar"),
        ],
        "fr": [
            ("être", "avoir une qualité ou une identité, comme dans « X est Y »"),
            ("être, se trouver", "être dans un lieu ou dans une situation"),
            ("exister, il y a", "avoir l'existence"),
            ("arriver, avoir lieu", "se produire, en parlant d'un fait"),
            ("signifier, vouloir dire", "équivaloir à autre chose ou le représenter"),
            ("appartenir à, être de", "être à quelqu'un ou provenir d'un lieu"),
        ],
    },
    "μήτι": {
        "en": [("surely not?, can it be?", "a word that opens a question expecting the answer “no”, or in doubt")],
        "es": [("¿acaso?, ¿será que…?", "partícula que abre una pregunta que espera un «no», o que expresa duda")],
        "fr": [("est-ce que… ?, serait-ce… ?", "particule ouvrant une question qui attend « non », ou qui exprime un doute")],
    },
    "ὁμοιάζω": {
        "en": [("to be like, to resemble", "to have a likeness to someone or something")],
        "es": [("parecerse, ser semejante", "tener semejanza con alguien o con algo")],
        "fr": [("ressembler, être semblable", "avoir une ressemblance avec quelqu'un ou quelque chose")],
    },
}

# A verse for each sense of an entry above whose places are not known.
OWN_EXAMPLES = {
    "εἰμί": [
        "matthew/3/17",  # "this is my beloved Son"
        "matthew/2/15",  # "and he was there until the death of Herod"
        "matthew/22/23",  # "who say there is no resurrection"
        "matthew/24/3",  # "when shall these things be?"
        "matthew/9/13",  # "learn what this meaneth"
        "matthew/5/3",  # "theirs is the kingdom of heaven"
    ],
}

# Senses added to an entry of the dictionary, after its own. The word alone
# does not tell the degree: Lot is Abraham's ἀδελφός, and his nephew (Gen 13:8).
# In John 2:15 the dictionary's edition has ἀνέτρεψεν, from another verb.
ADDED_SENSES = {
    "ἀδελφός": {
        "en": ("brother, relative", "a man of the same family, a brother or another relative; the word alone "
               "does not tell the degree"),
        "es": ("hermano, pariente", "hombre de la misma familia, hermano u otro pariente; la palabra sola no "
               "dice el grado"),
        "fr": ("frère, parent", "homme de la même famille, frère ou autre parent ; le mot seul ne dit pas le "
               "degré"),
    },
    "ἀδελφή": {
        "en": ("sister, relative", "a woman of the same family, a sister or another relative; the word alone "
               "does not tell the degree"),
        "es": ("hermana, parienta", "mujer de la misma familia, hermana u otra pariente; la palabra sola no "
               "dice el grado"),
        "fr": ("sœur, parente", "femme de la même famille, sœur ou autre parente ; le mot seul ne dit pas le "
               "degré"),
    },
    "ἀναστρέφω": {
        "en": ("to overturn, to overthrow", "to turn over, or throw to the ground, what was standing"),
        "es": ("volcar, derribar", "poner boca abajo o echar por tierra lo que estaba en pie"),
        "fr": ("renverser", "retourner ou jeter à terre ce qui était debout"),
    },
}

# Words given another sense than the dictionary's: (headword, verses, senses),
# where ADDED is the sense of ADDED_SENSES. A number after them tells which of
# the word's places in the verse is meant, from 0; without it, all of them.
ADDED = -1
MOVED = [
    # The brothers and sisters of Jesus, and Mary's sister.
    ("ἀδελφός", "matthew 12:46,47,48; 13:55; mark 3:31,32,33; 6:3; luke 8:19,20; john 2:12; 7:3,5,10", [ADDED]),
    ("ἀδελφή", "matthew 13:56; mark 6:3; john 19:25", [ADDED]),
    # The mother of Jesus is not that of James and Joses: this is "the other
    # Mary", who is not Mary Magdalene either, named beside her. Her James is
    # the Less (Mark 15:40), not the son of Zebedee.
    ("Μαρία", "mark 6:3", [1]),
    ("Μαρία", "matthew 27:61; 28:1", [4]),
    ("Ἰάκωβος", "mark 16:1; luke 24:10", [4]),
    # The dictionary's edition does not name Jesus in these verses.
    ("Ἰησοῦς", "luke 10:39; john 8:9", [1]),
    # "To loose", twice in the verse, and the first time taken for a knot.
    ("λύω", "matthew 16:19", [6]),
    # "From the Evil One", or "from evil"; then the one Mark calls Satan (4:15)
    # and Luke the devil (8:12); then the "evil eye" of the envious.
    ("πονηρός", "matthew 5:37; 6:13; john 17:15", [5, 1]),
    ("πονηρός", "matthew 13:19", [5]),
    ("πονηρός", "matthew 20:15", [6]),
    # "The tradition of the elders": those of old.
    ("πρεσβύτερος", "matthew 15:2; mark 7:3,5", [2]),
    # Words the dictionary takes there for another of their senses, or for
    # another as well.
    ("ἀκούω", "matthew 2:9", [1]),  # "having heard the king", not "to listen carefully"
    ("ἀσπάζομαι", "matthew 5:47", [1]),  # "if you salute your brethren only", not "to welcome"
    ("χορτάζω", "matthew 14:20; 15:37; luke 9:17", [2]),  # "and were filled", not "to fill" others; as in Mark 8:8
    ("οὐρανός", "matthew 16:17", [2]),  # "my Father who is in heaven", not "God"; as in 6:9
    ("ξένος", "matthew 27:7", [2]),  # "a burying place for strangers", not "unheard of"
    ("ἀρχή", "luke 1:2", [2]),  # "from the beginning", not "simple truth"; as in John 15:27
    ("ταπεινόω", "luke 3:5", [1]),  # "every mountain shall be brought low", and nobody humbled
    ("ὀνομάζω", "luke 6:13", [1]),  # "whom also he named apostles", not "to pronounce a name"
    ("ἅπτω", "luke 8:16", [1]),  # "no man lighting a candle", not "to touch"
    ("λαμβάνω", "luke 9:39", [1]),  # "a spirit seizeth him", not "to take advantage of"
    ("εἶδος", "luke 9:29", [1]),  # "the shape of his countenance was altered", and not "sight" as well
    ("παντελής", "luke 13:11", [2]),  # "she could not look upwards at all", and not "forever"
    ("ἀνταποδίδωμι", "luke 14:14", [1]),  # "recompense shall be made thee", and nobody punished
    ("νεκρός", "luke 15:24,32", [1]),  # "this my son was dead", not "useless"
    ("δικαιόω", "luke 18:14", [1]),  # "this man went down justified", not "proved right"
    ("λείπω", "luke 18:22", [3]),  # "yet one thing is wanting to thee": to do, not to possess
    ("ἐξομολογέω", "luke 22:6", [1]),  # Judas "promised", and did not "praise"
    ("ὁρίζω", "luke 22:22", [1]),  # "according to that which is determined", not "to assign a task"
    ("ὄνομα", "john 1:12; 2:23; 17:6,26", [1]),  # "his name", "thy name", not "person" or "reputation"
    ("ὁδός", "john 1:23", [1]),  # "make straight the way of the Lord", not "Christian way of life"
    ("μαρτυρέω", "john 5:32", [1]),  # "the witness which he witnesseth of me", not "to speak well of"
    ("κρίνω", "john 8:15,16", [6]),  # "you judge according to the flesh", not "to make up one's mind"
    ("υἱός", "john 19:26", [1]),  # "behold thy son", not "my dear friend"
    ("καλῶς", "mark 16:18", [7]),  # "and they shall recover", and not "well" in general as well
    # "Before thy face", said as in Matthew 11:10.
    ("πρό", "mark 1:2; luke 10:1", [6]),
    ("πρόσωπον", "mark 1:2; luke 10:1", [9]),
    ("ἀναστρέφω", "john 2:15", [ADDED]),
    ("συνείδησις", "john 8:9", [2]),  # "convicted by their conscience", which the dictionary's edition lacks
    ("καρδία", "john 12:40", [5], 0),  # "he hath hardened their heart"; then "nor understand with their heart", 1
]

# Texts supplied or corrected here: {language: {sense: (glosses, definition)}};
# None keeps the dictionary's. The first four lack a translation in the source.
TEXTS = {
    "en": {
        "003345001004000": (["only if"], None),
        "003345001005000": (["but only"], None),
    },
    "es": {
        "003345001003000": (
            ["solo", "solamente", "excepto"],
            "partícula que señala que un elemento representa un número limitado de entidades",
        ),
        "003345001004000": (
            ["solo si"],
            "partícula que señala una proposición como condición, y así limita el alcance de lo dicho antes al "
            "hacerlo depender de otro hecho",
        ),
        "003345001005000": (
            ["pero solo"],
            "partícula que señala una proposición como contraste, y así limita el alcance de lo dicho antes",
        ),
        "003601001003000": (
            ["después de"],
            "marcador de un punto en el tiempo estrechamente asociado con otro anterior",
        ),
    },
    "fr": {
        "003345001003000": (
            ["seulement", "seul", "excepté"],
            "particule indiquant qu'un élément représente un nombre limité d'entités",
        ),
        "003345001004000": (
            ["seulement si"],
            "particule indiquant qu'une proposition est une condition, et limitant ainsi la portée de ce qui "
            "précède en le faisant dépendre d'un autre événement",
        ),
        "003345001005000": (
            ["mais seulement"],
            "particule indiquant qu'une proposition fait contraste, et limitant ainsi la portée de ce qui précède",
        ),
        "003601001003000": (
            ["après"],
            "marqueur d'un moment étroitement associé à un moment antérieur",
        ),
        "000898001005000": (["puissances d'en bas"], None),
        "003661001003000": (["non"], None),
        "003661001004000": (["en aucun cas", "certainement pas"], None),
    },
}

# Slips of the source, corrected wherever they appear: (wrong, right). Those
# of its brackets that follow a rule are mended by balance().
SLIPS = {
    "en": [
        ("(shortened form of [c] literally, forty days)", "(literally: forty days)"),
        ("37 A.D.; compare", "37 A.D."),
        ("‘in truth’ ‘upon truth’ and ‘according to truth’", "in truth, upon truth, and: according to truth"),
        ("forty days and forty nights, forty days, respectively", "forty days and forty nights, or: forty days"),
        ("night and day, day and night, day and day, respectively", "night and day, or: day and night"),
        ("night and day, day and night, respectively", "night and day, or: day and night"),
        ("φίλος and φίλη, φίλος and φίλος", "φίλος and φίλη"),
        ("βρέχω in βρέχω, βροχή, ὑετός", "βρέχω"),
    ],
    "es": [
        ("con el fin de atacar' planear", "con el fin de atacar') planear"),
        ("'víbora' una persona", "'víbora') una persona"),
        ("'asombro' experimentar", "'asombro') experimentar"),
        ("ver Καρυῶτος el traidor", "ver Καρυῶτος), el traidor"),
        ("κληρονομέω 'heredar)", "κληρονομέω 'heredar')"),
        ("(derivado de Μαγδαλά, una mujer de Magdala", "(derivado de Μαγδαλά) una mujer de Magdala"),
        ("desde el cuerpo' expresiones", "desde el cuerpo') expresiones"),
        ("([forma abreviada de (3)] literalmente, 'cuarenta días')", "(literalmente: 'cuarenta días')"),
        ("'malo') κακός, κακῶς)", "'malo')"),
        ("en lengua griego", "en lengua griega"),
        ("Samαμάρεια", "Σαμάρεια"),
        ("φίλος y φίλη, φίλος y φίλος", "φίλος y φίλη"),
        ("βρέχω en βρέχω, βροχή, ὑετός", "βρέχω"),
    ],
    "fr": [
        ("comparerυἱός", "comparer υἱός"),
        ("\"en vérité\", \"sur la vérité\" et \"selon la vérité\"",
         "en vérité, sur la vérité, et : selon la vérité"),
        ("quarante jours et quarante nuits, quarante jours", "quarante jours et quarante nuits, ou : quarante jours"),
        ("nuit et jour, jour et nuit, jour et jour", "nuit et jour, ou : jour et nuit"),
        ("le NTconcerne", "le NT concerne"),
        ("(dérivé de Μαγδαλά, femme de Magdala", "(dérivé de Μαγδαλά) femme de Magdala"),
        ("\"salaire d’un soldat\" le résultat", "\"salaire d’un soldat\") le résultat"),
        ("([forme abrégée de (3)] littéralement", "(littéralement"),
        ("((", "("),
        ("ἐκκεντέω>} \"piquer\", ἐκκεντέω", "ἐκκεντέω \"piquer\""),
        (" τὰ ἐνόντα δότε ἐλεημοσύνην donnez en aumône ce qui est à l'intérieur (de vos assiettes et coupes) "
         "|sLUK.11:41|s*", ""),
        (" πορεύεσ θε οὖν ἐπὶ τὰς διεξόδους τῶν ὁδῶν Allez donc là où les rues principales sortent de la ville", ""),
        ("[verbe au conditionnel]", "(marque le conditionnel)"),
        ("φίλος et φίλη, φίλος et φίλος", "φίλος et φίλη"),
        ("βρέχω dans βρέχω, βροχή, ὑετός", "βρέχω"),
        ("ἄν \"toujours\", 'ἄν, ἐάν pour", "ἄν \"toujours\", pour"),
        # The chapter had become a link to the word of the same number.
        ("voir Deutéronome ἀξιόω-10", "voir Dt 25,5–10"),
    ],
}

# How every Spanish definition is worded: "relativo a" for "pertinente a", and
# "indica" for "marcador de".
WORDING = {
    "en": [],
    "es": [
        (r"\bpertinente (?=al?\b)", "relativo "),
        (r"\bpertinente con\b", "relativo a"),
        (r"\b(?:un )?marcador de(l?) ", lambda match: "indica el " if match[1] else "indica "),
        (r"^marcador enfático de ", "indica con énfasis una "),
        (r"^marcador relativamente débil de ", "indica, sin mucha fuerza, "),
    ],
    "fr": [],
}

# An idiom by its English definition: "(an idiom, literally: to have in the
# womb) to be in a state of pregnancy". The card says that it is one.
IDIOM = re.compile(r"[^:(]*\b(?:idioms?|idiomatic \w+|expressions?)\b(?:,[^:]*)?(?:,? ?literally|:)")
# Where its literal words begin, what is said after them, what joins two of
# them, and how a definition opens with them.
LITERAL = {
    "en": (r"literally|idiom(?=:)", r",? respectively$|, a Latinism$|, (?:equivalent in|and closely related) .*$",
           r",? (or possibly|or|and): ", "“{}”", "Literally, {}"),
    "fr": (r"littéralement(?: veut dire)?|idiome(?= :)",
           r"^et respectivement : |,? latinisme$|, (?:équivalent|en lien étroit) .*$",
           r",? (ou probablement|ou|et) ?: ", "« {} »", "Littéralement, {}"),
}

# References inside the definitions: the books they name, and how each
# language joins chapter and verse.
ABBREVIATIONS = {
    "en": {4: "Num", 5: "Deut", 40: "Matt", 41: "Mark", 42: "Luke", 43: "John", 44: "Acts", 45: "Rom",
           56: "Titus", 58: "Heb", 59: "Jas", 66: "Rev"},
    "es": {4: "Nm", 5: "Dt", 40: "Mt", 41: "Mc", 42: "Lc", 43: "Jn", 44: "Hch", 45: "Rm",
           56: "Tt", 58: "Hb", 59: "St", 66: "Ap"},
    "fr": {4: "Nb", 5: "Dt", 40: "Mt", 41: "Mc", 42: "Lc", 43: "Jn", 44: "Ac", 45: "Rm",
           56: "Tt", 58: "He", 59: "Jc", 66: "Ap"},
}
SEPARATORS = {"en": ":", "es": ",", "fr": ","}

# The dictionary's own markup: {L:word<…>}[a], a link to a sense; {D:…}, to a
# domain; {N:…}, to a note; {S:…}, a reference.
LINK = r"\{[LD]:[^}]*\}(?:\[[a-z]\])?"
LINKS = rf"(?:\s*(?:[,;]|\by\b|\band\b|\bet\b)?\s*{LINK})+"
PLAIN_LINK = r"\{L:[^}]*\}(?!\[)"
GREEK = r"\u0370-\u03ff\u1f00-\u1fff"
QUOTED = r"""\s*(?:'[^']*'|‘[^’]*’|“[^”]*”|"[^"]*"|«[^»]*»)"""
# "X 'to love', Y, X, but…": a list that names again the word just named only
# says where to look it up. A list of other words, "Mary and Martha", stays.
REPEATED = re.compile(rf"""
    (
        (?:\{{L:|\b)([{GREEK}]+)(?:<[^}}]*\}})?(?:\[[a-z]\])?  # the word, X
        (?:\s(?:y|and|et)\s\{{L:[^}}]*\}}(?:\[[a-z]\])?)?       # "and Z"
    )
    (
        (?<=\])\s*(?=\{{L:)
        | {QUOTED}\s*,?                                      # its meaning
        | (?:(?:{QUOTED})?[^{{}}(){GREEK}]{{1,60}}?)?,       # the same, without quotes
    )
    (?:\s*{PLAIN_LINK}\s*,)*\s*\{{L:\2<[^}}]*\}}(?!\[)(?:\s*,\s*{PLAIN_LINK})*
    (?!\s*['‘“"«]\w)                                       # and not "X 'to like'"
""", re.VERBOSE)
CLEANING = [
    (r"[\u200b-\u200f\u2060\ufeff]", ""),  # characters that are not seen
    (r"\{N:\d+\}", ""),
    (REPEATED, lambda match: match[1] + match[3].rstrip(",")),
    # "(derived from X 'to love', X, Y)": the links after the meaning only
    # repeat where to look, as do those alone between brackets.
    (rf"\s*\({LINKS}\s*\)", ""),
    (rf"(?<=['’\"”»]){LINKS}\s*(?=\))", ""),
    (r",?\s*\{D:[^}]*\}", ""),
    (r"\{L:([^<}]*)(?:<[^>]*>)?\}", r"\1"),
    (r"\{([^{}:]*)\}", r"\1"),
    (r"(?<=\w)\[[a-z]\]", ""),
]


def reference(match, language):
    """{S:04000100300042} is Matthew 1:3. Two codes are two verses, or a range."""
    named = []
    for code in re.findall(r"\d{14}", match[1]):
        book, chapter, verse = int(code[:3]), int(code[3:6]), int(code[6:9])
        named.append(f"{ABBREVIATIONS[language][book]} {chapter}{SEPARATORS[language]}{verse}")
    if "-" in match[1]:
        return f"{named[0]}–{verse}"
    return "; ".join(named)


def balance(text):
    """Mends a bracket left open at the end, or never opened at the start."""
    opened = []
    for i, char in enumerate(text):
        if char == "(":
            opened.append(i)
        elif char == ")" and opened:
            opened.pop()
        elif char == ")":
            return text[:-1] if i == len(text) - 1 else balance(f"({text}")
    if opened and opened[0] > 0:
        return text + ")" * len(opened)
    return text


# A definition ends without a period, unless it is that of an abbreviation.
ABBREVIATED = re.compile(r"(?:\betc|\b[ABad]\. ?[CD]|\bJ\. ?-?C)$")

used_slips = set()


def clean(text, language):
    text = nfc(text or "")
    if text.startswith("[Glosses"):  # a gloss never written
        return ""
    for pattern, replacement in CLEANING:
        text = re.sub(pattern, replacement, text)
    text = re.sub(r"\{S:([\d -]+)\}", lambda match: reference(match, language), text)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r" ([,.)])", r"\1", text).replace("( ", "(").replace(",,", ",")
    text = re.sub(r",(?=[’”])", "", text)  # ‘sword,’
    for wrong, right in SLIPS[language]:
        if wrong in text:
            used_slips.add((language, wrong))
            text = text.replace(wrong, right)
    text = text.strip().rstrip(".,")
    return balance(f"{text}." if ABBREVIATED.search(text) else text)


def read_dictionary(path):
    """{headword: [meaning, …]} and {alternate form: headword}."""
    entries, alternates = {}, {}
    for entry in json.loads(path.read_text(encoding="utf-8")):
        headword = nfc(entry["Lemma"])
        entries[headword] = [m for base in entry["BaseForms"] for m in base["LEXMeanings"]]
        for forms in entry["AlternateLemmas"]:
            for form in forms.split("|"):
                alternates[nfc(form.strip())] = headword
    return entries, alternates


def text_of(meaning, language, given=None):
    """The glosses, as one string, and the definition of a sense; and a 2, if reworded here.

    `given` stands in for TEXTS: (None, None) gives the dictionary's own words.
    """
    senses = meaning["LEXSenses"]
    glosses = senses[0]["Glosses"] or [] if senses else []
    definition = senses[0]["DefinitionShort"] if senses else ""
    given = given or TEXTS[language].get(meaning["LEXID"], (None, None))
    glosses = [clean(gloss, language) for gloss in given[0] or glosses]
    definition = clean(given[1] or definition, language)
    for pattern, replacement in WORDING[language]:
        definition = re.sub(pattern, replacement, definition)
    return [", ".join(filter(None, glosses)), definition, *([2] if any(given) else [])]


def opening(definition):
    """The bracket that opens a definition, or all of it if none does, and the rest."""
    depth = 0
    for i, char in enumerate(definition):
        depth += (char == "(") - (char == ")")
        if depth == 0 and definition[0] == "(":
            return definition[1:i], definition[i + 1:].strip()
    return definition, ""


def without_label(glosses, definition, language):
    """The definition of an idiom, without "(an idiom, literally: …)".

    The literal words stay where the glosses do not have them, between
    brackets: "womb (to have in the womb = to be with child)". All the Spanish
    glosses of the Gospels have them, or do not need them.
    """
    label, rest = opening(definition)
    if language not in LITERAL or "(" in glosses:
        return rest
    start, after, joined, quoted, opened = LITERAL[language]
    words = re.sub(after, "", re.split(start, label, maxsplit=1)[1].strip(" ,;:"))
    parts = re.split(joined, words)
    parts[::2] = [quoted.format(part.strip("'‘’“”\"«» ")) for part in parts[::2]]
    literal = opened.format(" ".join(parts))
    return f"{literal}{' :' if language == 'fr' else ':'} {rest}" if rest else literal


def verses_in(text):
    """"matthew 12:46,47; 13:55; mark 3:31" as (gospel, chapter, verse)."""
    for part in text.split("; "):
        *named, numbers = part.split(" ")
        gospel = named[0] if named else gospel
        chapter, verses = numbers.split(":")
        for verse in verses.split(","):
            yield gospel, int(chapter), int(verse)


def places(meaning):
    """Where a sense is used in the Gospels, as (book, chapter, verse, word)."""
    for code in meaning["LEXReferences"] or []:
        if int(code[:3]) in BOOK_NUMBERS.values():
            # The words of a verse are numbered 2, 4, 6…
            yield int(code[:3]), int(code[3:6]), int(code[6:9]), int(code[9:14]) / 2


def senses_of(lemma, entries, alternates):
    """The meanings of a headword, each with the places that have it."""
    headword = lemma if lemma in entries else HEADWORDS.get(lemma) or alternates.get(lemma)
    if lemma in OWN_ENTRIES:
        return [[None, set()] for _ in OWN_ENTRIES[lemma]["en"]]
    senses = []  # [meaning, its places]
    texts, articles = {}, {}
    for meaning in entries.get(headword, []):
        # A few senses repeat another's words: they are one for the reader.
        text = tuple(text_of(meaning, "en", (None, None)))
        if text not in texts:
            texts[text] = len(senses)
            articles.setdefault(meaning["LEXEntryCode"], len(senses))
            senses.append([meaning, set()])
        senses[texts[text]][1].update(places(meaning))
    for meaning in entries.get(ALSO.get(lemma), []):
        # The same article of the lexicon under the two headwords.
        code = meaning["LEXEntryCode"]
        if code not in articles:
            articles[code] = len(senses)
            senses.append([meaning, set()])
        senses[articles[code]][1].update(places(meaning))
    if lemma in ADDED_SENSES:
        senses.append([None, set()])
    return senses


def number(found):
    """One entry of senses.json: 0, a sense from 1, or a list of them."""
    if len(found) == 1:
        return found[0] + 1
    return [sense + 1 for sense in found] or 0


def place_senses(words, lexicon, tally):
    """The senses of the words of a verse. `words`: [(headword, place), …]."""
    exact = [
        [i for i, (_, places_) in enumerate(lexicon[lemma]) if place in places_] for lemma, place in words
    ]
    result = []
    for (lemma, place), found in zip(words, exact):
        if found:
            tally["in its place"] += 1
        else:
            # Senses given to this headword in the verse, at a place where the
            # reader's text has another word.
            taken = {other for (name, other), senses in zip(words, exact) if name == lemma and senses}
            found = [
                i
                for i, (_, places_) in enumerate(lexicon[lemma])
                if any(other[:3] == place[:3] and other not in taken for other in places_)
            ]
            if len(found) == 1:
                tally["elsewhere in the verse"] += 1
            elif len(lexicon[lemma]) == 1:
                found = [0]
                tally["its only sense"] += 1
            else:
                found = []
                tally["not given"] += 1
        result.append(number(found))
    return result


def move_senses(gospels, senses, lexicon):
    """Applies MOVED to the senses of place_senses()."""
    for lemma, verses, right, *only in MOVED:
        new = number([len(lexicon[lemma]) - 1 if sense == ADDED else sense - 1 for sense in right])
        for gospel, chapter, verse in verses_in(verses):
            moved = 0
            for words, found in zip(gospels[gospel], senses[gospel]):
                spots = [i for i, (name, place) in enumerate(words) if name == lemma and place[1:3] == (chapter, verse)]
                for i in [spots[n] for n in only if spots] or spots:
                    moved += found[i] != new
                    found[i] = new
            if not moved:
                raise SystemExit(f"{lemma}: nothing to move in {gospel} {chapter}:{verse}")


def examples_of(gospels, senses, lexicon):
    """A verse for each sense of each headword, or None where no Gospel has it.

    The first one, but rather one where the word has that sense alone, and
    where it is said only once.
    """
    best = {}
    for gospel, verses in gospels.items():
        for words, found in zip(verses, senses[gospel], strict=True):
            times = collections.Counter(lemma for lemma, _ in words)
            for (lemma, place), entry in zip(words, found, strict=True):
                listed = entry if isinstance(entry, list) else [entry]
                doubt = (len(listed) > 1, times[lemma] > 1)
                for sense in filter(None, listed):
                    if (lemma, sense) not in best or doubt < best[lemma, sense][0]:
                        best[lemma, sense] = doubt, f"{gospel}/{place[1]}/{place[2]}"
    examples = {
        lemma: [best.get((lemma, sense), (None, None))[1] for sense in range(1, len(listed) + 1)]
        for lemma, listed in lexicon.items()
    }
    present = {
        (lemma, f"{gospel}/{place[1]}/{place[2]}")
        for gospel, verses in gospels.items() for verse in verses for lemma, place in verse
    }
    for lemma, given in OWN_EXAMPLES.items():
        if any(examples[lemma]) or len(given) != len(examples[lemma]):
            raise SystemExit(f"{lemma}: its examples do not match its senses")
        if wrong := [verse for verse in given if (lemma, verse) not in present]:
            raise SystemExit(f"{lemma}: not in {wrong}")
        examples[lemma] = given
    if bare := [lemma for lemma, verses in examples.items() if not any(verses)]:
        raise SystemExit(f"headwords with no verse for any sense: {bare}")
    return examples


def keep_used(senses, lemma, uses):
    return [sense for sense in senses if sense[1] & uses[lemma]] if lemma in ONLY_USED else senses


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    here = pathlib.Path(__file__).resolve().parent
    parser.add_argument("--sources", type=pathlib.Path, default=here / "sources")
    parser.add_argument("--out", type=pathlib.Path, default=ROOT / "public" / "data")
    parser.add_argument("--check", action="store_true", help="report only, do not write files")
    args = parser.parse_args()

    # The words of the Gospels: {gospel: [[(headword, place), …] per verse]}.
    gospels, uses = {}, collections.defaultdict(set)
    for gospel in BOOKS:
        folder = args.out / gospel
        verses = json.loads((folder / "verses.json").read_text(encoding="utf-8"))
        words = json.loads((folder / "words.json").read_text(encoding="utf-8"))
        gospels[gospel] = [
            [
                (words["lemmas"][lemma], (BOOK_NUMBERS[gospel], chapter, verse, i))
                for i, lemma in enumerate(numbers[::2], start=1)
            ]
            for (chapter, verse), numbers in zip(verses, words["verses"], strict=True)
        ]
        for verse in gospels[gospel]:
            for lemma, place in verse:
                uses[lemma].add(place)

    # The texts reworded here join those above.
    for language in LANGUAGES:
        reworded = json.loads((here / f"lexicon_{language}.json").read_text(encoding="utf-8"))
        for texts in reworded.values():
            for sense, (glosses, definition) in texts.items():
                TEXTS[language][sense] = (glosses and [glosses], definition)

    dictionaries = {
        language: read_dictionary(args.sources / "lexicon" / f"ubs-{language}.json") for language in LANGUAGES
    }
    lemmas = sorted(uses, key=lambda word: (letters(word), word))
    lexicon = {
        lemma: keep_used(senses_of(lemma, *dictionaries["en"]), lemma, uses) for lemma in lemmas
    }
    missing = [lemma for lemma in lemmas if not lexicon[lemma]]
    if missing:
        raise SystemExit(f"headwords without senses: {missing}")

    tally = collections.Counter()
    senses = {
        gospel: [place_senses(verse, lexicon, tally) for verse in verses] for gospel, verses in gospels.items()
    }
    move_senses(gospels, senses, lexicon)
    examples = examples_of(gospels, senses, lexicon)
    total = sum(tally.values())
    for rule, count in tally.most_common():
        print(f"{rule}: {count} words ({count / total:.1%})")

    # The same senses in the same order in every language.
    for language, (entries, _) in dictionaries.items():
        by_id = {meaning["LEXID"]: meaning for meanings in entries.values() for meaning in meanings}
        lost = [sense for sense in TEXTS[language] if sense not in by_id]
        if lost:
            raise SystemExit(f"{language}: senses to reword not found: {lost}")
        texts = {
            lemma: [[*texts, 1] for texts in OWN_ENTRIES[lemma][language]]
            if lemma in OWN_ENTRIES
            else [
                text_of(by_id[meaning["LEXID"]], language) if meaning else [*ADDED_SENSES[lemma][language], 1]
                for meaning, _ in lexicon[lemma]
            ]
            for lemma in lemmas
        }
        if language == "en":
            idioms = {
                (lemma, i)
                for lemma, listed in texts.items()
                for i, (_, definition, *_) in enumerate(listed)
                if IDIOM.match(opening(definition)[0])
            }
        for lemma, i in idioms:
            glosses, definition, *mark = texts[lemma][i]
            texts[lemma][i] = [glosses, without_label(glosses, definition, language), *(mark or [0]), 1]
        empty = [lemma for lemma, listed in texts.items() if not all(any(text[:2]) for text in listed)]
        if empty:
            raise SystemExit(f"{language}: senses with no text: {empty}")
        unused = [wrong for wrong, _ in SLIPS[language] if (language, wrong) not in used_slips]
        if unused:
            raise SystemExit(f"{language}: slips to correct not found: {unused}")
        print(f"{language}: {len(texts)} headwords, {sum(map(len, texts.values()))} senses, {len(idioms)} in idioms")
        if not args.check:
            path = args.out / "lexicon" / f"{language}.json"
            path.parent.mkdir(exist_ok=True)
            lines = ",\n".join(f"{dump(lemma)}:{dump(listed)}" for lemma, listed in texts.items())
            path.write_text(f"{{\n{lines}\n}}\n", encoding="utf-8")
    listed = [verse for verses in examples.values() for verse in verses]
    print(f"{len(listed) - listed.count(None)} senses with a verse of the Gospels, of {len(listed)}")
    if not args.check:
        lines = ",\n".join(f"{dump(lemma)}:{dump(verses)}" for lemma, verses in examples.items())
        (args.out / "lexicon" / "examples.json").write_text(f"{{\n{lines}\n}}\n", encoding="utf-8")
        for gospel, verses in senses.items():
            lines = ",\n".join(dump(verse) for verse in verses)
            (args.out / gospel / "senses.json").write_text(f"[\n{lines}\n]\n", encoding="utf-8")


if __name__ == "__main__":
    main()
