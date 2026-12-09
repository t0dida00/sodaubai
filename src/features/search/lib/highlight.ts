import { findTerm, parseTerms, prepare } from "@/lib/text";

export interface Segment {
  text: string;
  match: boolean;
}

/**
 * Splits `text` into segments, marking those that match the query using the same rules as search (`parseTerms`):
 * terms typed without diacritics match any diacritics ("cau giay" → "Cầu Giấy"), terms typed with diacritics must match
 * exactly ("quán" does not highlight "Quận"). Single-character terms are not highlighted. Positions are per character,
 * so the original text is preserved.
 */
export function highlight(text: string, query: string): Segment[] {
  const terms = parseTerms(query).filter((t) => t.folded.length >= 2);
  if (!terms.length || !text) return [{ text, match: false }];

  const chars = Array.from(text.normalize("NFC"));
  const prepared = prepare(text);
  const hit = new Array<boolean>(chars.length).fill(false);

  for (const term of terms) {
    for (const i of findTerm(prepared, term)) {
      for (let k = i; k < i + term.folded.length; k++) hit[k] = true;
    }
  }

  // Also highlight the space between two matching words, so "Cầu Giấy" becomes a single block
  for (let i = 1; i < chars.length - 1; i++) {
    if (!hit[i] && /\s/.test(chars[i]) && hit[i - 1] && hit[i + 1]) hit[i] = true;
  }

  const segments: Segment[] = [];
  chars.forEach((ch, i) => {
    const last = segments[segments.length - 1];
    if (last && last.match === hit[i]) last.text += ch;
    else segments.push({ text: ch, match: hit[i] });
  });
  return segments;
}
