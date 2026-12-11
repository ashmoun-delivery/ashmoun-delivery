const LETTERS: Record<string, string> = {
  "أ": "ا",
  "إ": "ا",
  "آ": "ا",
  "ٱ": "ا",
  "ة": "ه",
  "ى": "ي",
  "ؤ": "و",
  "ئ": "ي",
};

const TATWEEL = 0x640;
const SUPERSCRIPT_ALEF = 0x670;

function normalizeChar(char: string) {
  const code = char.charCodeAt(0);
  const tashkeel = code >= 0x64b && code <= 0x65f;
  if (tashkeel || code === SUPERSCRIPT_ALEF || code === TATWEEL) return "";
  const arabicDigit = (code >= 0x660 && code <= 0x669) || (code >= 0x6f0 && code <= 0x6f9);
  if (arabicDigit) return String(code % 16);
  return LETTERS[char] ?? char.toLowerCase();
}

/** One spelling for the variants people type: أحمد/احمد, مشوية/مشويه, على/علي, فَرَاخ/فــراخ, ٣/3, Latin case. */
export function normalizeSearch(text: string) {
  return Array.from(text, normalizeChar).join("");
}

export function searchText({ name, description }: { name: string; description: string }) {
  return normalizeSearch(`${name} ${description}`);
}

export function searchTerms(query: string) {
  return normalizeSearch(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term !== "");
}

function wordStarts(text: string) {
  return Array.from(text.matchAll(/[\p{L}\p{N}]+/gu), (match) => match.index);
}

/** Every term starts a word of the already-normalized text, the way the search index matches the last term. */
export function matchesAllTerms(normalized: string, terms: string[]) {
  const starts = wordStarts(normalized);
  return terms.every((term) => starts.some((start) => normalized.startsWith(term, start)));
}

/** The [start, end) ranges of `text` whose words start with a query term, for highlighting. */
export function matchRanges(text: string, query: string) {
  const terms = searchTerms(query);
  const origin: number[] = [];
  let normalized = "";
  for (let i = 0; i < text.length; i++) {
    const mapped = normalizeChar(text[i]);
    normalized += mapped;
    for (let k = 0; k < mapped.length; k++) origin.push(i);
  }
  return wordStarts(normalized).flatMap((start) => {
    const length = Math.max(0, ...terms.filter((term) => normalized.startsWith(term, start)).map((term) => term.length));
    if (length === 0) return [];
    let end = origin[start + length - 1] + 1;
    while (end < text.length && normalizeChar(text[end]) === "") end++;
    return [{ start: origin[start], end }];
  });
}
