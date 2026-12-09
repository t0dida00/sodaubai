import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const KEY = "0123456789abcdef0123456789abcdef.jpg";
const ctx = (key: string) => ({ params: Promise.resolve({ key }) });
const call = (key: string, headers?: HeadersInit) => GET(new Request(`http://localhost/api/media/${key}`, { headers }), ctx(key));

describe("GET /api/media/:key", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("answers 404 on the mock (no backend) and for a name the media store never gives", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await call(KEY)).status).toBe(404);
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    expect((await call("..%2Fsecret")).status).toBe(404);
    expect((await call("photo.jpg")).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("streams the backend's file with its type, passing the range on", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend.test/");
    const fetchMock = vi.fn(
      async () =>
        new Response("BYTES", {
          status: 206,
          headers: { "content-type": "video/mp4", "content-range": "bytes 0-4/5", "set-cookie": "a=b", "cache-control": "public, max-age=300" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await call(KEY.replace(".jpg", ".mp4"), { range: "bytes=0-4" });
    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/api/v1/media/0123456789abcdef0123456789abcdef.mp4", {
      headers: { range: "bytes=0-4" },
      cache: "no-store",
    });
    expect(res.status).toBe(206);
    expect(await res.text()).toBe("BYTES");
    expect(res.headers.get("content-type")).toBe("video/mp4");
    expect(res.headers.get("content-range")).toBe("bytes 0-4/5");
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    // Only the listed headers are passed on
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("answers 404 when the backend has no such file (or its post was taken down) and 502 when it cannot be reached", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    expect((await call(KEY)).status).toBe(404);
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("down"))));
    expect((await call(KEY)).status).toBe(502);
  });
});
