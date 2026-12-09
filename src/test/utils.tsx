import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { NextRequest } from "next/server";
import type { ReactElement } from "react";
import { vi } from "vitest";
import { GET as getMeta } from "@/app/api/meta/route";
import { GET as getPost } from "@/app/api/posts/[id]/route";
import { GET as getPosts } from "@/app/api/posts/route";

export function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: Infinity },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

/** Redirect the browser's fetch to call the real route handlers directly — tests both UI and API. */
export function mockApi() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname === "/api/posts") return getPosts(new NextRequest(url));
    if (url.pathname === "/api/meta") return getMeta();
    const match = url.pathname.match(/^\/api\/posts\/([^/]+)$/);
    if (match) {
      const ctx = {
        params: Promise.resolve({ id: decodeURIComponent(match[1]) }),
      } as RouteContext<"/api/posts/[id]">;
      return getPost(new Request(url), ctx);
    }
    return new Response("not found", { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** fetch always returns a server error — for testing error states. */
export function mockApiFailure(status = 500) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: "Máy chủ đang lỗi" }), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
