const SITE = /^https:\/\/(www|music)\.youtube\.com\//;

chrome.action.onClicked.addListener(async tab => {
  if (!SITE.test(tab.url || '')) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: 'YT?' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Open a YouTube or YouTube Music tab first' });
    return;
  }
  // A tab can only be captured once, so close the previous window first.
  const { windowId } = await chrome.storage.session.get('windowId');
  if (windowId) {
    await chrome.windows.remove(windowId).catch(() => {});
    await new Promise(r => setTimeout(r, 300));
  }
  // Inject on demand so tabs opened before installing also work.
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['page.js'], world: 'MAIN' });
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  const win = await chrome.windows.create({ url: `player.html?tab=${tab.id}`, type: 'popup', width: 1000, height: 600 });
  await chrome.storage.session.set({ windowId: win.id });
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'streamId' || !sender.tab) return;
  chrome.tabCapture.getMediaStreamId({ targetTabId: msg.tabId, consumerTabId: sender.tab.id }, id =>
    reply({ id, error: chrome.runtime.lastError?.message }));
  return true;
});
