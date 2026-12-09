// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// jsdom doesn't apply real CSS, so check the rules in globals.css directly (verified in a real browser).
it("mọi nút, select và role=button có con trỏ bàn tay (Tailwind v4 không còn mặc định)", () => {
  const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
  const rule = css.match(/@layer base \{([\s\S]*?)\{\s*cursor: pointer;/)?.[1] ?? "";
  for (const selector of ["button:not(:disabled)", '[role="button"]', "select:not(:disabled)"]) {
    expect(rule).toContain(selector);
  }
});
