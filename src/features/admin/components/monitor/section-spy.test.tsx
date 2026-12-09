import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SectionSpy } from "./section-spy";

const IDS = ["crawl", "posts", "takedowns", "settings"] as const;

/** Puts the sections on the page with their headings `tops[i]` px from the top of the window. */
function place(tops: number[]) {
  IDS.forEach((id, i) => {
    document.getElementById(id)!.getBoundingClientRect = () => ({ top: tops[i] }) as DOMRect;
  });
}

async function scroll() {
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
}

describe("SectionSpy", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/admin/monitor");
    document.body.innerHTML = IDS.map((id) => `<section id="${id}"></section>`).join("");
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
  });
  afterEach(() => vi.restoreAllMocks());

  it("starts on the first section, then keeps the hash on the section being read as the page scrolls", async () => {
    const changes = vi.fn();
    window.addEventListener("sodaubai:hash", changes);
    render(<SectionSpy ids={IDS} />);
    expect(window.location.hash).toBe("#crawl");

    place([-900, -100, 400, 1200]);
    await scroll();
    expect(window.location.hash).toBe("#posts");
    place([-1500, -700, 120, 900]);
    await scroll();
    expect(window.location.hash).toBe("#takedowns");
    expect(changes).toHaveBeenCalledTimes(3);
    window.removeEventListener("sodaubai:hash", changes);
  });

  it("counts the last section once the page reaches its end, and leaves a hash in the address alone at first", async () => {
    window.history.replaceState(null, "", "/admin/monitor#posts");
    render(<SectionSpy ids={IDS} />);
    expect(window.location.hash).toBe("#posts");

    place([-2000, -1200, -400, 300]); // the last heading never reaches the top
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: window.innerHeight + window.scrollY });
    await scroll();
    expect(window.location.hash).toBe("#settings");
  });
});
