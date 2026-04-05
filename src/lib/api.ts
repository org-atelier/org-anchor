const BASE_URL = "http://localhost:8181";

export type SearchResult = {
  docid: string;
  file: string;
  title: string;
  score: number;
  snippet: string;
  identifier: string | null;
};

export async function search(
  query: string,
  n = 5,
  signal?: AbortSignal,
): Promise<SearchResult[]> {
  const res = await fetch(
    `${BASE_URL}/search?q=${encodeURIComponent(query)}&n=${n}`,
    { signal },
  );
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);
  const data = await res.json();
  return data.results;
}

export async function clip(
  url: string,
  title: string,
  content: string,
): Promise<{ path: string }> {
  const res = await fetch(`${BASE_URL}/clip`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, title, content }),
  });
  if (!res.ok) throw new Error(`Clip failed: ${res.status}`);
  return res.json();
}

export async function healthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
