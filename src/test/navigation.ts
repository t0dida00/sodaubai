/**
 * next/navigation mock for tests: the URL lives in memory; router.push/replace change it and re-render components.
 */
import { useMemo, useSyncExternalStore } from "react";
import { vi } from "vitest";

let url = new URL("http://localhost/");
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setTestUrl(path: string) {
  url = new URL(path, "http://localhost");
  listeners.forEach((l) => l());
}

export function currentTestUrl() {
  return url.pathname + url.search;
}

export const router = {
  push: vi.fn((href: string) => setTestUrl(href)),
  replace: vi.fn((href: string) => setTestUrl(href)),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

export function resetNavigation() {
  url = new URL("http://localhost/");
  Object.values(router).forEach((fn) => fn.mockClear());
}

export function useRouter() {
  return router;
}

export function useSearchParams() {
  const search = useSyncExternalStore(subscribe, () => url.search);
  return useMemo(() => new URLSearchParams(search), [search]);
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => url.pathname);
}

export function useParams() {
  return {};
}

/** Like Next's notFound(): throws, so callers stop; tests can assert on the message. */
export function notFound(): never {
  throw new Error("NEXT_NOT_FOUND");
}

/** Tests never see Next's internal errors, so there is nothing to re-throw. */
export function unstable_rethrow() {}
