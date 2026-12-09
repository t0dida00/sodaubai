import { describe, expect, it } from "vitest";
import { sourceName } from "./source";

describe("sourceName", () => {
  it.each([
    ["https://www.facebook.com/groups/123/posts/456/", "Facebook"],
    ["https://m.facebook.com/groups/123/permalink/456", "Facebook"],
    ["https://fb.com/1", "Facebook"],
    ["https://www.threads.com/@a/post/1", "Threads"],
    ["https://x.com/a/status/1", "X"],
    ["https://twitter.com/a/status/1", "X"],
    ["https://www.instagram.com/p/abc/", "Instagram"],
    ["https://www.example.vn/bai-viet", "example.vn"],
    ["https://notfacebook.com/1", "notfacebook.com"],
  ])("%s → %s", (url, name) => {
    expect(sourceName(url)).toBe(name);
  });

  it.each(["", "không phải link", "javascript:alert(1)"])("has no name for %j", (url) => {
    expect(sourceName(url)).toBeNull();
  });
});

