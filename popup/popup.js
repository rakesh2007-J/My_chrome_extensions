const DEFAULT_SETTINGS = {
  enabled: true,
  sensitivity: "balanced",
  languageMode: "auto",
  liveTranslate: true,
  panelCollapsed: false,
  showToasts: true,
  highlightTicker: true,
  autoEnableCC: false
};

const els = {
  statusLine: document.getElementById("statusLine"),
  enabledToggle: document.getElementById("enabledToggle"),
  statCaught: document.getElementById("statCaught"),
  statHistory: document.getElementById("statHistory"),
  statSaved: document.getElementById("statSaved"),
  languageSelect: document.getElementById("languageSelect"),
  liveTranslateToggle: document.getElementById("liveTranslateToggle"),
  sensitivitySelect: document.getElementById("sensitivitySelect"),
  tickerToggle: document.getElementById("tickerToggle"),
  toastToggle: document.getElementById("toastToggle"),
  showPanelBtn: document.getElementById("showPanelBtn"),
  micBtn: document.getElementById("micBtn"),
  openHistoryBtn: document.getElementById("openHistoryBtn")
};

let currentSettings = { ...DEFAULT_SETTINGS };
let activeTab = null;

async function saveSettings(patch) {
  currentSettings = { ...currentSettings, ...patch };
  await chrome.storage.local.set({ settings: currentSettings });
  updateStatusLine();
}

function updateStatusLine(tabStatus = null) {
  if (!currentSettings.enabled) {
    els.statusLine.textContent = "Paused · Toggle on anytime";
    els.statusLine.classList.remove("is-live");
    return;
  }

  const langTag =
    tabStatus?.detectedLang === "hi"
      ? "हिन्दी"
      : currentSettings.languageMode === "hi"
        ? "हिन्दी"
        : "EN";

  if (tabStatus && tabStatus.micActive) {
    els.statusLine.textContent = `Listening live via Mic (${langTag})`;
    els.statusLine.classList.add("is-live");
    els.micBtn.classList.add("is-active");
    els.micBtn.textContent = "⏹ Stop Mic";
    return;
  }

  els.micBtn.classList.remove("is-active");
  els.micBtn.textContent = "🎙 Mic Listen";

  if (tabStatus && tabStatus.isVideoPage) {
    els.statusLine.textContent = tabStatus.captionsAvailable
      ? `Live (${langTag}) · Transcript synced`
      : `Active (${langTag}) · Use CC or Mic`;
    els.statusLine.classList.add("is-live");
    return;
  }

  if (activeTab && activeTab.url && activeTab.url.includes("youtube.com")) {
    els.statusLine.textContent = "Open any English or Hindi video";
    els.statusLine.classList.remove("is-live");
    return;
  }

  els.statusLine.textContent = "Ready · Auto EN / हिन्दी";
  els.statusLine.classList.remove("is-live");
}

async function init() {
  const stored = await chrome.storage.local.get([
    "settings",
    "savedTerms",
    "liveDictionary"
  ]);
  currentSettings = { ...DEFAULT_SETTINGS, ...(stored.settings || {}) };

  els.enabledToggle.checked = Boolean(currentSettings.enabled);
  els.languageSelect.value = currentSettings.languageMode || "auto";
  els.liveTranslateToggle.checked = Boolean(currentSettings.liveTranslate);
  els.sensitivitySelect.value = currentSettings.sensitivity || "balanced";
  els.tickerToggle.checked = Boolean(currentSettings.highlightTicker);
  els.toastToggle.checked = Boolean(currentSettings.showToasts);

  const historyCount =
    stored.liveDictionary && typeof stored.liveDictionary === "object"
      ? Object.values(stored.liveDictionary).filter((t) => t && t.meaning && !t.isLoanword).length
      : 0;
  const savedCount = Array.isArray(stored.savedTerms) ? stored.savedTerms.length : 0;

  els.statHistory.textContent = String(historyCount);
  els.statSaved.textContent = String(savedCount);

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tabs[0] || null;

  if (activeTab && activeTab.id && activeTab.url && activeTab.url.includes("youtube.com")) {
    try {
      const response = await chrome.tabs.sendMessage(activeTab.id, {
        type: "PODHELP_GET_STATUS"
      });
      if (response) {
        els.statCaught.textContent = String(response.detectedCount || 0);
        els.statHistory.textContent = String(response.historyCount || historyCount);
        els.statSaved.textContent = String(response.savedCount || savedCount);
        updateStatusLine(response);
        return;
      }
    } catch (_) {
      // Tab opened before extension install/reload
    }
  }

  updateStatusLine(null);
}

els.enabledToggle.addEventListener("change", () => {
  saveSettings({ enabled: els.enabledToggle.checked });
});

els.languageSelect.addEventListener("change", () => {
  saveSettings({ languageMode: els.languageSelect.value });
});

els.liveTranslateToggle.addEventListener("change", () => {
  saveSettings({ liveTranslate: els.liveTranslateToggle.checked });
});

els.sensitivitySelect.addEventListener("change", () => {
  saveSettings({ sensitivity: els.sensitivitySelect.value });
});

els.tickerToggle.addEventListener("change", () => {
  saveSettings({ highlightTicker: els.tickerToggle.checked });
});

els.toastToggle.addEventListener("change", () => {
  saveSettings({ showToasts: els.toastToggle.checked });
});

els.showPanelBtn.addEventListener("click", async () => {
  await saveSettings({ enabled: true, panelCollapsed: false });
  if (activeTab && activeTab.id && activeTab.url && activeTab.url.includes("youtube.com")) {
    try {
      await chrome.tabs.sendMessage(activeTab.id, { type: "PODHELP_SHOW_PANEL", tab: "live" });
      window.close();
      return;
    } catch (_) {
      chrome.tabs.reload(activeTab.id);
      window.close();
      return;
    }
  }
  chrome.tabs.create({ url: "https://www.youtube.com" });
});

els.micBtn.addEventListener("click", async () => {
  if (activeTab && activeTab.id && activeTab.url && activeTab.url.includes("youtube.com")) {
    try {
      await saveSettings({ enabled: true, panelCollapsed: false });
      await chrome.tabs.sendMessage(activeTab.id, { type: "PODHELP_TOGGLE_MIC" });
      window.close();
      return;
    } catch (_) {
      // Ignore
    }
  }
  els.statusLine.textContent = "Open a YouTube tab first to use Mic";
});

els.openHistoryBtn.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

init();
