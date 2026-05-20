const STORAGE_KEY = 'gpt_memory';

document.addEventListener('DOMContentLoaded', async () => {
  const r = await chrome.storage.local.get(STORAGE_KEY);
  const data = r[STORAGE_KEY] || { conversations: {}, shared: [] };

  const convCount = Object.values(data.conversations).reduce((sum, arr) => sum + arr.length, 0);
  const sharedCount = data.shared.length;
  const totalCount = convCount + sharedCount;

  document.getElementById('convCount').textContent = convCount;
  document.getElementById('sharedCount').textContent = sharedCount;
  document.getElementById('totalCount').textContent = totalCount;

  document.getElementById('clearAll').addEventListener('click', async () => {
    if (confirm('Delete all saved memories? This cannot be undone.')) {
      await chrome.storage.local.remove(STORAGE_KEY);
      document.getElementById('convCount').textContent = '0';
      document.getElementById('sharedCount').textContent = '0';
      document.getElementById('totalCount').textContent = '0';
    }
  });
});
