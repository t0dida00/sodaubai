import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { useCrawlWatchStore } from "@/features/admin/store/crawl-watch-store";
import { useFilterStore } from "@/features/search/store/filter-store";
import { resetNavigation } from "./navigation";

vi.mock("next/navigation", () => import("./navigation"));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  resetNavigation();
  useFilterStore.setState(useFilterStore.getInitialState(), true);
  useCrawlWatchStore.setState(useCrawlWatchStore.getInitialState(), true);
  useToastStore.setState(useToastStore.getInitialState(), true);
});

// connection() marks a route as answered per request; outside a Next.js request (tests) it has nothing to wait for
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));
