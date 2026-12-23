# My_chrome_extensions
i create my own chrome extensions. Based on my needs. Here is a video clip shows the futures.

TO SEE ALL THE FILES GO TO MASTER BRANCH.

https://github.com/user-attachments/assets/df34c48d-1726-4d9f-ad93-253652ad7ca9

# 🎧 Pod Help — Live English & Hindi Podcast Assistant for YouTube

**Pod Help** is a Chrome Extension (Manifest V3) that listens to **English and Hindi YouTube podcasts** in real time, highlights tough vocabulary as it's spoken, translates sentences live, and displays instant meanings in a sleek floating panel right beside the video.

> 💡 **Zero hardcoded dictionary:** Every word is detected dynamically and fetched live from multiple dictionary, translation, and encyclopedia APIs.

![Pod Help Demo](demo.gif)
<!-- Replace demo.gif with a 15-20 sec screen recording or screenshot of the floating panel on YouTube -->

## ✨ Key Features

- **Auto EN / हिन्दी Detection:** Automatically detects whether a YouTube video is in English or Hindi (or lets you lock a preferred language mode).
- **Live Sentence Translation:** Displays a real-time transcript ticker with inline highlighted vocabulary and live `EN ⇄ HI` sentence translation underneath.
- **Smart Loanword Filter (Hindi):** Uses an algorithmic Devanagari-to-Latin phonetic transliterator and Levenshtein similarity scoring to filter out English words spelled in Hindi script (like *टेक्नोलॉजी* or *मार्केटिंग*), focusing strictly on meaningful actual Hindi words.
- **3-Layer Listening Engine:**
  1. **Synced YouTube Transcript** via a `MAIN`-world page bridge (`json3`/XML caption tracks).
  2. **DOM Caption Observer** fallback when YouTube CC is active.
  3. **Live Microphone Mode** using the Web Speech API (`en-US` / `hi-IN`).
- **Multi-Source Live Definitions:** Pulls meanings, phonetics, parts of speech, and examples from Free Dictionary API, Datamuse/WordNet (with frequency-based rarity filtering), Wikipedia (EN & HI), Google Translate, and MyMemory.
- **Draggable Shadow DOM UI:** Non-intrusive, glassmorphic floating panel that can be dragged anywhere, minimized to a pill with toast notifications, and clicked to seek directly back to the exact timestamp a word was spoken.
- **Bookmarks & Live History:** Save vocabulary, search past lookups in a dedicated Options dashboard, and export your word list as JSON.

## 🛠️ Tech Stack

- **Chrome Extensions Manifest V3** (Service Worker, Content Scripts, Shadow DOM, `MAIN` world bridge)
- **Vanilla JavaScript, HTML5, CSS3** (zero external build step or heavy frameworks)
- **APIs:** Free Dictionary API, Datamuse/WordNet, Wikipedia REST API, Google Translate, MyMemory, Web Speech API
- Built with the help of **Antigravity**

## 🚀 How to Install Locally

1. **Clone or download** this repository:
   ```bash
   git clone https://github.com/rakesh2007-J/My_chrome_extensions.git
