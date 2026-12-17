"""Telugu to readable English, plus a loose key so similar spellings match."""

import re

VIRAMA = "్"
CONSONANTS = {
    "క": "k",
    "ఖ": "kh",
    "గ": "g",
    "ఘ": "gh",
    "ఙ": "ng",
    "చ": "ch",
    "ఛ": "chh",
    "జ": "j",
    "ఝ": "jh",
    "ఞ": "ny",
    "ట": "t",
    "ఠ": "th",
    "డ": "d",
    "ఢ": "dh",
    "ణ": "n",
    "త": "t",
    "థ": "th",
    "ద": "d",
    "ధ": "dh",
    "న": "n",
    "ప": "p",
    "ఫ": "ph",
    "బ": "b",
    "భ": "bh",
    "మ": "m",
    "య": "y",
    "ర": "r",
    "ల": "l",
    "వ": "v",
    "శ": "sh",
    "ష": "sh",
    "స": "s",
    "హ": "h",
    "ళ": "l",
    "ఱ": "r",
}
VOWEL_SIGNS = {
    "ా": "a",
    "ి": "i",
    "ీ": "i",
    "ు": "u",
    "ూ": "u",
    "ృ": "ru",
    "ె": "e",
    "ే": "e",
    "ై": "ai",
    "ొ": "o",
    "ో": "o",
    "ౌ": "ou",
}
INDEPENDENT = {
    "అ": "a",
    "ఆ": "a",
    "ఇ": "i",
    "ఈ": "i",
    "ఉ": "u",
    "ఊ": "u",
    "ఋ": "ru",
    "ఎ": "e",
    "ఏ": "e",
    "ఐ": "ai",
    "ఒ": "o",
    "ఓ": "o",
    "ఔ": "ou",
}
ANUSVARA = {"ం": "m", "ఁ": "n", "ః": "h"}
TELUGU_DIGITS = str.maketrans("౦౧౨౩౪౫౬౭౮౯", "0123456789")
TELUGU_CHAR = re.compile(r"[\u0c00-\u0c7f]")
INDEPENDENT_VOWELS = set("అఆఇఈఉఊఋఎఏఐఒఓఔ")


def glue_telugu_syllables(text: str) -> str:
    """Drop spaces that PDF layout wrongly put inside one Telugu word."""
    out: list[str] = []
    i = 0
    while i < len(text):
        ch = text[i]
        if ch != " ":
            out.append(ch)
            i += 1
            continue
        j = i
        while j < len(text) and text[j] == " ":
            j += 1
        left_run = ""
        for k in range(len(out) - 1, -1, -1):
            if TELUGU_CHAR.match(out[k]):
                left_run = out[k] + left_run
            else:
                break
        right = text[j] if j < len(text) else ""
        join = False
        if left_run and right and TELUGU_CHAR.match(right):
            last = left_run[-1]
            if right in INDEPENDENT_VOWELS:
                join = False
            elif right in "ాిీుూృెేైొోౌ్":
                join = True
            elif len(left_run) <= 1:
                join = True
            elif len(left_run) == 2 and last in "ాిీుూృెేైొోౌ్":
                join = True
        if join:
            i = j
        else:
            out.append(" ")
            i += 1
    return "".join(out)


def fix_pdf_digit_glitch(text: str) -> str:
    text = re.sub(r"([\u0c00-\u0c7f])0([\u0c00-\u0c7f])", r"\1\2", text)
    text = re.sub(r"([\u0c00-\u0c7f])0\b", r"\1", text)
    return text


def dedupe_words(text: str) -> str:
    words = text.split()
    if len(words) >= 4 and words[0] == words[-1]:
        inner = words[1:-1]
        half = len(inner) // 2
        if len(inner) >= 2 and inner[:half] == inner[half : half * 2]:
            inner = inner[:half]
        words = [words[0], *inner]
    if len(words) >= 4:
        half = len(words) // 2
        if words[:half] == words[half : half * 2]:
            words = words[:half]
    cleaned: list[str] = []
    for word in words:
        if not cleaned or cleaned[-1] != word:
            cleaned.append(word)
    return " ".join(cleaned)


def clean_telugu(text: str) -> str:
    import unicodedata

    text = unicodedata.normalize("NFC", text)
    text = text.replace("\xa0", " ").replace("\u200c", "").replace("\u200d", "")
    text = text.translate(TELUGU_DIGITS)
    text = re.sub(r"([ాిీుూృెేైొోౌ])\1+", r"\1", text)
    text = re.sub(r"\s+", " ", text).strip()
    text = glue_telugu_syllables(text)
    text = fix_pdf_digit_glitch(text)
    text = dedupe_words(text)
    return text


def _anusvara(following: str) -> str:
    if following.startswith(("p", "b", "m")):
        return "m"
    return "n"


def transliterate_raw(text: str) -> str:
    s = clean_telugu(text)
    out: list[str] = []
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c.isspace():
            out.append(" ")
            i += 1
            continue
        if c.isascii():
            out.append(c.lower())
            i += 1
            continue
        if c in INDEPENDENT:
            out.append(INDEPENDENT[c])
            i += 1
            if i < n and s[i] in ANUSVARA:
                nxt = ""
                if i + 1 < n and s[i + 1] in CONSONANTS:
                    nxt = CONSONANTS[s[i + 1]]
                mark = s[i]
                out.append(_anusvara(nxt) if mark == "ం" else ANUSVARA[mark])
                i += 1
            continue
        if c in CONSONANTS:
            parts = [CONSONANTS[c]]
            i += 1
            while i + 1 < n and s[i] == VIRAMA and s[i + 1] in CONSONANTS:
                parts.append(CONSONANTS[s[i + 1]])
                i += 2
            vowel = "a"
            if i < n and s[i] == VIRAMA:
                vowel = ""
                i += 1
            elif i < n and s[i] in VOWEL_SIGNS:
                vowel = VOWEL_SIGNS[s[i]]
                i += 1
            extra = ""
            if i < n and s[i] in ANUSVARA:
                mark = s[i]
                i += 1
                if mark == "ం":
                    nxt = ""
                    if i < n and s[i] in CONSONANTS:
                        nxt = CONSONANTS[s[i]]
                    extra = "m" if not nxt else _anusvara(nxt)
                else:
                    extra = ANUSVARA[mark]
            out.append("".join(parts) + vowel + extra)
            continue
        i += 1
    return re.sub(r"\s+", " ", "".join(out)).strip()


def display_name(text: str) -> str:
    raw = transliterate_raw(text)
    raw = (
        raw.replace("shva", "swa")
        .replace("shve", "swe")
        .replace("shvi", "swi")
        .replace("shvo", "swo")
        .replace("shvu", "swu")
        .replace("sva", "swa")
        .replace("sve", "swe")
        .replace("svi", "swi")
        .replace("svo", "swo")
        .replace("svu", "swu")
    )
    raw = re.sub(r"aa+", "a", raw)
    words = []
    for word in raw.split():
        if word == "ravu":
            word = "rao"
        if word:
            words.append(word[:1].upper() + word[1:])
    return " ".join(words)


def loose_key(text: str) -> str:
    """Fold English or Telugu into one comparable spelling."""
    source = text
    if re.search(r"[\u0c00-\u0c7f]", text):
        source = transliterate_raw(text)
    s = source.lower()
    s = s.replace("x", "ks")
    for a, b in (
        ("chh", "ch"),
        ("kh", "k"),
        ("gh", "g"),
        ("th", "t"),
        ("dh", "d"),
        ("ph", "p"),
        ("bh", "b"),
        ("sh", "s"),
        ("w", "v"),
        ("z", "j"),
        ("q", "k"),
    ):
        s = s.replace(a, b)
    s = s.replace("h", "")
    s = re.sub(r"[^a-z0-9 ]+", "", s)
    s = re.sub(r"(.)\1+", r"\1", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def skeleton(key: str) -> str:
    return re.sub(r"[aeiou ]+", "", key)
