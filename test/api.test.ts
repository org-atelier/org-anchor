import { describe, test, expect, vi, beforeEach } from "vitest";

// Mock fetch
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Import after mocking
import { search, clip, healthCheck } from "../src/lib/api";

beforeEach(() => {
  mockFetch.mockReset();
});

describe("search", () => {
  test("sends GET request with query params", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ results: [{ title: "Test", score: 0.9 }] }),
    });
    const results = await search("knowledge management");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8181/search?q=knowledge%20management&n=5",
      expect.any(Object),
    );
    expect(results).toEqual([{ title: "Test", score: 0.9 }]);
  });

  test("throws on non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
    await expect(search("test")).rejects.toThrow("Search failed: 500");
  });
});

describe("clip", () => {
  test("sends POST with url, title, content", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ path: "/org/raw/clips/test.org" }),
    });
    const result = await clip("https://example.com", "Test", "Content");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8181/clip",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          url: "https://example.com",
          title: "Test",
          content: "Content",
        }),
      }),
    );
    expect(result.path).toBe("/org/raw/clips/test.org");
  });

  test("throws on non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 400 });
    await expect(clip("url", "t", "c")).rejects.toThrow("Clip failed: 400");
  });
});

describe("healthCheck", () => {
  test("returns true when server responds ok", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true });
    expect(await healthCheck()).toBe(true);
  });

  test("returns false on network error", async () => {
    mockFetch.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect(await healthCheck()).toBe(false);
  });
});
