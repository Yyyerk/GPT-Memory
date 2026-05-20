chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'gpt-memory-save',
    title: 'Save to GPT Memory',
    contexts: ['selection']
  });
  chrome.contextMenus.create({
    id: 'gpt-memory-save-shared',
    title: 'Save to Shared Memory',
    contexts: ['selection']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!info.selectionText) return;

  const action = info.menuItemId === 'gpt-memory-save-shared'
    ? 'saveSelectionShared'
    : 'saveSelection';

  chrome.tabs.sendMessage(tab.id, {
    action: action,
    text: info.selectionText
  }).catch(() => {
    // content script might not be loaded yet
  });
});
