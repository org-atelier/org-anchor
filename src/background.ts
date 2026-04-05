// Open side panel on extension icon click
chrome.action.onClicked.addListener((tab) => {
  if (tab.id) chrome.sidePanel.open({ tabId: tab.id });
});

// Relay page content from content script to side panel
chrome.runtime.onMessage.addListener((message, sender, _sendResponse) => {
  if (message.type === "PAGE_CONTENT") {
    // Store the latest page content for the side panel to query
    chrome.storage.session.set({
      pageContent: {
        title: message.title,
        content: message.content,
        url: message.url,
        tabId: sender.tab?.id,
      },
    });
  }
  return false;
});
