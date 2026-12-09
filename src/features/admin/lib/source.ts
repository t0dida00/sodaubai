import { SOURCE_PLATFORMS } from "@/lib/constants";

/**
 * Name of the place an original post lives at, from its address: the platform ("Facebook") when it is a known one,
 * otherwise the site's host without "www."; null when the address is missing or not a web address.
 */
export function sourceName(url: string): string | null {
  let host: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    host = parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
  const platform = SOURCE_PLATFORMS.find(({ domains }) => domains.some((d) => host === d || host.endsWith(`.${d}`)));
  return platform?.label ?? host.replace(/^www\./, "");
}

