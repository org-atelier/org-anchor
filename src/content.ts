import { Readability } from "@mozilla/readability";

// Extract page content and send to background
function extractContent(): {
  title: string;
  content: string;
  url: string;
} | null {
  const clone = document.cloneNode(true) as Document;
  const reader = new Readability(clone);
  const article = reader.parse();
  if (!article?.textContent) return null;
  return {
    title: article.title || document.title,
    content: article.textContent.slice(0, 5000), // Limit to 5000 chars for search
    url: window.location.href,
  };
}

// Send extracted content to background script
const extracted = extractContent();
if (extracted) {
  chrome.runtime.sendMessage({ type: "PAGE_CONTENT", ...extracted });
}
