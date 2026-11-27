const SITE = /^https:\/\/(www|music)\.youtube\.com\//;

chrome.action.onClicked.addListener(async tab => {
  if (!SITE.test(tab.url || '')) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: 'YT?' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Open a YouTube or YouTube Music tab first' });
    return;
  }
  // Keep a single lyrics window.
  const { windowId } = await chrome.storage.session.get('windowId');
  if (windowId) {
    await chrome.windows.remove(windowId).catch(() => {});
  }
  // Inject on demand so tabs opened before installing also work.
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['page.js'], world: 'MAIN' });
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['ears.js', 'controls.js', 'content.js'] });
  const win = await chrome.windows.create({ url: `player.html?tab=${tab.id}`, type: 'popup', width: 1000, height: 600 });
  await chrome.storage.session.set({ windowId: win.id });
});
