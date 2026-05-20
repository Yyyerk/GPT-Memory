(function () {
  try {
    if (window.__gptmLoaded) return;
    window.__gptmLoaded = true;
  } catch (e) { return; }

  const KEY = 'gpt_memory';
  let convId = getConvId();
  let panelOpen = false;
  let curTab = 'conversation';

  let elFloat, elToggle, elPanel, elConvTab, elSharedTab, elBody, elDrop;
  let darkMode = false;

  /* ─── helpers ─── */
  function getConvId() {
    try {
      const m = location.pathname.match(/\/c\/([a-f0-9-]+)/i);
      return m ? m[1] : null;
    } catch (e) { return null; }
  }

  async function load() {
    try {
      const r = await chrome.storage.local.get(KEY);
      return r[KEY] || { conversations: {}, shared: [] };
    } catch (e) { return { conversations: {}, shared: [] }; }
  }

  async function save(data) {
    try { await chrome.storage.local.set({ [KEY]: data }); } catch (e) {}
  }

  async function getTheme() {
    try {
      var r = await chrome.storage.local.get('gptm_theme');
      return r.gptm_theme || false;
    } catch (e) { return false; }
  }

  async function setTheme(dark) {
    try { await chrome.storage.local.set({ gptm_theme: dark }); } catch (e) {}
  }

  function applyTheme(dark) {
    darkMode = dark;
    document.body.classList.toggle('gptm-dark', dark);
    var tb = document.querySelector('.gptm-theme');
    if (tb) tb.textContent = dark ? '☀️' : '🌙';
  }

  async function getConv() {
    if (!convId) return [];
    const d = await load();
    return d.conversations[convId] || [];
  }

  async function getShared() {
    const d = await load();
    return d.shared || [];
  }

  async function addMem(text, toShared) {
    const d = await load();
    const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: text.trim(), ts: Date.now() };
    if (toShared) {
      d.shared.push(e);
    } else if (convId) {
      if (!d.conversations[convId]) d.conversations[convId] = [];
      d.conversations[convId].push(e);
    } else {
      toast('Start a conversation first to save chat memories');
      return;
    }
    await save(d);
    updateBadge();
    if (panelOpen) render();
    toast(toShared ? 'Saved to shared memory' : 'Saved to this chat\'s memory');
  }

  async function delMem(id, fromShared) {
    const d = await load();
    if (fromShared) {
      d.shared = d.shared.filter(m => m.id !== id);
    } else if (convId && d.conversations[convId]) {
      d.conversations[convId] = d.conversations[convId].filter(m => m.id !== id);
    }
    await save(d);
    updateBadge();
    if (panelOpen) render();
    toast('Memory deleted');
  }

  async function shareMem(id) {
    const d = await load();
    if (!convId || !d.conversations[convId]) return;
    const entry = d.conversations[convId].find(function (m) { return m.id === id; });
    if (!entry) return;
    var dup = d.shared.some(function (m) { return m.text === entry.text; });
    if (dup) {
      toast('Already shared');
      return;
    }
    d.shared.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: entry.text, ts: Date.now() });
    await save(d);
    if (panelOpen) render();
    toast('Shared to memory bank');
  }

  function copyMem(text) {
    try {
      navigator.clipboard.writeText(text);
      toast('Copied');
    } catch (e) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast('Copied');
      } catch (ex) { toast('Copy failed'); }
    }
  }

  function toast(msg) {
    try {
      const t = document.createElement('div');
      t.className = 'gptm-toast';
      t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => { try { t.remove(); } catch (e) {} }, 2000);
    } catch (e) {}
  }

  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  /* ─── create floating save button ─── */
  function createFloat() {
    const el = document.createElement('div');
    el.id = 'gptm-float';
    el.innerHTML =
      '<span class="gptm-fi">📌</span>' +
      '<span class="gptm-ft">Save</span>' +
      '<span class="gptm-fb" data-t="conv">This Chat</span>' +
      '<span class="gptm-fb" data-t="shared">Shared</span>';
    el.addEventListener('click', async function (e) {
      const b = e.target.closest('.gptm-fb');
      if (!b) return;
      const sel = window.getSelection();
      const txt = sel ? sel.toString().trim() : '';
      if (!txt) return;
      await addMem(txt, b.dataset.t === 'shared');
      try { sel.removeAllRanges(); } catch (ex) {}
      el.classList.remove('gptm-show');
    });
    document.body.appendChild(el);
    return el;
  }

  /* ─── create toggle button ─── */
  function createToggle() {
    const el = document.createElement('div');
    el.id = 'gptm-toggle';
    el.title = 'Memory Bank';
    el.innerHTML = '<span class="gptm-ti">M</span><span class="gptm-badge gptm-hide">0</span>';
    el.addEventListener('click', function () {
      panelOpen = !panelOpen;
      elPanel.classList.toggle('gptm-open', panelOpen);
      if (panelOpen) render();
    });
    document.body.appendChild(el);
    return el;
  }

  /* ─── create panel ─── */
  function createPanel() {
    const el = document.createElement('div');
    el.id = 'gptm-panel';

    el.innerHTML =
      '<div class="gptm-ph">' +
        '<span class="gptm-pt"><span class="gptm-pt-icon">M</span>Memory Bank</span>' +
        '<div class="gptm-ph-actions">' +
        '<button class="gptm-theme" title="Toggle theme">🌙</button>' +
        '<button class="gptm-pc">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div class="gptm-tabs">' +
        '<button class="gptm-tab gptm-active" data-t="conversation">This Chat</button>' +
        '<button class="gptm-tab" data-t="shared">Shared</button>' +
      '</div>' +
      '<div class="gptm-body">' +
        '<div class="gptm-tc gptm-active" data-t="conversation"><div class="gptm-empty">No memories yet. Select text and save it!</div></div>' +
        '<div class="gptm-tc" data-t="shared"><div class="gptm-empty">No shared memories yet!</div></div>' +
      '</div>';

    el.querySelector('.gptm-pc').addEventListener('click', function () {
      panelOpen = false;
      el.classList.remove('gptm-open');
    });

    el.querySelector('.gptm-theme').addEventListener('click', async function () {
      applyTheme(!darkMode);
      await setTheme(darkMode);
    });

    el.querySelectorAll('.gptm-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        curTab = tab.dataset.t;
        el.querySelectorAll('.gptm-tab').forEach(function (t) { t.classList.toggle('gptm-active', t.dataset.t === curTab); });
        el.querySelectorAll('.gptm-tc').forEach(function (t) { t.classList.toggle('gptm-active', t.dataset.t === curTab); });
        render();
      });
    });

    document.body.appendChild(el);

    elConvTab = el.querySelector('.gptm-tc[data-t="conversation"]');
    elSharedTab = el.querySelector('.gptm-tc[data-t="shared"]');
    elBody = el.querySelector('.gptm-body');

    return el;
  }

  /* ─── render panel content ─── */
  async function render() {
    try {
      if (curTab === 'conversation') {
        if (convId) {
          var items = await getConv();
          var shared = await getShared();
          var sharedTexts = shared.map(function (m) { return m.text; });
          renderTab(elConvTab, items, false, sharedTexts);
        } else {
          elConvTab.innerHTML = '<div class="gptm-empty">Start a conversation first</div>';
        }
      }
      if (curTab === 'shared') {
        var items = await getShared();
        renderTab(elSharedTab, items, true);
      }
    } catch (e) {}
  }

  function renderTab(container, items, isShared, sharedTexts) {
    if (!items.length) {
      container.innerHTML = '<div class="gptm-empty">No ' + (isShared ? 'shared ' : '') + 'memories yet. Select text and save it!</div>';
      return;
    }
    container.innerHTML = items.map(function (m) {
      return '<div class="gptm-mi" data-id="' + m.id + '">' +
        '<div class="gptm-txt">' + esc(m.text) + '</div>' +
        '<div class="gptm-actions">' +
        '<button class="gptm-ib" title="Insert memory">↑</button>' +
        '<button class="gptm-more" title="More options">⋮</button>' +
        '<button class="gptm-del" title="Delete">×</button>' +
        '</div>' +
        '</div>';
    }).join('');

    container.querySelectorAll('.gptm-del').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const id = btn.closest('.gptm-mi').dataset.id;
        await delMem(id, isShared);
      });
    });
    container.querySelectorAll('.gptm-ib').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const txt = btn.closest('.gptm-mi').querySelector('.gptm-txt').textContent;
        insertText(txt);
      });
    });
    container.querySelectorAll('.gptm-more').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        e.preventDefault();
        showDropdown(btn, isShared, sharedTexts);
      });
    });
  }

  function makeDropdown() {
    var d = document.createElement('div');
    d.id = 'gptm-drop';
    d.className = 'gptm-drop-global';
    d.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(d);
    return d;
  }

  function showDropdown(moreBtn, isShared, sharedTexts) {
    closeDropdown();
    var mi = moreBtn.closest('.gptm-mi');
    var id = mi.dataset.id;
    var txt = mi.querySelector('.gptm-txt').textContent;
    var shared = !isShared && sharedTexts && sharedTexts.indexOf(txt) !== -1;

    var html = '';
    if (!isShared) {
      html += '<button class="gptm-dd-item gptm-share' + (shared ? ' gptm-shared' : '') + '" data-id="' + id + '">' + (shared ? 'Shared' : 'Share') + '</button>';
    }
    html += '<button class="gptm-dd-item gptm-copy" data-txt="' + esc(txt) + '">Copy</button>';
    elDrop.innerHTML = html;

    elDrop.querySelectorAll('.gptm-share').forEach(function (b) {
      b.addEventListener('click', async function () {
        await shareMem(b.dataset.id);
        closeDropdown();
      });
    });
    elDrop.querySelectorAll('.gptm-copy').forEach(function (b) {
      b.addEventListener('click', function () {
        copyMem(b.dataset.txt);
        closeDropdown();
      });
    });

    var r = moreBtn.getBoundingClientRect();
    elDrop.style.left = Math.max(4, r.right - 110) + 'px';
    elDrop.style.top = (r.top - 4) + 'px';
    elDrop.classList.add('gptm-drop-open');
  }

  function closeDropdown() {
    if (elDrop) elDrop.classList.remove('gptm-drop-open');
  }

  /* ─── insert text ─── */
  function intoTextarea(ta, text) {
    try {
      ta.focus();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const prefix = ta.value.substring(0, start);
      const suffix = ta.value.substring(end);
      const sep = (start > 0 && prefix.slice(-1) !== '\n') ? '\n\n' : (prefix ? '\n' : '');
      const newVal = prefix + sep + text + suffix;
      const desc = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
      if (desc && desc.set) { desc.set.call(ta, newVal); } else { ta.value = newVal; }
      ta.setSelectionRange(start + sep.length + text.length, start + sep.length + text.length);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    } catch (e) { return false; }
  }

  function intoEditable(el, text) {
    try {
      el.focus();
      const sel = window.getSelection();
      let range;
      if (sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        range = sel.getRangeAt(0);
      } else {
        range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      range.deleteContents();
      range.insertNode(document.createTextNode(text));
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    } catch (e) { return false; }
  }

  function insertText(text) {
    try {
      if (!text) return;
      let done = false;

      // 1) #prompt-textarea
      const ta = document.querySelector('#prompt-textarea');
      if (ta && ta.nodeName === 'TEXTAREA') done = intoTextarea(ta, text);

      // 2) any visible textarea
      if (!done) {
        const all = document.querySelectorAll('textarea');
        for (const t of all) {
          if (t.offsetParent !== null && t.offsetHeight > 30) {
            done = intoTextarea(t, text);
            if (done) break;
          }
        }
      }

      // 3) contenteditable (broader selector)
      if (!done) {
        const eds = document.querySelectorAll('div[contenteditable="true"], [role="textbox"][contenteditable]');
        for (const ed of eds) {
          if (ed.offsetParent !== null) {
            done = intoEditable(ed, text);
            if (done) break;
          }
        }
      }

      // 4) ProseMirror
      if (!done) {
        const pm = document.querySelector('.ProseMirror');
        if (pm) done = intoEditable(pm, text);
      }

      if (!done) {
        toast('Could not find input. Click in the chat input first.');
      }
    } catch (e) { console.error('[GPTM] insert:', e); }
  }

  /* ─── badge update ─── */
  async function updateBadge() {
    try {
      if (!elToggle) return;
      const badge = elToggle.querySelector('.gptm-badge');
      if (!convId) { badge.classList.add('gptm-hide'); return; }
      const items = await getConv();
      if (items.length > 0) {
        badge.textContent = items.length > 99 ? '99+' : items.length;
        badge.classList.remove('gptm-hide');
      } else {
        badge.classList.add('gptm-hide');
      }
    } catch (e) {}
  }

  /* ─── selection handler ─── */
  function onSelection() {
    try {
      const sel = window.getSelection();
      const txt = sel ? sel.toString().trim() : '';
      if (!txt || txt.length < 2) {
        elFloat.classList.remove('gptm-show');
        return;
      }
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      elFloat.style.top = (rect.bottom + 8) + 'px';
      elFloat.style.left = Math.min(rect.left, window.innerWidth - 280) + 'px';
      elFloat.classList.add('gptm-show');
    } catch (e) {
      try { elFloat.classList.remove('gptm-show'); } catch (ex) {}
    }
  }

  /* ─── URL change ─── */
  let lastId = convId;
  function checkUrl() {
    try {
      const id = getConvId();
      if (id !== lastId) {
        lastId = id;
        convId = id;
        updateBadge();
        if (panelOpen) render();
      }
    } catch (e) {}
  }

  /* ─── message listener ─── */
  try {
    chrome.runtime.onMessage.addListener(function (msg) {
      if (msg.action === 'saveSelection' && msg.text) addMem(msg.text, false);
      else if (msg.action === 'saveSelectionShared' && msg.text) addMem(msg.text, true);
    });
  } catch (e) {}

  /* ─── init ─── */
  function init() {
    try {
      elFloat = createFloat();
      elToggle = createToggle();
      elPanel = createPanel();
      elDrop = makeDropdown();

      document.addEventListener('mouseup', onSelection);
      document.addEventListener('keyup', function (e) {
        if (e.key === 'Shift') onSelection();
      });

      document.addEventListener('mousedown', function (e) {
        if (!panelOpen) return;
        if (!elPanel.contains(e.target) && e.target !== elToggle && !elToggle.contains(e.target) && !e.target.closest('.gptm-drop-global')) {
          panelOpen = false;
          elPanel.classList.remove('gptm-open');
        }
        if (!e.target.closest('.gptm-drop-global') && !e.target.closest('.gptm-more')) {
          closeDropdown();
        }
      });

      getTheme().then(function (dark) { applyTheme(dark); });

      window.addEventListener('popstate', checkUrl);
      setInterval(checkUrl, 2000);

      setTimeout(updateBadge, 500);
      setTimeout(updateBadge, 2000);
    } catch (e) {
      console.error('[GPT Memory] init error:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
