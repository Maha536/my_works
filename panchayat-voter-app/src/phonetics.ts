/** Same folding rules as tools/phonetics.py. Query spelling has to match the stored key. */

const VIRAMA = "్";
const CONSONANTS: Record<string, string> = {
  క: "k", ఖ: "kh", గ: "g", ఘ: "gh", ఙ: "ng",
  చ: "ch", ఛ: "chh", జ: "j", ఝ: "jh", ఞ: "ny",
  ట: "t", ఠ: "th", డ: "d", ఢ: "dh", ణ: "n",
  త: "t", థ: "th", ద: "d", ధ: "dh", న: "n",
  ప: "p", ఫ: "ph", బ: "b", భ: "bh", మ: "m",
  య: "y", ర: "r", ల: "l", వ: "v", శ: "sh", ష: "sh", స: "s", హ: "h",
  ళ: "l", ఱ: "r",
};
const VOWEL_SIGNS: Record<string, string> = {
  "ా": "a", "ి": "i", "ీ": "i", "ు": "u", "ూ": "u", "ృ": "ru",
  "ె": "e", "ే": "e", "ై": "ai", "ొ": "o", "ో": "o", "ౌ": "ou",
};
const INDEPENDENT: Record<string, string> = {
  అ: "a", ఆ: "a", ఇ: "i", ఈ: "i", ఉ: "u", ఊ: "u", ఋ: "ru",
  ఎ: "e", ఏ: "e", ఐ: "ai", ఒ: "o", ఓ: "o", ఔ: "ou",
};
const ANUSVARA: Record<string, string> = { "ం": "m", "ఁ": "n", "ః": "h" };

const TELUGU_DIGITS: Record<string, string> = {
  "౦": "0", "౧": "1", "౨": "2", "౩": "3", "౪": "4",
  "౫": "5", "౬": "6", "౭": "7", "౮": "8", "౯": "9",
};

export function cleanTelugu(text: string): string {
  let out = "";
  for (const ch of text.replaceAll("\u00a0", " ").replaceAll("\u200c", "").replaceAll("\u200d", "")) {
    out += TELUGU_DIGITS[ch] ?? ch;
  }
  out = out.replace(/([ాిీుూృెేైొోౌ])\1+/g, "$1");
  return out.replace(/\s+/g, " ").trim();
}

function anusvara(following: string): string {
  if (following.startsWith("p") || following.startsWith("b") || following.startsWith("m")) return "m";
  return "n";
}

export function transliterateRaw(text: string): string {
  const s = cleanTelugu(text);
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\n" || c === "\t") {
      out.push(" ");
      i += 1;
      continue;
    }
    if (c.charCodeAt(0) < 128) {
      out.push(c.toLowerCase());
      i += 1;
      continue;
    }
    if (INDEPENDENT[c]) {
      out.push(INDEPENDENT[c]);
      i += 1;
      if (i < s.length && ANUSVARA[s[i]]) {
        const mark = s[i];
        const nxt = i + 1 < s.length && CONSONANTS[s[i + 1]] ? CONSONANTS[s[i + 1]] : "";
        out.push(mark === "ం" ? anusvara(nxt) : ANUSVARA[mark]);
        i += 1;
      }
      continue;
    }
    if (CONSONANTS[c]) {
      const parts = [CONSONANTS[c]];
      i += 1;
      while (i + 1 < s.length && s[i] === VIRAMA && CONSONANTS[s[i + 1]]) {
        parts.push(CONSONANTS[s[i + 1]]);
        i += 2;
      }
      let vowel = "a";
      if (i < s.length && s[i] === VIRAMA) {
        vowel = "";
        i += 1;
      } else if (i < s.length && VOWEL_SIGNS[s[i]]) {
        vowel = VOWEL_SIGNS[s[i]];
        i += 1;
      }
      let extra = "";
      if (i < s.length && ANUSVARA[s[i]]) {
        const mark = s[i];
        i += 1;
        if (mark === "ం") {
          const nxt = i < s.length && CONSONANTS[s[i]] ? CONSONANTS[s[i]] : "";
          extra = nxt ? anusvara(nxt) : "m";
        } else {
          extra = ANUSVARA[mark];
        }
      }
      out.push(parts.join("") + vowel + extra);
      continue;
    }
    i += 1;
  }
  return out.join("").replace(/\s+/g, " ").trim();
}

export function looseKey(text: string): string {
  const source = /[\u0c00-\u0c7f]/.test(text) ? transliterateRaw(text) : text;
  let s = source.toLowerCase().replaceAll("x", "ks");
  const pairs: Array<[string, string]> = [
    ["chh", "ch"], ["kh", "k"], ["gh", "g"], ["th", "t"], ["dh", "d"],
    ["ph", "p"], ["bh", "b"], ["sh", "s"], ["w", "v"], ["z", "j"], ["q", "k"],
  ];
  for (const [a, b] of pairs) s = s.replaceAll(a, b);
  s = s.replaceAll("h", "");
  s = s.replace(/[^a-z0-9 ]+/g, "");
  s = s.replace(/(.)\1+/g, "$1");
  return s.replace(/\s+/g, " ").trim();
}

export function skeleton(key: string): string {
  return key.replace(/[aeiou ]+/g, "");
}
