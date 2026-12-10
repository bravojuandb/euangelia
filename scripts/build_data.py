"""Build public/data/<gospel>/ from the downloaded sources.

Usage: python3 scripts/build_data.py [--sources DIR] [--out DIR] [--check]

Run scripts/fetch_sources.py first. Rows follow the Greek (modern) verse
numbering; each other source is re-keyed to it with the operations listed
per book, written in the source's own numbering (the Douay-Rheims and
Martini follow the Vulgate's, like the Latin, and so do the Allioli-Arndt
and, in Mark, the Crampon):

  ("merge", c, a, b)      verses c:a..c:b form one verse c:a; later verses move up
  ("split", c, v, marks)  verse c:v is cut where marks[source] begins; later verses move down
  ("swap", c, a, b)       the texts of verses c:a and c:b trade places
  ("border", c, v, marks) verse c:v+1 begins where marks[source] begins, which
                          may be in c:v or in c:v+1; no verse moves
  ("to_next", c)          the last verse of chapter c becomes (c+1):1

Each Gospel gets a folder with verses.json, the list of [chapter, verse] in
reading order, and one file per text, named after it (greek.json, latin.json,
torres-amat.json, wujek.json, crampon.json, martini.json, arndt.json and
douay-rheims.json): a list of strings in the same order, "" where a text
lacks the verse. The reader downloads only the texts it shows.

The script stops if a correction or a split mark no longer matches the text
exactly once. --check prints the report without writing files; it includes a
per-verse length comparison between the languages, where a run of outliers
would point to a misaligned stretch.
"""

import argparse
import json
import pathlib
import re
import statistics
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from parsers import (  # noqa: E402
    parse_arndt,
    parse_clementine,
    parse_crampon,
    parse_martini,
    parse_sblgnt,
    parse_torres_amat,
    parse_usfm,
    parse_wujek,
)

ROOT = pathlib.Path(__file__).resolve().parent.parent

BEATITUDES = ("swap", 5, 4, 5)

# These editions print the two men in verse 35 and give the disciples'
# question its own number. The reader follows the Greek numbering.
LUKE_FIELD_VERSES = [
    ("split", 17, 35, {
        "latin": "duo in agro",
        "spanish": "dos hombres en el mismo campo",
        "polish": "Dwaj na polu",
        "crampon": "[de deux hommes",
        "martini": "due (saranno) in un campo",
        "arndt": "Zwei werden auf dem Felde sein",
        "douay": "two men shall be in the field",
    }),
    ("merge", 17, 36, 37),
]

# Parola Viva stops after the question in its John 11:56. The sentence
# below continues that verse in the printed Martini (e-rara 14913624).
MARTINI_JOHN_11_57 = (
    "E i Pontefici e i Farisei avevano mandato un ordine, che chi sapesse, "
    "dove egli si fosse, ne desse avviso, affine di averlo nelle mani."
)

BOOKS = {
    "matthew": {
        "vulgate_ops": [
            BEATITUDES,
            ("split", 17, 14, {
                "latin": "dicens : Domine",
                "spanish": "le dijo: Señor",
                "arndt": "und sprach: Herr!",
            }),
        ],
        "douay_ops": [BEATITUDES, ("split", 17, 14, {"douay": "saying: Lord"})],
        "martini_ops": [BEATITUDES, ("split", 17, 14, {"martini": "dicendo: Signore"})],
        # This edition joins 17:14-15 as the Vulgate does, and divides 17:27 in two.
        # Its verse numbers stand in the margin, one to a line, and the
        # transcription opens 11:8 a sentence early.
        "crampon_ops": [
            BEATITUDES,
            ("border", 11, 7, {"crampon": "Qu’êtes-vous donc allés voir"}),
            ("split", 17, 14, {"crampon": "il lui dit : « Seigneur"}),
            ("merge", 17, 26, 27),
        ],
        # A guillemet that closes a quotation, turned the wrong way.
        "crampon_fixes": {"21:25": [("des hommes ? « Mais", "des hommes ? » Mais")]},
        "polish_ops": [BEATITUDES],
        # The 1836 printing skips from 14:11 "...en una fuente," to 14:13.
        "spanish_missing": ["14:12"],
        "spanish_fixes": {
            "1:2": [("Jacob engéndró", "Jacob engendró")],
            "1:5": [("engcedró", "engendró")],
            "1:6": [("David engendro", "David engendró")],
            "1:7": [("Roboam engendro", "Roboam engendró")],
            "1:8": [("Joram engendro", "Joram engendró")],
            "1:9": [("Acház engendro", "Acház engendró")],
            "1:11": [("Josías engendro", "Josías engendró")],
            "1:12": [("Salathiel engendro", "Salathiel engendró")],
            "1:13": [
                ("Zorobabel engendro", "Zorobabel engendró"),
                ("Abiud engendro", "Abiud engendró"),
            ],
            "1:14": [("Azor engendro", "Azor engendró"), ("Sadoc engendro", "Sadoc engendró")],
            "1:15": [("Eliud engendro", "Eliud engendró")],
            "1:16": [("Jacob engendro", "Jacob engendró")],
            "2:1": [("á Jerusalem.", "á Jerusalem,")],
            "2:2": [("nosostros", "nosotros")],
            "2:4": [("en donde habia", "en dónde habia")],
            "2:6": [("lsraél", "Israél")],
            "2:23": [("Y Vino", "Y vino")],
            "3:3": [("di- ciendo", "diciendo")],
            "3:10": [("todo arbol", "todo árbol")],
            "4:5": [("del Templo.", "del Templo,")],
            "4:10": [("Jésus", "Jesus")],
            "4:15": [("et pais", "el pais"), ("Gatitea", "Galilea")],
            "4:16": [("en tas tinieblas", "en las tinieblas")],
            "4:19": [("les digo", "les dijo")],
            "5:12": [("grande:—la", "grande la")],
            "5:19": [("violare", "violáre"), ("enseñare", "enseñáre"), ("guardare", "guardáre")],
            "5:21": [("Habéis", "Habeis"), ("matare", "matáre")],
            "5:22": [
                ("sera reo", "será reo"),
                ("le llamare raca", "le llamáre raca"),
                ("le llamare fátuo", "le llamáre fátuo"),
            ],
            "5:24": [("después", "despues")],
            "5:30": [("córlala", "córtala")],
            "5:33": [("mayores; No", "mayores: No")],
            "6:2": [("En vendad", "En verdad")],
            "6:5": [("hipócrilas", "hipócritas")],
            "6:12": [("asl como", "así como")],
            "6:14": [("pordonará", "perdonará")],
            "6:16": [("carilrisles", "caritristes")],
            "6:18": [("por ello la recompensa", "por ello la recompensa.")],
            "6:22": [("lodo tu cuerpo", "todo tu cuerpo")],
            "6:28": [("¿ ", "¿"), ("que propósito", "qué propósito")],
            "6:29": [("prímor", "primor")],
            "7:9": [("¿ ", "¿")],
            "8:2": [("Ieproso", "leproso")],
            "8:6": [("esta postrado", "está postrado"), ("criado mío", "criado mio")],
            "8:8": [("quedara", "quedará")],
            "8:16": [("dolienles", "dolientes")],
            "8:21": [("permíleme", "permíteme")],
            "8:25": [("deSpertaron", "despertaron")],
            "8:32": [("los dijo: ld.", "les dijo: Id.")],
            "8:34": [("su país", "su pais")],
            "9:1": [("repaso", "repasó")],
            "9:9": [("levántandose", "levantándose")],
            "9:15": [("esta con ellos", "está con ellos")],
            "9:21": [("me, veré", "me veré")],
            "10:6": [("de Israel.", "de Israél.")],
            "10:7": [("y predicad, diciendo", "Id y predicad, diciendo")],
            "10:15": [("seran", "serán")],
            "10:25": [("¿cuanto mas", "¿cuánto mas")],
            "11:8": [("salisteis", "salísteis")],
            "11:11": [("á el.", "á él.")],
            "11:14": [("entenderdo", "entenderlo")],
            "11:23": [("seras", "serás")],
            "11:25": [("revelado los pequeñuelos", "revelado á los pequeñuelos")],
            "12:20": [("quebrara", "quebrará"), ("acabara", "acabará")],
            "12:27": [("¿en que nombre", "¿en qué nombre")],
            "12:29": [("¿como es posible", "¿cómo es posible")],
            "12:30": [("contra mi está", "contra mí está")],
            "12:41": [("condenaran", "condenarán")],
            "12:43": [("vaguendo", "vagueando")],
            "13:10": [("preguntaban: Por que causa", "preguntaban: ¿Por qué causa")],
            "13:16": [("dichosos, vuestros", "dichosos vuestros")],
            "13:41": [("quitaran", "quitarán")],
            "13:50": [("homo", "horno")],
            "13:54": [("¿De donde", "¿De dónde")],
            "13:56": [("¿de donde", "¿de dónde")],
            "14:3": [("áJuan", "á Juan")],
            "14:22": [("disciípulos", "discípulos")],
            "14:28": [("si eres tu", "si eres tú")],
            "14:31": [("¿por que, has", "¿por qué has")],
            "14:32": [("calmo", "calmó")],
            "14:33": [("á el y", "á él y")],
            "15:2": [("tradi- cion", "tradicion")],
            "15:3": [("Y el les", "Y él les"), ("¿Y por que", "¿Y por qué")],
            "15:8": [("los labios", "los lábios")],
            "15:10": [("dijo. Escuchadme", "dijo: Escuchadme")],
            "16:11": [("¿ ", "¿")],
            "16:26": [("¿de que", "¿de qué")],
            "17:4": [("digo á Jesus", "dijo á Jesus")],
            "17:5": [("á el habeis", "á él habeis")],
            "17:16": [
                ("¿hasta cuando he de", "¿hasta cuándo he de"),
                ("¿hasta cuando habré", "¿hasta cuándo habré"),
            ],
            "17:21": [("dijoles", "díjoles")],
            "17:26": [("por tí. }", "por tí.")],
            "18:5": [("á mi me acoge", "á mí me acoge")],
            "18:15": [("con el:", "con él:")],
            "18:21": [("contra mi?", "contra mí?")],
            "18:28": [("salio", "salió")],
            "18:35": [("celeslial", "celestial")],
            "19:3": [("Faríseos", "Fariseos")],
            "19:4": [("repuesta", "respuesta")],
            "19:10": [("Dicenle", "Dícenle")],
            "19:20": [("¿que mas", "¿qué mas")],
            "19:24": [("delos", "de los")],
            "20:6": [
                ("Finalemente", "Finalmente"),
                ("dela hora", "de la hora"),
                ("dia?.", "dia?"),
            ],
            "20:13": [("Mas el por", "Mas él por")],
            "20:14": [("el ultimo", "el último")],
            "20:23": [("si que le beberéis", "sí que le beberéis")],
            "20:25": [("á si,", "á sí,")],
            "20:29": [("Jerichó", "Jerichô")],
            "21:5": [("esta acostumbrada", "está acostumbrada")],
            "21:13": [("Mí casa", "Mi casa")],
            "21:15": [("índignaron", "indignaron")],
            "21:19": [("acerco", "acercó")],
            "21:23": [("¿Y quien", "¿Y quién")],
            "21:40": [("riña", "viña"), ("¿ qué", "¿qué")],
            "21:46": [("Profeta,", "Profeta.")],
            "22:11": [("reparo", "reparó")],
            "22:16": [("para esta", "para esto")],
            "22:29": [("de Dios,", "de Dios.")],
            "22:42": [("Décenle", "Dícenle"), ("¿Que os parece", "¿Qué os parece")],
            "22:43": [("¿Pues como", "¿Pues cómo")],
            "22:45": [("¿como cabe", "¿cómo cabe")],
            "23:19": [("ó; el altar", "ó el altar")],
            "23:25": [("corazon'", "corazon"), ("¿Ay de", "¡Ay de")],
            "23:33": [("¿como será", "¿cómo será")],
            "23:34": [("y sabios", "y sábios"), ("crucificareis", "crucificaréis")],
            "23:35": [
                ("sangre: del justo", "sangre del justo"),
                ("entre el Templo el altar", "entre el Templo y el altar"),
                ("Zacharías", "Zachârías"),
            ],
            "23:36": [("presente.{", "presente.")],
            "24:2": [("Pero el les", "Pero él les")],
            "24:14": [("lodas", "todas")],
            "24:20": [("Vuestra huida", "vuestra huida")],
            "24:33": [("ya' á", "ya á")],
            "24:43": [("á que hora", "á qué hora")],
            "25:6": [("salidie", "salidle")],
            "25:25": [("escondi", "escondí")],
            "25:30": [("arrojadie", "arrojadle")],
            "25:32": [("delante de el", "delante de él")],
            "25:39": [("¿cuando te", "¿cuándo te")],
            "25:42": [("no mé disteis", "no me disteis")],
            "26:7": [("á el una", "á él una")],
            "26:31": [("dìceles", "díceles"), ("mì", "mí")],
            "26:35": [("discípulos..", "discípulos.")],
            "26:46": [("levantaos", "levantáos")],
            "26:65": [("eÍ Sumo", "el Sumo")],
            "26:68": [("¿quien es", "¿quién es")],
            "26:70": [("Pero el le negó", "Pero él le negó")],
            "27:2": [("Piloto", "Pilato")],
            "27:4": [("¿que nos", "¿qué nos")],
            "27:22": [("¿Pues que he", "¿Pues qué he")],
            "27:23": [("¿que mal", "¿qué mal")],
            "27:24": [("crecía", "crecia")],
            "27:37": [("tambíen", "tambien")],
            "27:43": [("que el mismo", "que él mismo")],
            "27:53": [("deSpues", "despues")],
            "27:59": [("Joseph pu,", "Joseph pues,")],
            "28:20": [("enseñandolas", "enseñándolas")],
        },
        "polish_fixes": {},
        # Reading slips in the digital text, in the Vulgate numbering.
        "martini_fixes": {
            "17:23": [("accontarono", "accostarono")],
            "19:13": [("|oro", "loro")],
            "28:2": [("l'Angolo", "l'Angelo")],
        },
    },
    "mark": {
        "vulgate_ops": [
            ("split", 4, 40, {
                "latin": "et timuerunt",
                "spanish": "Y quedaron sobrecogidos",
                "arndt": "Sie aber fürchteten sich sehr",
            }),
            ("to_next", 8),
        ],
        "douay_ops": [("split", 4, 40, {"douay": "And they feared exceedingly"}), ("to_next", 8)],
        "martini_ops": [("split", 4, 40, {"martini": "Ed essi furono ripieni"}), ("to_next", 8)],
        "crampon_ops": [("split", 4, 40, {"crampon": "Et ils furent saisis"}), ("to_next", 8)],
        # Guillemets that close a quotation, turned the wrong way.
        "crampon_fixes": {
            "12:37": [("son fils ? « Et", "son fils ? » Et")],
            "14:45": [("Maître ! « et", "Maître ! » et")],
        },
        "polish_ops": [("to_next", 8)],
        "spanish_missing": [],
        "spanish_fixes": {
            "1:13": [("servían", "servian")],
            "1:24": [("ya se quien", "ya sé quién")],
            "1:29": [("J uan", "Juan")],
            "1:32": [("traían", "traian")],
            "1:36": [("con el,", "con él,")],
            "1:40": [("Si tu quieres", "Si tú quieres")],
            "1:41": [("de el,", "de él,")],
            "1:42": [("de el la lepra", "de él la lepra")],
            "2:8": [("diceles", "díceles")],
            "2:10": [("al paralitico", "al paralítico")],
            "2:14": [("Levi,", "Leví,")],
            "2:22": [("porqué romperá", "porque romperá"), ("derramara", "derramará")],
            "3:10": [("echabanse", "echábanse")],
            "3:11": [("espiritus", "espíritus")],
            "3:13": [("á si á", "á sí á")],
            "3:23": [("¿Como puede", "¿Cómo puede")],
            "3:27": [("si que podrá", "sí que podrá")],
            "4:8": [("cual á sesenta", "cuál á sesenta")],
            "4:15": [("Satanas", "Satanás")],
            "4:17": [("raices", "raíces")],
            "4:33": [("predieaba", "predicaba")],
            "5:6": [("corrió á el", "corrió á él")],
            "5:7": [("le conjuro", "te conjuro")],
            "5:9": [("¿Cual es", "¿Cuál es")],
            "5:12": [("espiritus", "espíritus")],
            "5:23": [("esta suplica", "esta súplica")],
            "5:30": [("decia: Quién", "decia: ¿Quién")],
            "5:35": [("¿para que", "¿para qué")],
            "5:40": [("con sigo", "consigo"), ("dicípulos", "discípulos")],
            "6:3": [(", Y de Júdas", ", y de Júdas")],
            "6:17": [("Herodias", "Herodías")],
            "6:21": [("convido", "convidó")],
            "6:38": [("miradlo, Habiéndolo", "miradlo. Habiéndolo")],
            "6:39": [("los mando", "les mandó")],
            "6:45": [("mientras el despedia", "mientras él despedia")],
            "6:46": [("retíróse", "retiróse")],
            "6:48": [("e hizo", "é hizo")],
            "6:56": [("quedaban, sanos", "quedaban sanos")],
            "7:2": [("discí- pulos", "discípulos"), ("comían", "comian")],
            "7:4": [("lavatorias", "lavatorios")],
            "7:6": [("bipócritas", "hipócritas"), ("léjos de mi:", "léjos de mí:")],
            "7:11": [("Díos", "Dios")],
            "7:14": [("entendedio", "entendedlo")],
            "7:15": [("dejan macula", "dejan mácula")],
            "7:18": [("Y el les", "Y él les")],
            "7:25": [("hija. estaba", "hija estaba")],
            "7:32": [("sobre, él su mano", "sobre él su mano")],
            "7:34": [("dijole", "díjole")],
            "8:20": [("dividi", "dividí")],
            "8:21": [("añadió, qué todavía", "añadió, que todavía")],
            "8:23": [("sobre el las manos", "sobre él las manos")],
            "8:29": [("decis", "decís")],
            "8:31": [("recsucitase", "resucitase")],
            "8:34": [("á si mismo", "á sí mismo")],
            "9:5": [("Porque el no sabia", "Porque él no sabia")],
            "9:6": [("formo", "formó"), ("escuchadle a el", "escuchadle á él")],
            "9:21": [("acabar con el", "acabar con él")],
            "9:35": [("dijoles", "díjoles")],
            "9:38": [("para que prohibírselo", "para qué prohibírselo")],
            "9:41": [("mejor lo fuera", "mejor le fuera")],
            "10:1": [("el país", "el pais")],
            "10:17": [("¿que debo", "¿qué debo")],
            "10:18": [("¿Nadie es bueno", "Nadie es bueno")],
            "10:21": [("te falla", "te falta")],
            "10:23": [("entraran", "entrarán")],
            "10:24": [("cuan difícil", "cuán difícil")],
            "10:36": [("¿Que cosa", "¿Qué cosa")],
            "11:3": [("dejara", "dejará")],
            "11:17": [("escrito:Mi", "escrito: Mi"), ("no esta escrito", "no está escrito")],
            "11:21": [("míra", "mira")],
            "11:31": [("dirá. Pues", "dirá: Pues")],
            "12:10": [("dela Escritura", "de la Escritura")],
            "12:23": [("resurrecion", "resurreccion")],
            "12:26": [("con el en la zarza", "con él en la zarza")],
            "12:34": [("dijole", "díjole")],
            "12:37": [("¿por donde", "¿por dónde")],
            "12:38": [("Escríbas", "Escribas")],
            "13:2": [("mag- níficos", "magníficos")],
            "13:4": [("¿cuando sucederá", "¿cuándo sucederá"), ("¿que señal", "¿qué señal")],
            "13:9": [("de mi ante", "de mí ante")],
            "13:11": [("los que habiais", "los que hablais")],
            "13:25": [("caéran", "caerán"), ("amenazaran", "amenazarán")],
            "13:35": [("sabeis cuando", "sabeis cuándo")],
            "14:1": [("trazando como", "trazando cómo")],
            "14:4": [("¿Á que fin", "¿Á qué fin")],
            "14:6": [("¿por que", "¿por qué")],
            "14:12": [("dicenle", "dícenle")],
            "14:14": [("entrara", "entráre")],
            "14:16": [("dicípulos", "discípulos")],
            "14:27": [("de mi esta noche", "de mí esta noche"), ("decarriarán", "descarriarán")],
            "14:45": [("Dios le guarde", "Dios te guarde")],
            "14:49": [("que, se cumplan", "que se cumplan")],
            "14:52": [("sabana", "sábana")],
            "14:68": [("Mas ello negó", "Mas él lo negó")],
            "15:20": [("mofado de el,", "mofado de él,")],
            "15:27": [("con el á", "con él á")],
            "15:29": [("Los que, iban", "Los que iban")],
            "15:31": [("mofándose de el", "mofándose de él"), ("á si mismo", "á sí mismo")],
            "15:36": [("veremos", "verémos"), ("Elias", "Elías")],
            "16:6": [("Pero el les", "Pero él les")],
        },
        "polish_fixes": {},
        # The digital text reads noi ("we") where the printing has nol ("non lo").
        "martini_fixes": {"4:27": [("ei noi sa", "ei nol sa")]},
    },
    "luke": {
        "vulgate_ops": LUKE_FIELD_VERSES,
        "douay_ops": LUKE_FIELD_VERSES,
        "douay_fixes": {"17:35": [("shall be keft", "shall be left")]},
        "martini_ops": LUKE_FIELD_VERSES,
        "crampon_ops": LUKE_FIELD_VERSES,
        # The Wikisource transcription of Wujek splits three verses in two.
        "polish_ops": [
            ("merge", 3, 28, 29),
            ("merge", 4, 42, 43),
            *LUKE_FIELD_VERSES,
            ("merge", 19, 47, 48),
        ],
        "spanish_missing": [],
        "spanish_fixes": {
            "1:4": [("se le ha enseñado", "se te ha enseñado")],
            "1:17": [("inerédulos", "incrédulos")],
            "1:18": [("pondré", "podré")],
            "1:29": [("turbo", "turbó"), ("considerar que", "considerar qué")],
            "1:38": [("en mi segun", "en mí segun")],
            "1:40": [("enla", "en la")],
            "1:43": [("á mi tanto", "á mí tanto")],
            "1:64": [("recobro", "recobró")],
            "1:65": [("divulgaronse", "divulgáronse")],
            "1:66": [("¿ ", "¿")],
            "1:70": [("Siglos", "siglos")],
            "1:74": [("delas", "de las")],
            "1:75": [("Vida", "vida")],
            "1:76": [("Altisimo", "Altísimo")],
            "1:80": [("conocerá Israél", "conocer á Israél")],
            "2:8": [("sobre su grey", "sobre su grey.")],
            "2:17": [("viendole", "viéndole")],
            "3:1": [("Phi- lippo", "Philippo")],
            "3:8": [("Abrabam", "Abraham")],
            "3:12": [("salvarnos", "salvarnos?")],
            "3:19": [("los malos que", "los males que")],
            "4:9": [("Si tu eres", "Si tú eres")],
            "4:13": [("tiempo,", "tiempo.")],
            "4:29": [("levantandose", "levantándose")],
            "5:7": [("dela otra", "de la otra")],
            "5:10": [("seran", "serán")],
            "5:20": [("¡Oh hombre y tus", "¡Oh hombre! tus")],
            "5:23": [("Levánlate", "Levántate")],
            "5:24": [("al paralitico", "al paralítico")],
            "5:29": [("grandisimo", "grandísimo")],
            "5:33": [("¿Y de que", "¿Y de qué")],
            "6:2": [("sabado", "sábado")],
            "6:4": [("como entró en la Casa de. Dios", "cómo entró en la Casa de Dios")],
            "6:6": [("Sucedió que Entró", "Sucedió que entró")],
            "6:13": [("apostóles", "apóstoles")],
            "6:15": [("Alpheo'", "Alpheo")],
            "6:18": [("tambíen", "tambien")],
            "6:23": [("esta reservada", "está reservada")],
            "6:24": [("risos", "ricos")],
            "6:26": [("aplaudieron", "aplaudieren")],
            "6:32": [("tambíen", "tambien")],
            "6:47": [("á quien es", "á quién es")],
            "7:18": [("Sus discípulos", "sus discípulos")],
            "7:26": [("salisteis", "salísteis")],
            "7:31": [("hombrew", "hombres")],
            "7:39": [("conocerla quien", "conoceria quién")],
            "7:50": [("te he salvado", "te ha salvado")],
            "8:1": [("ciu- dades", "ciudades")],
            "8:10": [("habla'", "habla"), ("se las habla", "se les habla")],
            "8:21": [("la palabra el Dios", "la palabra de Dios")],
            "8:29": [(". Y es que", "Y es que")],
            "8:30": [("Y el respondió", "Y él respondió")],
            "8:45": [("Excusandose", "Excusándose")],
            "8:46": [("de mi cierta", "de mí cierta")],
            "8:47": [("En fin ¡viéndose", "En fin viéndose")],
            "9:3": [("defenderos'", "defenderos"), ("dijoles", "díjoles")],
            "9:12": [("doces", "doce")],
            "9:18": [("¿Quien dicen", "¿Quién dicen")],
            "9:21": [("Pero el los", "Pero él los")],
            "9:24": [("abandonándame", "abandonándome")],
            "9:41": [("¿hasta cuando", "¿hasta cuándo")],
            "9:52": [("delante de si", "delante de sí"), ("prepararte", "prepararle")],
            "10:4": [("allorja", "alforja")],
            "10:11": [("centra", "contra")],
            "10:24": [("vosotros ois", "vosotros oís")],
            "10:27": [("Respondió el:", "Respondió él:")],
            "10:38": [("Prosiguíendo", "Prosiguiendo")],
            "11:8": [("no se, levantare", "no se levantáre")],
            "11:18": [("¿como ha", "¿cómo ha")],
            "11:31": [("Superior", "superior")],
            "11:38": [("habra", "habrá")],
            "11:41": [("estaran", "estarán")],
            "11:47": [("wsotros", "vosotros"), ("vuestros, mismos", "vuestros mismos")],
            "12:14": [("constuido", "constituido"), ("vosotros.", "vosotros?")],
            "12:17": [("diciendo; ¿Qué", "diciendo: ¿Qué")],
            "12:46": [("que el no sabe", "que él no sabe")],
            "12:55": [("Hara", "Hará")],
            "12:57": [("dicernís", "discernís"), ("¿como por", "¿cómo por")],
            "13:7": [("¿para que", "¿para qué")],
            "13:11": [("Vino allí", "vino allí")],
            "13:25": [
                ("y el os responderá", "y él os responderá"),
                ("sé de donde", "sé de dónde"),
            ],
            "13:35": [("el que Viene", "el que viene")],
            "14:5": [("¿Quien de", "¿Quién de")],
            "14:27": [("mí discípulo", "mi discípulo")],
            "15:17": [("en si", "en sí")],
            "15:28": [("indiguóse", "indignóse")],
            "16:3": [("entre si", "entre sí")],
            "17:28": [("comían", "comian")],
            "17:30": [("sera", "será")],
            "17:31": [("no entre", "no éntre")],
            "17:35": [("la oira", "la otra")],
            "18:9": [("aciertos hombres", "á ciertos hombres")],
            "18:18": [("¿que podré", "¿qué podré")],
            "18:20": [("madre,", "madre.")],
            "18:22": [("le falta", "te falta")],
            "18:24": [("Dios?", "Dios!")],
            "18:39": [("de mi.", "de mí.")],
            "19:2": [("gefe: entre", "gefe entre"), ("Zacheo", "Zachêo")],
            "19:15": [("llamará los criados", "llamar á los criados")],
            "19:19": [("tendras", "tendrás")],
            "19:22": [("Dicele", "Dícele")],
            "19:24": [("al que, tiene", "al que tiene")],
            "19:28": [("e iba", "é iba")],
            "19:31": [("¿Porqué", "¿Por qué")],
            "19:33": [("¿Por que", "¿Por qué")],
            "19:35": [("encima", "encima.")],
            "19:41": [("dirciendo", "diciendo")],
            "19:43": [
                ("un que", "en que"),
                ("circunvalaran", "circunvalarán"),
                ("rodearan", "rodearán"),
            ],
            "20:2": [("¿ó quien", "¿ó quién")],
            "20:7": [("de donde fuese", "de dónde fuese")],
            "20:23": [("¿Para que", "¿Para qué")],
            "21:11": [("cielu", "cielo")],
            "21:17": [("de mi:", "de mí:")],
            "21:20": [("esta cerca", "está cerca")],
            "21:24": [("parte seran", "parte serán"), ("Jerusalem sera", "Jerusalem será")],
            "21:31": [("esta cerca", "está cerca")],
            "22:18": [("dela vid", "de la vid")],
            "22:32": [("y tu cuando", "y tú cuando")],
            "22:37": [("que, se cumpla", "que se cumpla")],
            "22:42": [("de mi este", "de mí este")],
            "22:63": [("moraban", "mofaban")],
            "22:64": [("¿quien es", "¿quién es")],
            "22:70": [("Hijo de. Dios", "Hijo de Dios")],
            "23:11": [("Vestir", "vestir")],
            "23:30": [("Sepuiltaduos", "Sepultadnos")],
            "23:34": [("poniendose", "poniéndose")],
            "23:35": [("á si mismo", "á sí mismo")],
            "23:38": [("decia: este es", "decia: Este es")],
            "23:41": [("en el justamente", "en él justamente")],
            "24:5": [("¿para que", "¿para qué")],
            "24:6": [("no esta", "no está")],
            "24:39": [("un espiritu", "un espíritu")],
            "24:44": [("de mi en", "de mí en")],
        },
        "polish_fixes": {"12:57": [("57 Przeczże", "Przeczże")]},
        "martini_fixes": {
            "10:13": [("Silone", "Sidone")],
            "22:57": [("io noi conosco", "io nol conosco")],
            "24:16": [("affinchè noi riconoscessero", "affinchè nol riconoscessero")],
        },
        # The Vulgate and Allioli's edition of 1839 have Arphaxad.
        "arndt_fixes": {"3:36": [("Arpharad", "Arphaxad")]},
    },
    "john": {
        "vulgate_ops": [
            ("merge", 6, 51, 52),
            ("split", 11, 56, {
                "latin": "Dederant autem pontifices",
                "spanish": "Pero los pontífices",
                "arndt": "Es hatten aber die Hohenpriester",
            }),
        ],
        # This edition already divides 11:56-57 as the Greek does.
        "douay_ops": [("merge", 6, 51, 52)],
        # The transcription opens 5:40 a clause early, and leaves the first
        # sentence of 19:17, after a section heading, in 19:16.
        "crampon_ops": [
            ("border", 5, 39, {"crampon": "et vous ne voulez pas venir"}),
            ("border", 19, 16, {"crampon": "Et ils prirent Jésus"}),
        ],
        # Guillemets that close a quotation, turned the wrong way.
        "crampon_fixes": {
            "4:50": [("plein de vie. « Cet", "plein de vie. » Cet")],
            "6:64": [("croient point. « Car", "croient point. » Car")],
            "10:42": [("vrai. « Et", "vrai. » Et")],
            "12:36": [("de lumière. « Jésus", "de lumière. » Jésus")],
        },
        "polish_ops": [],
        "spanish_missing": [],
        "spanish_fixes": {
            "1:1": [("era 'ya el Verbo", "era ya el Verbo")],
            "1:17": [("la Ley dada", "la Ley fue dada")],
            "1:19": [("¿Tú quien", "¿Tú quién")],
            "1:30": [("En pos de mi", "En pos de mí")],
            "1:38": [("¿Que buscais", "¿Qué buscais")],
            "1:48": [("te llamara", "te llamára")],
            "1:49": [("Al oír", "Al oir")],
            "2:16": [("dijo; Quitad", "dijo: Quitad")],
            "3:2": [("que tu haces", "que tú haces")],
            "3:8": [("de donde sale", "de dónde sale")],
            "3:13": [("cielo ref.", "cielo.")],
            "4:7": [("Dame de beber,", "Dame de beber.")],
            "4:14": [("vendra", "vendrá")],
            "4:41": [("en el,", "en él,")],
            "4:45": [("fue bien' recibido", "fue bien recibido")],
            "4:46": [("que, tenia", "que tenia")],
            "4:47": [("suplicándole due", "suplicándole que")],
            "4:49": [("lnstábale", "Instábale")],
            "5:19": [("por si", "por sí")],
            "5:24": [("condonacion", "condenacion")],
            "5:25": [("reviviran", "revivirán")],
            "5:40": [("á mi para", "á mí para")],
            "5:46": [("crecríais", "creeríais")],
            "6:7": [("Phelippe; Doscientos", "Phelippe: Doscientos")],
            "6:9": [("Aquí está, un", "Aquí está un"), ("¿que es esto", "¿qué es esto")],
            "6:13": [("costos", "cestos")],
            "6:22": [("otra: parte", "otra parte")],
            "6:25": [("¿cuando veniste", "¿cuándo veniste")],
            "6:37": [("desechare", "desecharé")],
            "6:41": [("dicho; Yo soy", "dicho: Yo soy")],
            "6:63": [("¿Pues que será", "¿Pues qué será")],
            "7:11": [("¿En donde", "¿En dónde")],
            "7:18": [("fraude.{{np}", "fraude.")],
            "7:21": [("diciendoles", "diciéndoles")],
            "7:22": [("su origen", "su orígen")],
            "7:23": [("sabado", "sábado")],
            "7:36": [("hallareis", "hallaréis")],
            "7:43": [("Con este", "Con esto")],
            "8:14": [("sé de donde", "sé de dónde"), ("ni á donde", "ni á dónde")],
            "8:19": [("¿En donde", "¿En dónde")],
            "8:22": [("á si mismo", "á sí mismo")],
            "8:37": [("tambíen", "tambien")],
            "8:43": [("¿Por que pues", "¿Por qué pues")],
            "8:52": [("mí doctrina", "mi doctrina")],
            "8:53": [("¿por quien", "¿por quién")],
            "8:54": [("giorifica", "glorifica")],
            "8:55": [("yo si que", "yo sí que")],
            "9:2": [("¿que pecados", "¿qué pecados")],
            "9:12": [("Respondio:", "Respondió:")],
            "9:17": [("¿que dices", "¿qué dices")],
            "9:21": [("dara razon", "dará razon"), ("sabemos quien", "sabemos quién")],
            "9:24": [("Plamaron", "Llamaron")],
            "9:40": [("dijeron; Pues", "dijeron: Pues")],
            "10:20": [("¿por que le", "¿por qué le")],
            "11:26": [("¿Crees tú esto=", "¿Crees tú esto?")],
            "11:27": [("que tu eres", "que tú eres")],
            "11:36": [("Mirad como", "Mirad cómo")],
            "11:39": [("que esta ahi", "que está ahí")],
            "11:40": [("¿No le he dicho", "¿No te he dicho")],
            "11:41": [("al Cielo", "al cielo")],
            "11:48": [("en el;", "en él;")],
            "11:51": [("profetízó", "profetizó")],
            "11:56": [("aun' no ha venido", "aun no ha venido")],
            "12:1": [("á Be- thania", "á Bethania")],
            "12:6": [("porque el pasase", "porque él pasase")],
            "12:10": [("á Lazaro", "á Lázaro")],
            "12:14": [("en el,", "en él,")],
            "12:19": [("¿Veis como", "¿Veis cómo")],
            "12:27": [("¿que diré", "¿qué diré")],
            "12:28": [("memento", "momento")],
            "12:43": [("estimacíon", "estimacion")],
            "12:44": [("en mi, sino", "en mí, sino")],
            "13:8": [("no le laváre", "no te laváre")],
            "13:9": [("Dicele", "Dícele")],
            "13:12": [("dijoles", "díjoles")],
            "13:35": [("otros,", "otros.")],
            "13:37": [("seguirle", "seguirte")],
            "14:4": [("á donde voy", "á dónde voy")],
            "14:7": [("hubíéseis", "hubiéseis")],
            "14:22": [("¿que causa", "¿qué causa")],
            "15:4": [("permanecerá", "permaneceré"), ("si no esta unido", "si no está unido")],
            "15:5": [("quien esta unido", "quien está unido")],
            "15:22": [("en mí';", "en mí;"), ("creído", "creido")],
            "16:5": [("¿A donde", "¿A dónde")],
            "16:10": [("me vereis", "me veréis")],
            "16:13": [("el os enseñará todas la verdades", "él os enseñará todas las verdades")],
            "16:18": [("¿Que poquito", "¿Qué poquito")],
            "16:21": [("esta poseida", "está poseida")],
            "16:23": [("pidiereis", "pidiéreis")],
            "16:31": [("¿Y que,", "¿Y qué,")],
            "17:1": [("la bora", "la hora"), ("tií", "tí")],
            "17:11": [("naturaleza'.", "naturaleza.")],
            "17:22": [("'alimentándolos", "alimentándolos")],
            "18:4": [("los dijo", "les dijo")],
            "18:15": [("ponítfice", "pontífice")],
            "18:16": [("franqueo", "franqueó")],
            "18:17": [("delos", "de los")],
            "18:19": [("pontifice", "pontífice")],
            "18:27": [("y a] punto", "y al punto")],
            "19:9": [("prelorio", "pretorio")],
            "19:24": [("dijieron", "dijeron"), ("de quien será", "de quién será")],
            "19:29": [("envolviendola", "envolviéndola")],
            "20:8": [("habían", "habian")],
            "20:13": [("¿por que lloras", "¿por qué lloras"), ("á mí Señor", "á mi Señor")],
            "20:15": [("¿por que lloras", "¿por qué lloras")],
            "20:31": [("y, para que", "y para que")],
            "21:11": [("y saco á tierra", "y sacó á tierra")],
            "21:14": [("los muertos,", "los muertos.")],
            "21:15": [("Si, Señor", "Sí, Señor")],
            "21:16": [("¿Respóndele", "Respóndele"), ("Si, Señor", "Sí, Señor")],
            "21:21": [("¿que será", "¿qué será")],
        },
        "polish_fixes": {},
        "martini_ops": [
            ("merge", 6, 51, 52),
            ("split", 11, 56, {"martini": "E i Pontefici e i Farisei"}),
        ],
        "martini_fixes": {
            "7:35": [("noi noi troveremo", "noi nol troveremo")],
            "8:55": [("che noi conosco", "che nol conosco")],
            "9:21": [
                ("vegga, noi sappiamo", "vegga, nol sappiamo"),
                ("noi noi sappiamo", "noi nol sappiamo"),
            ],
            "9:28": [("siami discepoli", "siam discepoli")],
            "11:55": [("parificarsi", "purificarsi")],
            "11:56": [("venuto alla festa?", f"venuto alla festa? {MARTINI_JOHN_11_57}")],
            "12:42": [("Farisei noi confessavano", "Farisei nol confessavano")],
        },
    },
}

# The texts written for each Gospel, named as the reader asks for them.
TEXT_FIELDS = (
    "greek",
    "latin",
    "torres-amat",
    "wujek",
    "crampon",
    "martini",
    "arndt",
    "douay-rheims",
)

# The 1836 edition closes some paragraphs with a dash after the last verse.
TRAILING_DASH = re.compile(r"\s*—$")

# The 1836 edition accents the one-letter words (á, é, ó, ú); the transcription
# leaves the accent off some two hundred of them.
ONE_LETTER_WORD = re.compile(r"(?<!\w)[aeou](?!\w)")
ACCENTED = str.maketrans("aeou", "áéóú")

# The 1836 edition always prints "entónces", "hé aquí" and "Israél"; the
# transcription leaves the accent off some seventy, eleven and eight of them.
WORD_ACCENTS = [
    (re.compile(r"\b([Ee])ntonces\b"), r"\1ntónces"),
    (re.compile(r"\b([Hh])e aqu(?=[ií]\b)"), r"\1é aqu"),
    (re.compile(r"\bIsrael\b"), "Israél"),
]


def key(chapter, verse):
    return f"{chapter}:{verse}"


def split_key(k):
    chapter, verse = k.split(":")
    return int(chapter), int(verse)


def verses_of(texts, chapter):
    return sorted(v for c, v in map(split_key, texts) if c == chapter)


def apply_ops(texts, ops, source):
    texts = dict(texts)
    # Apply from the end of the book backwards so that each operation's
    # numbers still refer to the source numbering.
    position = lambda op: (op[1], op[2] if op[0] != "to_next" else float("inf"))  # noqa: E731
    for op in sorted(ops, key=position, reverse=True):
        if op[0] == "merge":
            _, c, a, b = op
            parts = [texts[key(c, a)]] + [texts.pop(key(c, v)) for v in range(a + 1, b + 1)]
            texts[key(c, a)] = " ".join(parts)
            for v in [v for v in verses_of(texts, c) if v > b]:
                texts[key(c, v - (b - a))] = texts.pop(key(c, v))
        elif op[0] == "split":
            _, c, v, marks = op
            text, mark = texts[key(c, v)], marks[source]
            if text.count(mark) != 1 or text.startswith(mark):
                raise SystemExit(f"{source}: split mark {mark!r} not found once in {c}:{v}")
            for w in sorted((w for w in verses_of(texts, c) if w > v), reverse=True):
                texts[key(c, w + 1)] = texts.pop(key(c, w))
            i = text.find(mark)
            texts[key(c, v)], texts[key(c, v + 1)] = text[:i].strip(), text[i:].strip()
        elif op[0] == "border":
            _, c, v, marks = op
            first, second = key(c, v), key(c, v + 1)
            text, mark = f"{texts[first]} {texts[second]}", marks[source]
            if text.count(mark) != 1 or text.startswith(mark) or texts[second].startswith(mark):
                raise SystemExit(f"{source}: border mark {mark!r} not found once in {c}:{v}-{v + 1}")
            i = text.find(mark)
            texts[first], texts[second] = text[:i].strip(), text[i:].strip()
        elif op[0] == "swap":
            _, c, a, b = op
            first, second = key(c, a), key(c, b)
            texts[first], texts[second] = texts[second], texts[first]
        elif op[0] == "to_next":
            _, c = op
            last = verses_of(texts, c)[-1]
            for w in sorted(verses_of(texts, c + 1), reverse=True):
                texts[key(c + 1, w + 1)] = texts.pop(key(c + 1, w))
            texts[key(c + 1, 1)] = texts.pop(key(c, last))
    return texts


def apply_fixes(texts, fixes, source):
    texts = dict(texts)
    for k, pairs in fixes.items():
        for old, new in pairs:
            if texts[k].count(old) != 1:
                raise SystemExit(f"{source} fix {old!r} not found once in {k}")
            texts[k] = texts[k].replace(old, new)
    return texts


def wikisource_html(path):
    return json.loads(path.read_text(encoding="utf-8"))["parse"]["text"]


def build(gospel, cfg, sources):
    greek = parse_sblgnt((sources / "gr" / f"{gospel}.txt").read_text(encoding="utf-8-sig"))
    latin = parse_clementine((sources / "la" / f"{gospel}.lat").read_text(encoding="utf-8-sig"))
    latin = apply_ops(latin, cfg["vulgate_ops"], "latin")

    spanish, spanish_log = parse_torres_amat(wikisource_html(sources / "es" / f"{gospel}.json"))
    spanish = apply_fixes(spanish, cfg["spanish_fixes"], "spanish")
    spanish = {k: TRAILING_DASH.sub("", v) for k, v in spanish.items()}
    accent = lambda m: m.group().translate(ACCENTED)  # noqa: E731
    spanish = {k: ONE_LETTER_WORD.sub(accent, v) for k, v in spanish.items()}
    for pattern, accented in WORD_ACCENTS:
        spanish = {k: pattern.sub(accented, v) for k, v in spanish.items()}
    for k in cfg["spanish_missing"]:
        spanish[k] = ""
    spanish = apply_ops(spanish, cfg["vulgate_ops"], "spanish")

    polish, polish_log = parse_wujek(wikisource_html(sources / "pl" / f"{gospel}.json"))
    polish = apply_fixes(polish, cfg["polish_fixes"], "polish")
    polish = apply_ops(polish, cfg["polish_ops"], "polish")

    french = parse_crampon(wikisource_html(sources / "fr" / f"{gospel}.json"))
    french = apply_fixes(french, cfg.get("crampon_fixes", {}), "crampon")
    french = apply_ops(french, cfg["crampon_ops"], "crampon")

    italian = parse_martini(json.loads((sources / "it" / f"{gospel}.json").read_text(encoding="utf-8")))
    italian = apply_fixes(italian, cfg["martini_fixes"], "martini")
    italian = apply_ops(italian, cfg["martini_ops"], "martini")

    german = parse_arndt((sources / "de" / f"{gospel}.xml").read_text(encoding="utf-8"))
    german = apply_fixes(german, cfg.get("arndt_fixes", {}), "arndt")
    german = apply_ops(german, cfg["vulgate_ops"], "arndt")

    douay = parse_usfm((sources / "dra" / f"{gospel}.usfm").read_text(encoding="utf-8-sig"))
    douay = apply_fixes(douay, cfg.get("douay_fixes", {}), "douay")
    douay = apply_ops(douay, cfg["douay_ops"], "douay")

    # Every source must cover the same verses, except those the Greek omits.
    named = (
        ("spanish", spanish),
        ("polish", polish),
        ("french", french),
        ("italian", italian),
        ("german", german),
        ("douay", douay),
    )
    for name, texts in named:
        if set(texts) != set(latin):
            missing = sorted(set(latin) - set(texts), key=split_key)[:8]
            extra = sorted(set(texts) - set(latin), key=split_key)[:8]
            raise SystemExit(f"{gospel}: {name} verses differ from Latin: missing {missing}, extra {extra}")
    if set(greek) - set(latin):
        raise SystemExit(f"{gospel}: Greek has verses Latin lacks: {sorted(set(greek) - set(latin))}")

    rows = []
    for k in sorted(latin, key=split_key):
        chapter, verse = split_key(k)
        rows.append({
            "chapter": chapter,
            "verse": verse,
            "greek": greek.get(k, ""),
            "latin": latin[k],
            "torres-amat": spanish[k],
            "wujek": polish[k],
            "crampon": french[k],
            "martini": italian[k],
            "arndt": german[k],
            "douay-rheims": douay[k],
        })

    report = [
        f"{gospel}: {len(rows)} verses",
        f"  Greek omits: {[k for k in sorted(latin, key=split_key) if k not in greek]}",
        f"  Spanish relabelled: {spanish_log['relabelled']}",
        f"  Spanish gaps in the text: {spanish_log['gaps']}",
        f"  Spanish verses without anchor: {len(spanish_log['without_anchor'])}",
        f"  Polish relabelled: {polish_log['relabelled']}",
        f"  Polish misprints corrected: {polish_log['misprints_corrected']}",
        f"  Length outliers: {length_outliers(rows)}",
    ]
    return rows, report


def length_outliers(rows):
    flagged = []
    pairs = (
        ("latin", "greek"),
        ("torres-amat", "latin"),
        ("wujek", "latin"),
        ("crampon", "greek"),
        ("martini", "latin"),
        ("arndt", "latin"),
        ("douay-rheims", "latin"),
    )
    for a, b in pairs:
        ratios = [(row, len(row[a]) / len(row[b])) for row in rows if row[a] and row[b]]
        median = statistics.median(ratio for _, ratio in ratios)
        flagged += [
            f"{a}/{b} {row['chapter']}:{row['verse']}"
            for row, ratio in ratios
            if not 0.5 < ratio / median < 2.0
        ]
    return flagged


def write_gospel(rows, folder):
    """Writes verses.json and one file per text, one entry per line."""
    folder.mkdir(parents=True, exist_ok=True)
    pairs = ",\n".join(json.dumps([row["chapter"], row["verse"]]) for row in rows)
    (folder / "verses.json").write_text(f"[\n{pairs}\n]\n", encoding="utf-8")
    for field in TEXT_FIELDS:
        texts = [row[field] for row in rows]
        (folder / f"{field}.json").write_text(
            json.dumps(texts, ensure_ascii=False, indent=0) + "\n", encoding="utf-8"
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    here = pathlib.Path(__file__).resolve().parent
    parser.add_argument("--sources", type=pathlib.Path, default=here / "sources")
    parser.add_argument("--out", type=pathlib.Path, default=ROOT / "public" / "data")
    parser.add_argument("--check", action="store_true", help="report only, do not write files")
    args = parser.parse_args()

    for gospel, cfg in BOOKS.items():
        rows, report = build(gospel, cfg, args.sources)
        if args.check:
            print("\n".join(report))
        else:
            folder = args.out / gospel
            write_gospel(rows, folder)
            print(f"{report[0]} -> {folder.relative_to(ROOT) if folder.is_relative_to(ROOT) else folder}/")


if __name__ == "__main__":
    main()
