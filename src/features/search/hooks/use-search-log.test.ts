import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEARCH_LOG_DELAY_MS, resetSearchLog, useSearchLog } from "./use-search-log";

describe("useSearchLog", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers();
    resetSearchLog();
    fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.useRealTimers());

  const sent = () => fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body).q);

  it("logs a keyword only once it has stayed unchanged, never the partial words typed on the way", () => {
    const { rerender } = renderHook(({ q }) => useSearchLog(q), { initialProps: { q: "lừ" } });
    vi.advanceTimersByTime(500);
    rerender({ q: "lừa đảo" });
    vi.advanceTimersByTime(SEARCH_LOG_DELAY_MS - 1);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(sent()).toEqual(["lừa đảo"]);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/search-log");
  });

  it("does not count the same search twice (paging, filters) and skips empty or 1-letter keywords", () => {
    const { rerender } = renderHook(({ q }) => useSearchLog(q), { initialProps: { q: "Spa" } });
    vi.advanceTimersByTime(SEARCH_LOG_DELAY_MS);
    rerender({ q: "" });
    vi.advanceTimersByTime(SEARCH_LOG_DELAY_MS);
    rerender({ q: "spa " });
    vi.advanceTimersByTime(SEARCH_LOG_DELAY_MS);
    rerender({ q: "a" });
    vi.advanceTimersByTime(SEARCH_LOG_DELAY_MS);
    expect(sent()).toEqual(["Spa"]);
  });
});
