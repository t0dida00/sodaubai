/** Strip Vietnamese diacritics + lowercase for diacritic-insensitive search. */
export function normalize(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
}

/**
 * A keyword prepared for matching. `folded`: diacritic-stripped, lowercase. `exact[k]`: the accented character that must match exactly
 * at position k, or `null` if that character matches regardless of diacritics. For words typed without diacritics, `exact` is all `null`.
 */
export interface Term {
  folded: string;
  exact: (string | null)[];
}

/** Strip diacritics per character, keeping the length so positions in the folded string match the original. */
function foldChars(chars: string[]) {
  return chars.map((ch) => (normalize(ch) || ch).charAt(0));
}

const toChars = (text: string) => Array.from(text.normalize("NFC"), (ch) => ch.toLowerCase().charAt(0));

/**
 * Split a keyword into words. Words typed with diacritics (including "đ") must match them exactly: "quán" doesn't match "Quận",
 * while "quan" matches both.
 */
export function parseTerms(query: string): Term[] {
  return query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const chars = toChars(word);
      const folded = foldChars(chars);
      const accented = chars.some((ch, i) => ch !== folded[i]);
      return {
        folded: folded.join(""),
        exact: chars.map((ch) => (accented ? ch : null)),
      };
    });
}

/** Join words into a contiguous phrase (separated by exactly one space). */
export function phraseOf(terms: Term[]): Term {
  return terms.reduce<Term>(
    (acc, t, i) =>
      i === 0
        ? t
        : {
            folded: `${acc.folded} ${t.folded}`,
            exact: [...acc.exact, null, ...t.exact],
          },
    { folded: "", exact: [] },
  );
}

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);

/** String prepared for repeated searching: original characters (lowercase) and a same-length diacritic-stripped copy. */
export function prepare(text: string) {
  const chars = toChars(text);
  return { chars, folded: foldChars(chars).join("") };
}

/**
 * Positions (in characters) of every occurrence of `term` in `text`. A 1-character term must be a whole word
 * ("a" matches in "Shop mẫu A", but not the "a" inside "hàng").
 */
export function findTerm(text: ReturnType<typeof prepare>, term: Term): number[] {
  const hits: number[] = [];
  const n = term.folded.length;
  if (!n) return hits;
  for (let i = text.folded.indexOf(term.folded); i !== -1; i = text.folded.indexOf(term.folded, i + 1)) {
    if (n === 1 && (isWordChar(text.chars[i - 1]) || isWordChar(text.chars[i + 1]))) continue;
    if (term.exact.every((ch, k) => ch === null || text.chars[i + k] === ch)) hits.push(i);
  }
  return hits;
}
