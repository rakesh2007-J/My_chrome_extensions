const els = {
  lookupForm: document.getElementById("lookupForm"),
  lookupInput: document.getElementById("lookupInput"),
  statTotal: document.getElementById("statTotal"),
  statHindi: document.getElementById("statHindi"),
  statSaved: document.getElementById("statSaved"),
  exportBtn: document.getElementById("exportBtn"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  searchInput: document.getElementById("searchInput"),
  langFilter: document.getElementById("langFilter"),
  scopeFilter: document.getElementById("scopeFilter"),
  resultMeta: document.getElementById("resultMeta"),
  termsGrid: document.getElementById("termsGrid"),
  toast: document.getElementById("toast")
};

let liveDictionary = {};
let savedKeys = new Set();
let toastTimer = null;

function norm(s) {
  return String(s || "").toLowerCase().trim().replace(/\s+/g, " ");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isHindiEntry(term) {
  return term.lang === "hi" || /[\u0900-\u097F]/.test(term.term || "");
}

function notify(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2800);
}

function getRealItems() {
  return Object.values(liveDictionary).filter((t) => t && t.meaning && !t.isLoanword);
}

function renderStats() {
  const items = getRealItems();
  els.statTotal.textContent = String(items.length);
  els.statHindi.textContent = String(items.filter(isHindiEntry).length);
  els.statSaved.textContent = String(savedKeys.size);
}

function renderGrid() {
  const q = norm(els.searchInput.value);
  const lang = els.langFilter.value || "All";
  const scope = els.scopeFilter.value || "All";

  const allItems = getRealItems().sort(
    (a, b) => (b.lookedUpAt || 0) - (a.lookedUpAt || 0)
  );

  const filtered = allItems.filter((t) => {
    const key = t.key || norm(t.term);
    const hi = isHindiEntry(t);
    if (lang === "hi" && !hi) return false;
    if (lang === "en" && hi) return false;
    if (scope === "Saved" && !savedKeys.has(key)) return false;
    if (!q) return true;
    return `${t.term} ${t.translation || ""} ${t.meaning} ${t.partOfSpeech}`
      .toLowerCase()
      .includes(q);
  });

  els.resultMeta.textContent = `Showing ${filtered.length} of ${allItems.length} live-fetched words`;
  els.termsGrid.innerHTML = "";

  if (filtered.length === 0) {
    els.termsGrid.innerHTML =
      '<div style="color:#94a3b8;font-size:13px;padding:24px 0;">No live-fetched words match yet. Play an English or Hindi podcast on YouTube or type a word above!</div>';
    return;
  }

  for (const term of filtered) {
    const key = term.key || norm(term.term);
    const hi = isHindiEntry(term);
    const isSaved = savedKeys.has(key);

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-head">
        <div>
          <div class="term">${escapeHtml(term.term)}</div>
          ${term.phonetic ? `<div class="pron">${escapeHtml(term.phonetic)}</div>` : ""}
        </div>
        <div class="card-btns">
          <button class="mini-icon-btn ${isSaved ? "is-saved" : ""}" data-act="save" title="Bookmark">
            ${isSaved ? "★" : "☆"}
          </button>
          <button class="mini-icon-btn danger" data-act="delete" title="Remove">🗑</button>
        </div>
      </div>
      ${
        term.translation
          ? `<div style="display:inline-flex;align-self:flex-start;background:rgba(45,212,191,0.16);border:1px solid rgba(45,212,191,0.35);color:#99f6e4;padding:2px 8px;border-radius:7px;font-size:12px;font-weight:700;">${
              hi ? "EN" : "HI"
            } → ${escapeHtml(term.translation)}</div>`
          : ""
      }
      <div class="meaning">${escapeHtml(term.meaning)}</div>
      ${term.example ? `<div class="example">“${escapeHtml(term.example)}”</div>` : ""}
      <div class="meta">
        <span class="chip" style="background:rgba(244,114,182,0.16);color:#f9a8d4;">${
          hi ? "हिन्दी → EN" : "English"
        }</span>
        ${term.partOfSpeech ? `<span class="chip chip-advanced">${escapeHtml(term.partOfSpeech)}</span>` : ""}
        <span class="chip chip-custom">${escapeHtml(term.source || "Live")}</span>
      </div>
    `;

    card.querySelector('[data-act="save"]').addEventListener("click", async () => {
      if (savedKeys.has(key)) savedKeys.delete(key);
      else savedKeys.add(key);
      await chrome.storage.local.set({ savedTerms: Array.from(savedKeys) });
      renderStats();
      renderGrid();
    });

    card.querySelector('[data-act="delete"]').addEventListener("click", async () => {
      delete liveDictionary[key];
      savedKeys.delete(key);
      await chrome.storage.local.set({
        liveDictionary,
        savedTerms: Array.from(savedKeys)
      });
      renderStats();
      renderGrid();
      notify(`Removed “${term.term}”`);
    });

    els.termsGrid.appendChild(card);
  }
}

els.lookupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const word = els.lookupInput.value.trim();
  if (!word) return;
  notify(`Looking up “${word}” live…`);
  try {
    const lang = /[\u0900-\u097F]/.test(word) ? "hi" : "en";
    const res = await chrome.runtime.sendMessage({
      type: "PODHELP_LOOKUP_WORD",
      word,
      lang,
      manual: true,
      wantHindiGloss: true
    });
    if (res && res.found && res.entry) {
      liveDictionary[res.entry.key] = res.entry;
      renderStats();
      renderGrid();
      els.lookupInput.value = "";
      notify(`Found “${res.entry.term}” (${res.entry.source})`);
    } else {
      notify(`Couldn't find a live meaning for “${word}”`);
    }
  } catch (_) {
    notify("Lookup failed — check internet connection");
  }
});

els.exportBtn.addEventListener("click", () => {
  const items = getRealItems().sort((a, b) => a.term.localeCompare(b.term));
  const blob = new Blob(
    [JSON.stringify({ exportedAt: new Date().toISOString(), terms: items }, null, 2)],
    { type: "application/json" }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pod-help-live-history.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify(`Exported ${items.length} words`);
});

els.clearAllBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "PODHELP_CLEAR_CACHE" });
  liveDictionary = {};
  savedKeys = new Set();
  renderStats();
  renderGrid();
  notify("Cleared live history");
});

els.searchInput.addEventListener("input", renderGrid);
els.langFilter.addEventListener("change", renderGrid);
els.scopeFilter.addEventListener("change", renderGrid);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.liveDictionary?.newValue) {
    liveDictionary = changes.liveDictionary.newValue;
    renderStats();
    renderGrid();
  }
  if (changes.savedTerms?.newValue) {
    savedKeys = new Set(changes.savedTerms.newValue.map(norm));
    renderStats();
    renderGrid();
  }
});

async function init() {
  const stored = await chrome.storage.local.get(["liveDictionary", "savedTerms"]);
  liveDictionary =
    stored.liveDictionary && typeof stored.liveDictionary === "object"
      ? stored.liveDictionary
      : {};
  savedKeys = new Set(Array.isArray(stored.savedTerms) ? stored.savedTerms.map(norm) : []);
  renderStats();
  renderGrid();
}

init();
