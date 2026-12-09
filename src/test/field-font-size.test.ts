// @vitest-environment node
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Safari on iPhone zooms the page in when a text field smaller than 16px gets the focus. Every input, textarea and
 * select (and the shared classes they use) keeps its text at 16px or more: text-base or larger, never text-xs,
 * text-sm or text-[<16px].
 */

const SMALL = /\btext-(xs|sm|\[(1[0-5]|[0-9])px\])(?![\w-])/;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return path.endsWith(".tsx") && !path.includes(".test.") ? [path] : [];
  });
}

describe("form fields", () => {
  it("are at least 16px, so focusing one does not zoom the page on iPhone", () => {
    const small: string[] = [];
    for (const file of sources("src")) {
      const text = readFileSync(file, "utf8");
      const line = (at: number) => text.slice(0, at).split("\n").length;
      // Fields: their own classes
      for (const m of text.matchAll(/<(input|textarea|select|SelectBox)\b([\s\S]*?)\/?>/g)) {
        if (/type="(checkbox|radio|hidden)"/.test(m[2])) continue;
        const cls = m[2].match(/className=(\{`[\s\S]*?`\}|"[^"]*"|\{[^}]*\})/)?.[1] ?? "";
        if (SMALL.test(cls)) small.push(`${file}:${line(m.index)}`);
      }
      // The shared field classes
      for (const m of text.matchAll(/const (inputClass|fieldClass|selectClass|dateInput|control)\s*=([\s\S]*?);/g)) {
        if (SMALL.test(m[2])) small.push(`${file}:${line(m.index)} (${m[1]})`);
      }
    }
    expect(small).toEqual([]);
  });
});
