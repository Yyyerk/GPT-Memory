<div align="center">
  <div style="width:64px;height:64px;background:linear-gradient(135deg,#10a37f,#0d8f6d);border-radius:16px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
    <span style="color:#fff;font-size:28px;font-weight:700;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">M</span>
  </div>
  <h1 align="center" style="margin:0;font-size:28px;font-weight:700;">GPT Memory</h1>
  <p align="center">Save, manage, and reuse text snippets from your ChatGPT conversations — per-chat and across all chats.</p>
</div>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License">
  <img src="https://img.shields.io/badge/chrome-%3E%3D%2096-brightgreen" alt="Chrome 96+">
  <img src="https://img.shields.io/badge/manifest-v3-ff69b4" alt="Manifest V3">
</p>

---

## 🌟 Features

| Feature | Description |
|---|---|
| **📌 Save Selections** | Select any text in ChatGPT's response — a floating save button appears to store it |
| **📂 Per-Chat Memory** | Each conversation gets its own isolated memory bank |
| **🌐 Shared Memory** | A global pool that's accessible from every conversation |
| **📥 Insert Memories** | Open the memory panel and insert memories directly into ChatGPT's input box |
| **📋 Copy & Share** | Copy any memory to clipboard, or push it from chat-specific to shared storage |
| **🔀 Deduplication** | Shared memory automatically checks for duplicates |
| **🌙 Dark / Light Theme** | Toggle themes with smooth CSS transitions |
| **🔍 Context Menu** | Right-click selected text → *Save to GPT Memory* |

## 📸 Screenshots

| Memory Panel | Selection Save | More Menu |
|---|---|---|
| Open the 🧠 / **M** button to browse, insert, copy, share, or delete memories | Select text → floating pill with "This Chat" / "Shared" options | ⋮ → Share (dedup-aware) + Copy |

## 🚀 Installation

### From Source (Developer Mode)

1. **Clone or download** this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (toggle in top-right)
4. Click **Load unpacked** and select the `GPTMemory/` folder
5. Open `https://chatgpt.com` — you'll see the **M** floating button on the bottom-right

### Packaged (.zip)

Download `GPTMemory.zip` from the [Releases](../../releases) page and drag it onto `chrome://extensions`.

## 🧠 Usage Guide

### Saving a memory

1. In any ChatGPT conversation, **select text** from a response
2. A floating **Save** pill appears near the selection
3. Click **This Chat** to save to the current conversation, or **Shared** for all chats
4. Alternatively, right-click → *Save to GPT Memory* / *Save to Shared Memory*

### Viewing & using memories

1. Click the **M** floating button (bottom-right of the page) to open the **Memory Bank**
2. Switch between **This Chat** and **Shared** tabs
3. Each memory entry shows:
   - **↑** — Insert the memory into the current input field (at cursor position)
   - **⋮** → **Share** (chat-only → shared, with dedup) / **Copy**
   - **×** — Delete the memory

### Theme

Click the **🌙/☀️** toggle in the panel header to switch between dark and light mode. The preference is persisted across sessions.

## 🏗️ Project Structure

```
GPTMemory/
├── manifest.json          # Chrome Extension Manifest V3
├── background.js          # Context menu handlers (service worker)
├── content.js             # Core logic: UI injection, storage, insertion
├── content.css            # All styles, variables, dark/light theme
├── popup/
│   ├── popup.html         # Extension popup (stats & clear)
│   ├── popup.js
│   └── popup.css
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── GPTMemory.zip          # Pre-built packaged extension
```

## 🧩 Technical Details

- **Storage:** `chrome.storage.local` — all data stays on your machine, no network requests
- **Scope isolation:** Each conversation is keyed by the chat UUID extracted from the URL path (`/c/{uuid}`)
- **DOM injection:** All extension UI elements are appended to `document.body` as `position: fixed` elements — immune to React re-renders
- **React compatibility:** Text insertion uses the native `HTMLTextAreaElement.prototype.value` setter + synthetic `input` event for React-controlled textareas, with a `contenteditable` / ProseMirror fallback
- **No external dependencies:** Zero runtime libraries — vanilla JavaScript only

## 🛠️ Development

This project has **no build toolchain** — the source code is directly loadable as an unpacked extension. Edit any file and reload.

### Quick Start (from source)

```bash
# 1. Clone the repo
git clone https://github.com/Yerk/gpt-memory.git
cd gpt-memory

# 2. No install/build needed — load directly into Chrome:
#    chrome://extensions → Developer mode → Load unpacked → select this folder
```

### Making changes

1. Edit `content.js`, `content.css`, or `background.js`
2. Go to `chrome://extensions` → click the **↻** (reload) icon on the GPT Memory card
3. Refresh `https://chatgpt.com` tabs to see changes

### Package for distribution

To regenerate the `.zip` bundle from source:

**Windows (PowerShell):**
```powershell
Compress-Archive -Path manifest.json, background.js, content.js, content.css, icons/*, popup/*, README.md, LICENSE -DestinationPath GPTMemory.zip -Force
```

**Linux / macOS:**
```bash
zip -r GPTMemory.zip manifest.json background.js content.js content.css icons/ popup/ README.md LICENSE
```

## 📝 License

MIT © 2026

---

<div align="center">
  <sub>Built for the ChatGPT community. Not affiliated with OpenAI.</sub>
</div>
