import { search, clip, healthCheck, type SearchResult } from "../lib/api";

const searchInput = document.getElementById("search-input") as HTMLInputElement;
const resultsDiv = document.getElementById("results")!;
const statusDiv = document.getElementById("status")!;
const clipBtn = document.getElementById("clip-btn") as HTMLButtonElement;

let currentAbort: AbortController | null = null;
let currentPage: { title: string; content: string; url: string } | null = null;

// Check server health
async function checkStatus() {
  const ok = await healthCheck();
  statusDiv.textContent = ok ? "🟢" : "🔴 Server offline";
  statusDiv.title = ok
    ? "Connected to org-qmd"
    : "Start server: qmd mcp --http --daemon";
}

// Render search results
function renderResults(results: SearchResult[]) {
  if (results.length === 0) {
    resultsDiv.innerHTML = '<div class="empty">No related notes found</div>';
    return;
  }
  resultsDiv.innerHTML = results
    .map(
      (r) => `
    <div class="result-card" data-docid="${r.docid}">
      <div class="result-header">
        <span class="result-title">${escapeHtml(r.title)}</span>
        <span class="result-score">${Math.round(r.score * 100)}%</span>
      </div>
      <div class="result-snippet">${escapeHtml(r.snippet)}</div>
      <div class="result-file">${escapeHtml(r.file)}</div>
    </div>
  `,
    )
    .join("");
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Debounced search
let debounceTimer: ReturnType<typeof setTimeout>;
function debouncedSearch(query: string) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    if (!query.trim()) {
      resultsDiv.innerHTML = "";
      return;
    }
    currentAbort?.abort();
    currentAbort = new AbortController();
    try {
      const results = await search(query, 5, currentAbort.signal);
      renderResults(results);
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== "AbortError") {
        resultsDiv.innerHTML = `<div class="error">${escapeHtml(e.message)}</div>`;
      }
    }
  }, 500);
}

// Manual search
searchInput.addEventListener("input", () => {
  debouncedSearch(searchInput.value);
});

// Auto-search on page content
chrome.storage.session.get("pageContent", (data) => {
  if (data.pageContent) {
    currentPage = data.pageContent;
    clipBtn.disabled = false;
    // Auto-search with page content (first 500 chars as query)
    const autoQuery = currentPage!.content.slice(0, 500);
    debouncedSearch(autoQuery);
  }
});

// Listen for new page content
chrome.storage.session.onChanged.addListener((changes) => {
  if (changes.pageContent?.newValue) {
    currentPage = changes.pageContent.newValue;
    clipBtn.disabled = false;
    const autoQuery = currentPage!.content.slice(0, 500);
    debouncedSearch(autoQuery);
  }
});

// Clip button
clipBtn.addEventListener("click", async () => {
  if (!currentPage) return;
  clipBtn.disabled = true;
  clipBtn.textContent = "📎 Clipping...";
  try {
    const result = await clip(
      currentPage.url,
      currentPage.title,
      currentPage.content,
    );
    clipBtn.textContent = `✅ Clipped: ${result.path.split("/").pop()}`;
    setTimeout(() => {
      clipBtn.textContent = "📎 Clip to wiki";
      clipBtn.disabled = false;
    }, 3000);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    clipBtn.textContent = `❌ ${msg}`;
    setTimeout(() => {
      clipBtn.textContent = "📎 Clip to wiki";
      clipBtn.disabled = false;
    }, 3000);
  }
});

// Initial status check
checkStatus();
// Re-check every 30s
setInterval(checkStatus, 30000);
