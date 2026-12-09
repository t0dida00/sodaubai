import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ViewBeacon } from "./view-beacon";

describe("ViewBeacon", () => {
  beforeEach(() => sessionStorage.clear());

  it("counts a post's view once per tab, and each post on its own", () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const { unmount } = render(<ViewBeacon id="fb-1" />);
    unmount();
    render(<ViewBeacon id="fb-1" />); // coming back to the same post
    render(<ViewBeacon id="fb 2" />);
    expect(fetchMock.mock.calls.map((c) => (c as unknown[])[0])).toEqual(["/api/posts/fb-1/view", "/api/posts/fb%202/view"]);
    expect(fetchMock).toHaveBeenCalledWith("/api/posts/fb-1/view", { method: "POST", keepalive: true });
  });
});
