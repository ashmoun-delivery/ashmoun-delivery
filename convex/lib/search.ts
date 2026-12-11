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

const WORD = /[\p{L}\p{N}]+/gu;
const MIN_STEM = 2;
const WORD_PREFIXES = ["وبال", "وال", "بال", "ال", "و"];
const QUERY_PREFIXES = ["وال", "بال", "ال"];

function prefixLength(word: string, prefixes: string[], minStem: number) {
  return prefixes.find((prefix) => word.startsWith(prefix) && word.length - prefix.length >= minStem)?.length ?? 0;
}

function wordStarts(text: string) {
  return Array.from(text.matchAll(WORD)).flatMap(({ 0: word, index }) => {
    const prefix = prefixLength(word, WORD_PREFIXES, MIN_STEM);
    return prefix === 0 ? [index] : [index, index + prefix];
  });
}

/** The normalized text plus each word without a leading و / ال / بال / وال / وبال, since the index only matches word starts. */
export function searchText({ name, description }: { name: string; description: string }) {
  const normalized = normalizeSearch(`${name} ${description}`);
  const stems = Array.from(normalized.matchAll(WORD)).flatMap(({ 0: word }) => {
    const prefix = prefixLength(word, WORD_PREFIXES, MIN_STEM);
    return prefix === 0 ? [] : [word.slice(prefix)];
  });
  return [normalized, ...stems].join(" ");
}

/** The query's words; a leading ال is dropped, so «الفراخ» finds «فراخ». */
export function searchTerms(query: string) {
  return Array.from(normalizeSearch(query).matchAll(WORD), ({ 0: word }) => word.slice(prefixLength(word, QUERY_PREFIXES, MIN_STEM)));
}

/** Every term starts a word of the already-normalized text, the way the search index matches the last term. */
export function matchesAllTerms(normalized: string, terms: string[]) {
  const starts = wordStarts(normalized);
  return terms.every((term) => starts.some((start) => normalized.startsWith(term, start)));
}

/** The [start, end) ranges of `text` whose words start with a query term, with the word's ال, for highlighting. */
export function matchRanges(text: string, query: string) {
  const terms = searchTerms(query);
  const origin: number[] = [];
  let normalized = "";
  for (let i = 0; i < text.length; i++) {
    const mapped = normalizeChar(text[i]);
    normalized += mapped;
    for (let k = 0; k < mapped.length; k++) origin.push(i);
  }
  const ranges: { start: number; end: number }[] = [];
  for (const start of wordStarts(normalized)) {
    const length = Math.max(0, ...terms.filter((term) => normalized.startsWith(term, start)).map((term) => term.length));
    const from = normalized.startsWith("ال", start - 2) ? start - 2 : start;
    if (length === 0 || origin[from] < (ranges.at(-1)?.end ?? 0)) continue;
    let end = origin[start + length - 1] + 1;
    while (end < text.length && normalizeChar(text[end]) === "") end++;
    ranges.push({ start: origin[from], end });
  }
  return ranges;
}
