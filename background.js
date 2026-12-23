const DEFAULT_SETTINGS = {
  enabled: true,
  sensitivity: "balanced", // "strict" | "balanced" | "broad"
  languageMode: "auto",    // "auto" | "en" | "hi"
  liveTranslate: true,     // Translate live Hindi sentences -> English (and optionally EN -> HI)
  panelCollapsed: false,
  showToasts: true,
  highlightTicker: true,
  autoEnableCC: false
};

const FREQUENCY_LIMIT = {
  strict: 12,
  balanced: 38,
  broad: 250
};

const MAX_CACHE_SIZE = 1500;
const FETCH_TIMEOUT_MS = 5500;
const DEVANAGARI_RE = /[\u0900-\u097F]/;

const inFlight = new Map();
const sentenceCache = new Map();
let memoryCache = null;

function isDevanagari(str) {
  return DEVANAGARI_RE.test(String(str || ""));
}

function normWord(raw) {
  return String(raw || "")
    .trim()
    .replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "")
    .replace(/\s+/g, " ");
}

function cacheKey(raw, lang = "") {
  const clean = normWord(raw).toLowerCase();
  return lang ? `${lang}:${clean}` : clean;
}

async function ensureDefaults() {
  const data = await chrome.storage.local.get([
    "settings",
    "savedTerms",
    "liveDictionary"
  ]);
  const updates = {};

  if (!data.settings) {
    updates.settings = DEFAULT_SETTINGS;
  } else {
    updates.settings = { ...DEFAULT_SETTINGS, ...data.settings };
  }
  if (!Array.isArray(data.savedTerms)) updates.savedTerms = [];
  if (!data.liveDictionary || typeof data.liveDictionary !== "object") {
    updates.liveDictionary = {};
  }

  if (Object.keys(updates).length > 0) {
    await chrome.storage.local.set(updates);
  }
  memoryCache = updates.liveDictionary || data.liveDictionary || {};
}

async function getCache() {
  if (memoryCache !== null) return memoryCache;
  const data = await chrome.storage.local.get("liveDictionary");
  memoryCache =
    data.liveDictionary && typeof data.liveDictionary === "object"
      ? data.liveDictionary
      : {};
  return memoryCache;
}

async function saveToCache(key, entry) {
  const cache = await getCache();
  cache[key] = entry;

  const keys = Object.keys(cache);
  if (keys.length > MAX_CACHE_SIZE) {
    keys.sort((a, b) => (cache[a].lookedUpAt || 0) - (cache[b].lookedUpAt || 0));
    const removeCount = keys.length - MAX_CACHE_SIZE;
    for (let i = 0; i < removeCount; i += 1) {
      delete cache[keys[i]];
    }
  }

  await chrome.storage.local.set({ liveDictionary: cache });
}

async function updateBadgeForEnabled(enabled) {
  try {
    await chrome.action.setBadgeText({ text: enabled ? "LIVE" : "" });
    await chrome.action.setBadgeBackgroundColor({ color: "#7C5CFF" });
    if (chrome.action.setBadgeTextColor) {
      await chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
    }
  } catch (_) {
    // Ignore badge restrictions
  }
}

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function expandPos(code) {
  const map = {
    n: "noun",
    v: "verb",
    adj: "adjective",
    adv: "adverb",
    u: "term"
  };
  return map[code] || code || "";
}

function firstTwoSentences(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const sentences = clean.match(/[^.!?।]+[.!?।]+(?:\s|$)/g);
  if (!sentences) return clean.length > 230 ? clean.slice(0, 227) + "…" : clean;
  const joined = sentences.slice(0, 2).join("").trim();
  return joined.length > 250 ? joined.slice(0, 247) + "…" : joined;
}

/* --------- Pure Algorithmic Devanagari -> Latin Transliterator --------- */
// Converts any Hindi script characters to rough Latin phonetics (no word list!)
// so we can reliably detect English words written in Hindi spelling (loanwords).
const DEV_CONS = {
  "क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"ng",
  "च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"ny",
  "ट":"t","ठ":"th","ड":"d","ढ":"dh","ण":"n",
  "त":"t","थ":"th","द":"d","ध":"dh","न":"n",
  "प":"p","फ":"f","ब":"b","भ":"bh","म":"m",
  "य":"y","र":"r","ल":"l","ळ":"l","व":"v",
  "श":"sh","ष":"sh","स":"s","ह":"h",
  "क़":"k","ख़":"kh","ग़":"g","ज़":"z","ड़":"r","ढ़":"rh","फ़":"f","य़":"y"
};

const DEV_VOWELS = {
  "अ":"a","आ":"a","इ":"i","ई":"i","उ":"u","ऊ":"u","ऋ":"ri",
  "ए":"e","ऐ":"e","ओ":"o","औ":"o","ऑ":"o","ऍ":"a"
};

const DEV_MATRAS = {
  "ा":"a","ि":"i","ी":"i","ु":"u","ू":"u","ृ":"ri",
  "े":"e","ै":"e","ो":"o","ौ":"o","ॉ":"o","ॅ":"a"
};

function devanagariToLatin(word) {
  const chars = Array.from(String(word || "").normalize("NFC"));
  let out = "";
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const next = chars[i + 1] || "";

    // Handle nukta combinations (e.g. क + ़)
    const combo = next === "\u093C" ? ch + next : ch;
    if (next === "\u093C") i += 1;

    if (DEV_CONS[combo]) {
      out += DEV_CONS[combo];
      const after = chars[i + 1] || "";
      if (after === "\u094D") {
        // Halant suppresses inherent vowel
        i += 1;
      } else if (DEV_MATRAS[after]) {
        out += DEV_MATRAS[after];
        i += 1;
      } else if (i < chars.length - 1) {
        out += "a";
      }
      continue;
    }

    if (DEV_VOWELS[combo]) {
      out += DEV_VOWELS[combo];
      continue;
    }

    if (combo === "\u0902" || combo === "\u0901") {
      out += "n";
      continue;
    }
    if (combo === "\u0903") {
      out += "h";
      continue;
    }
  }
  return out;
}

function phoneticSkeleton(latin) {
  let s = String(latin || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");

  if (!s) return "";

  // Common silent prefixes & English/Hindi sound equivalents
  s = s
    .replace(/^ps/, "s")
    .replace(/^kn/, "n")
    .replace(/^gn/, "n")
    .replace(/^wr/, "r")
    .replace(/^pt/, "t")
    .replace(/ph/g, "f")
    .replace(/gh/g, "g")
    .replace(/kh/g, "k")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/bh/g, "b")
    .replace(/chh/g, "c")
    .replace(/ch/g, "c")
    .replace(/sh/g, "s")
    .replace(/zh/g, "z")
    .replace(/tion/g, "sn")
    .replace(/sion/g, "sn")
    .replace(/cial/g, "sl")
    .replace(/tial/g, "sl")
    .replace(/c([eiy])/g, "s$1")
    .replace(/g([eiy])/g, "j$1")
    .replace(/dg/g, "j")
    .replace(/ck/g, "k")
    .replace(/qu/g, "kv")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/y/g, "i")
    .replace(/c/g, "k");

  // Drop internal vowels/h so "kampyutar" & "computer" or "teknoloji" & "technology" align!
  s = s.replace(/[aeiouh]/g, "");
  // Collapse doubled consonants ("tt" -> "t", "ll" -> "l")
  s = s.replace(/(.)\1+/g, "$1");
  return s;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function stringSimilarity(a, b) {
  if (!a || !b) return 0;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 0;
  return 1 - levenshtein(a, b) / maxLen;
}

function isEnglishLoanwordInHindi(hindiWord, englishTranslation, googleTranslit = "") {
  if (!hindiWord || !englishTranslation) return false;

  // English loanword vowel signs (ॉ, ॅ, ऑ, ऍ) are virtually exclusive to English spellings in Devanagari
  if (/[\u090D\u0911\u0945\u0949]/.test(hindiWord)) return true;

  const engClean = String(englishTranslation)
    .toLowerCase()
    .replace(/[^a-z\s-]/g, "")
    .trim();
  if (!engClean) return false;

  // Compare against first 1-2 English words (handles "algorithm" or "artificial intelligence")
  const engCompact = engClean.replace(/[\s-]+/g, "");
  if (engCompact.length < 3) return false;

  const translitCandidates = [
    devanagariToLatin(hindiWord),
    String(googleTranslit || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z]/g, "")
  ].filter(Boolean);

  const engSkel = phoneticSkeleton(engCompact);

  for (const rawTrans of translitCandidates) {
    // Use slightly stricter threshold for very short words so real Hindi words are never dropped
    const rawThreshold = engCompact.length <= 4 ? 0.74 : 0.65;
    const skelThreshold = engSkel.length <= 3 ? 0.76 : 0.66;

    const rawSim = stringSimilarity(rawTrans, engCompact);
    if (rawSim >= rawThreshold) return true;

    const transSkel = phoneticSkeleton(rawTrans);
    if (transSkel.length >= 2 && engSkel.length >= 2) {
      const skelSim = stringSimilarity(transSkel, engSkel);
      if (skelSim >= skelThreshold) return true;
      if (
        transSkel.length >= 3 &&
        engSkel.length >= 3 &&
        (transSkel.startsWith(engSkel) || engSkel.startsWith(transSkel))
      ) {
        const ratio = Math.min(transSkel.length, engSkel.length) / Math.max(transSkel.length, engSkel.length);
        if (ratio >= 0.75) return true;
      }
    }
  }

  return false;
}

/* --------- Live Translation Helpers (Hindi <-> English) --------- */
async function translateViaGoogle(text, sourceLang = "auto", targetLang = "en", includeDict = false) {
  const params = new URLSearchParams({
    client: "gtx",
    sl: sourceLang,
    tl: targetLang,
    q: text
  });
  params.append("dt", "t");
  params.append("dt", "rm");
  if (includeDict) params.append("dt", "bd");

  const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;
  const data = await fetchJsonWithTimeout(url);
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

  let translated = "";
  let transliteration = "";

  for (const seg of data[0]) {
    if (!Array.isArray(seg)) continue;
    if (typeof seg[0] === "string") translated += seg[0];
    if (typeof seg[3] === "string" && seg[3].trim()) {
      transliteration += (transliteration ? " " : "") + seg[3].trim();
    } else if (seg[0] === null && seg[1] === null && typeof seg[2] === "string" && seg[2].trim()) {
      transliteration += (transliteration ? " " : "") + seg[2].trim();
    }
  }

  translated = translated.replace(/\s+/g, " ").trim();
  if (!translated) return null;

  let partOfSpeech = "";
  let altMeanings = [];
  if (includeDict && Array.isArray(data[1]) && data[1].length > 0) {
    const firstGroup = data[1][0];
    if (Array.isArray(firstGroup)) {
      if (typeof firstGroup[0] === "string") partOfSpeech = firstGroup[0];
      if (Array.isArray(firstGroup[1])) {
        altMeanings = firstGroup[1]
          .filter((x) => typeof x === "string" && x.trim())
          .slice(0, 4);
      }
    }
  }

  const detectedLang = typeof data[2] === "string" ? data[2] : sourceLang;

  return {
    translated,
    transliteration,
    partOfSpeech,
    altMeanings,
    detectedLang,
    provider: "Google Translate"
  };
}

async function translateViaMyMemory(text, sourceLang = "hi", targetLang = "en") {
  const sl = sourceLang === "auto" ? (isDevanagari(text) ? "hi" : "en") : sourceLang;
  const pair = `${sl}|${targetLang}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`;
  const data = await fetchJsonWithTimeout(url);
  const translated = data?.responseData?.translatedText;
  if (!translated || typeof translated !== "string") return null;
  const clean = translated.replace(/\s+/g, " ").trim();
  if (!clean) return null;
  return {
    translated: clean,
    transliteration: "",
    partOfSpeech: "",
    altMeanings: [],
    detectedLang: sl,
    provider: "MyMemory"
  };
}

async function translateTextLive(text, sourceLang = "auto", targetLang = "en") {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean || clean.length < 2) return null;

  const sKey = `${sourceLang}->${targetLang}:${clean}`;
  if (sentenceCache.has(sKey)) {
    return sentenceCache.get(sKey);
  }

  let res = await translateViaGoogle(clean, sourceLang, targetLang, false);
  if (!res) {
    res = await translateViaMyMemory(clean, sourceLang, targetLang);
  }
  if (!res) return null;

  sentenceCache.set(sKey, res);
  if (sentenceCache.size > 160) {
    const oldest = sentenceCache.keys().next().value;
    sentenceCache.delete(oldest);
  }
  return res;
}

/* --------- Live Source 1: Free Dictionary API (English) --------- */
async function fetchFromDictionaryApi(word) {
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`;
  const data = await fetchJsonWithTimeout(url);
  if (!Array.isArray(data) || data.length === 0) return null;

  const item = data[0];
  if (!item || !Array.isArray(item.meanings) || item.meanings.length === 0) return null;

  let phonetic = item.phonetic || "";
  if (!phonetic && Array.isArray(item.phonetics)) {
    const p = item.phonetics.find((x) => x && x.text);
    if (p) phonetic = p.text;
  }

  let bestPos = "";
  let bestDef = "";
  let bestExample = "";

  for (const meaning of item.meanings) {
    const defs = Array.isArray(meaning.definitions) ? meaning.definitions : [];
    for (const d of defs) {
      if (!d || !d.definition) continue;
      if (!bestDef) {
        bestPos = meaning.partOfSpeech || "";
        bestDef = d.definition;
        bestExample = d.example || "";
      }
      if (d.example) {
        bestPos = meaning.partOfSpeech || bestPos;
        bestDef = d.definition;
        bestExample = d.example;
        break;
      }
    }
    if (bestExample) break;
  }

  if (!bestDef) return null;

  return {
    term: item.word || word,
    phonetic: phonetic || "",
    partOfSpeech: bestPos,
    meaning: bestDef,
    example: bestExample || "",
    source: "Dictionary API"
  };
}

/* --------- Live Source 2: Datamuse / WordNet (+ frequency) --------- */
async function fetchFromDatamuse(word) {
  const url = `https://api.datamuse.com/words?sp=${encodeURIComponent(word.toLowerCase())}&md=df&max=3`;
  const data = await fetchJsonWithTimeout(url);
  if (!Array.isArray(data) || data.length === 0) return null;

  const target = word.toLowerCase();
  const exact = data.find((x) => x && typeof x.word === "string" && x.word.toLowerCase() === target);
  if (!exact) return null;

  let freq = null;
  if (Array.isArray(exact.tags)) {
    const fTag = exact.tags.find((t) => typeof t === "string" && t.startsWith("f:"));
    if (fTag) {
      const parsed = parseFloat(fTag.slice(2));
      if (Number.isFinite(parsed)) freq = parsed;
    }
  }

  let partOfSpeech = "";
  let meaning = "";
  if (Array.isArray(exact.defs) && exact.defs.length > 0) {
    const first = exact.defs[0];
    const tabIdx = first.indexOf("\t");
    if (tabIdx !== -1) {
      partOfSpeech = expandPos(first.slice(0, tabIdx).trim());
      meaning = first.slice(tabIdx + 1).trim();
    } else {
      meaning = first.trim();
    }
    if (meaning) {
      meaning = meaning.charAt(0).toUpperCase() + meaning.slice(1);
    }
  }

  return {
    freq,
    result: meaning
      ? {
          term: word,
          phonetic: "",
          partOfSpeech,
          meaning,
          example: "",
          source: "WordNet"
        }
      : null
  };
}

/* --------- Live Source 3: Wikipedia REST Summary (EN & HI) --------- */
async function fetchFromWikipedia(term, lang = "en") {
  const slug = encodeURIComponent(term.replace(/\s+/g, "_"));
  const host = lang === "hi" ? "hi.wikipedia.org" : "en.wikipedia.org";
  const url = `https://${host}/api/rest_v1/page/summary/${slug}`;
  const data = await fetchJsonWithTimeout(url);
  if (!data || data.type === "disambiguation" || !data.extract) return null;

  if (lang === "en") {
    const lowerTitle = String(data.title || "").toLowerCase();
    const lowerTerm = term.toLowerCase();
    if (!lowerTitle.includes(lowerTerm.split(" ")[0]) && lowerTerm.length > 4) {
      const isAcronym = term === term.toUpperCase() && term.length >= 2 && term.length <= 7;
      if (!isAcronym) return null;
    }
  }

  const summary = firstTwoSentences(data.extract);
  if (!summary) return null;

  return {
    term: data.title || term,
    phonetic: "",
    partOfSpeech: data.description || "concept",
    meaning: summary,
    example: "",
    source: lang === "hi" ? "Hindi Wiki" : "Wikipedia"
  };
}

/* --------- Hindi Live Lookup (Actual Hindi Words Only in Auto Mode!) --------- */
async function lookupHindiWordLive(cleanWord, options = {}) {
  const key = cacheKey(cleanWord, "hi");
  const manual = Boolean(options.manual);
  const cache = await getCache();
  const cached = cache[key];

  // Re-verify cached Hindi words so old v3.0 English-in-Hindi loanwords are filtered out!
  if (cached) {
    if (!manual && cached.isLoanword) {
      return { found: false, reason: "english_in_hindi_script" };
    }
    if (
      !manual &&
      cached.translation &&
      isEnglishLoanwordInHindi(cleanWord, cached.translation, cached.phonetic)
    ) {
      cached.isLoanword = true;
      await saveToCache(key, cached);
      return { found: false, reason: "english_in_hindi_script" };
    }
    if (cached.meaning) {
      return { found: true, fromCache: true, entry: cached };
    }
  }

  // Fast pre-check before hitting any API: Devanagari English vowels (ऑ/ॉ/ऍ/ॅ)
  if (!manual && /[\u090D\u0911\u0945\u0949]/.test(cleanWord)) {
    return { found: false, reason: "english_in_hindi_script" };
  }

  if (inFlight.has(key)) return await inFlight.get(key);

  const task = (async () => {
    // 1. Live Hindi -> English translation + Roman pronunciation + alternate dictionary glosses
    let tr = await translateViaGoogle(cleanWord, "hi", "en", true);
    if (!tr) tr = await translateViaMyMemory(cleanWord, "hi", "en");

    const englishHead = tr ? tr.translated : "";
    const translit = (tr && tr.transliteration) || devanagariToLatin(cleanWord);

    // 2. Reject English words spelled phonetically in Hindi (e.g. टेक्नोलॉजी, कंप्यूटर, मार्केटिंग)
    if (!manual && englishHead && isEnglishLoanwordInHindi(cleanWord, englishHead, translit)) {
      await saveToCache(key, {
        key,
        term: cleanWord,
        lang: "hi",
        translation: englishHead,
        phonetic: translit,
        isLoanword: true,
        meaning: "",
        lookedUpAt: Date.now()
      });
      return { found: false, reason: "english_in_hindi_script" };
    }

    // 3. Also check Hindi Wikipedia for rich domain explanation in parallel with English lookup
    const hiWikiPromise = fetchFromWikipedia(cleanWord, "hi");

    const singleEngWord =
      englishHead && !englishHead.includes(" ") && /^[a-zA-Z-]+$/.test(englishHead)
        ? englishHead.toLowerCase()
        : "";

    let engDef = null;
    if (singleEngWord) {
      const [dictRes, dmRes] = await Promise.all([
        fetchFromDictionaryApi(singleEngWord),
        fetchFromDatamuse(singleEngWord)
      ]);
      engDef = dictRes || (dmRes ? dmRes.result : null);
    }

    const hiWiki = await hiWikiPromise;

    if (!tr && !hiWiki) {
      return { found: false, reason: "not_found" };
    }

    let meaning = "";
    let example = "";
    let partOfSpeech = (tr && tr.partOfSpeech) || (engDef && engDef.partOfSpeech) || "";
    let source = (tr && tr.provider) || "Live Translate";

    if (engDef && engDef.meaning) {
      meaning = engDef.meaning;
      example = engDef.example || "";
      source = `${tr?.provider || "Translate"} · ${engDef.source}`;
    } else if (tr && tr.altMeanings && tr.altMeanings.length > 0) {
      const alts = tr.altMeanings.join(", ");
      meaning = `English meaning: ${tr.translated}. Also means: ${alts}.`;
    } else if (tr && tr.translated) {
      meaning = `In English: “${tr.translated}”`;
      if (tr.translated.length > 3 && tr.translated.split(" ").length <= 4) {
        const enWiki = await fetchFromWikipedia(tr.translated, "en");
        if (enWiki && enWiki.meaning) {
          meaning = enWiki.meaning;
          source = `${tr.provider} · Wikipedia`;
        }
      }
    }

    if (hiWiki && hiWiki.meaning && (!engDef || !engDef.meaning)) {
      if (!tr) {
        meaning = hiWiki.meaning;
        source = "Hindi Wiki";
      } else {
        example = hiWiki.meaning;
      }
    }

    const record = {
      key,
      term: cleanWord,
      lang: "hi",
      translation: englishHead
        ? englishHead.charAt(0).toUpperCase() + englishHead.slice(1)
        : "",
      phonetic: translit || "",
      partOfSpeech,
      meaning,
      example,
      source,
      isLoanword: false,
      freq: null,
      lookedUpAt: Date.now()
    };

    await saveToCache(key, record);
    return { found: true, fromCache: false, entry: record };
  })();

  inFlight.set(key, task);
  try {
    return await task;
  } finally {
    inFlight.delete(key);
  }
}

/* --------- English Live Lookup (+ optional Hindi translation!) --------- */
async function lookupEnglishWordLive(cleanWord, options = {}) {
  const key = cacheKey(cleanWord, "en");
  const manual = Boolean(options.manual);
  const sensitivity = options.sensitivity || "balanced";
  const maxFreq = FREQUENCY_LIMIT[sensitivity] ?? FREQUENCY_LIMIT.balanced;
  const wantHindiGloss = Boolean(options.wantHindiGloss);

  const cache = await getCache();
  const cached = cache[key] || cache[cacheKey(cleanWord)]; // backward compatible with v2 cache
  if (cached && cached.meaning) {
    if (!manual && Number.isFinite(cached.freq) && cached.freq > maxFreq) {
      return { found: false, reason: "too_common", freq: cached.freq };
    }
    // Backfill Hindi translation if user turned Live Translation on after caching
    if (wantHindiGloss && !cached.translation) {
      const hi = await translateTextLive(cached.term, "en", "hi");
      if (hi && hi.translated) {
        cached.translation = hi.translated;
        await saveToCache(cached.key || key, cached);
      }
    }
    return { found: true, fromCache: true, entry: cached };
  }

  if (inFlight.has(key)) return await inFlight.get(key);

  const task = (async () => {
    const isAcronym = cleanWord.length >= 2 && cleanWord.length <= 7 && /^[A-Z0-9]+$/.test(cleanWord);
    const isPhrase = cleanWord.includes(" ");

    const [dictApiRes, datamuseRes] = await Promise.all([
      isPhrase ? Promise.resolve(null) : fetchFromDictionaryApi(cleanWord),
      isPhrase ? Promise.resolve(null) : fetchFromDatamuse(cleanWord)
    ]);

    const freq = datamuseRes && Number.isFinite(datamuseRes.freq) ? datamuseRes.freq : null;

    if (!manual && !isAcronym && !isPhrase && freq !== null && freq > maxFreq) {
      return { found: false, reason: "too_common", freq };
    }

    let finalEntry = dictApiRes || (datamuseRes ? datamuseRes.result : null);
    if (!finalEntry) {
      finalEntry = await fetchFromWikipedia(cleanWord, "en");
    }

    if (!finalEntry) {
      return { found: false, reason: "not_found" };
    }

    // Optional live Hindi meaning gloss when Live Translation Mode is enabled!
    let hindiGloss = "";
    if (wantHindiGloss) {
      const tr = await translateTextLive(cleanWord, "en", "hi");
      if (tr && tr.translated && tr.translated.toLowerCase() !== cleanWord.toLowerCase()) {
        hindiGloss = tr.translated;
      }
    }

    const displayTerm = isAcronym
      ? cleanWord
      : finalEntry.term
        ? finalEntry.term.charAt(0).toUpperCase() + finalEntry.term.slice(1)
        : cleanWord.charAt(0).toUpperCase() + cleanWord.slice(1);

    const record = {
      key,
      term: displayTerm,
      lang: "en",
      translation: hindiGloss,
      phonetic: finalEntry.phonetic || "",
      partOfSpeech: finalEntry.partOfSpeech || "",
      meaning: finalEntry.meaning,
      example: finalEntry.example || "",
      source: finalEntry.source || "Live Lookup",
      freq,
      lookedUpAt: Date.now()
    };

    await saveToCache(key, record);
    return { found: true, fromCache: false, entry: record };
  })();

  inFlight.set(key, task);
  try {
    return await task;
  } finally {
    inFlight.delete(key);
  }
}

async function lookupWordLive(rawWord, options = {}) {
  const cleanWord = normWord(rawWord);
  if (!cleanWord || cleanWord.length < 2) {
    return { found: false, reason: "empty" };
  }

  const lang = options.lang === "hi" || isDevanagari(cleanWord) ? "hi" : "en";
  if (lang === "hi") {
    return await lookupHindiWordLive(cleanWord, options);
  }
  return await lookupEnglishWordLive(cleanWord, options);
}

/* -------------------- Extension Lifecycle -------------------- */
chrome.runtime.onInstalled.addListener(async () => {
  await ensureDefaults();
  const { settings } = await chrome.storage.local.get("settings");
  await updateBadgeForEnabled(Boolean(settings?.enabled ?? true));
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureDefaults();
  const { settings } = await chrome.storage.local.get("settings");
  await updateBadgeForEnabled(Boolean(settings?.enabled ?? true));
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  if (changes.settings?.newValue) {
    updateBadgeForEnabled(Boolean(changes.settings.newValue.enabled));
  }
  if (changes.liveDictionary?.newValue) {
    memoryCache = changes.liveDictionary.newValue;
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === "PODHELP_LOOKUP_WORD") {
    lookupWordLive(message.word, {
      lang: message.lang,
      manual: Boolean(message.manual),
      sensitivity: message.sensitivity || "balanced",
      wantHindiGloss: Boolean(message.wantHindiGloss)
    })
      .then((res) => sendResponse(res))
      .catch(() => sendResponse({ found: false, reason: "error" }));
    return true;
  }

  if (message.type === "PODHELP_TRANSLATE_TEXT") {
    translateTextLive(
      message.text,
      message.sourceLang || "auto",
      message.targetLang || "en"
    )
      .then((res) => sendResponse({ ok: Boolean(res), result: res }))
      .catch(() => sendResponse({ ok: false, result: null }));
    return true;
  }

  if (message.type === "PODHELP_CLEAR_CACHE") {
    memoryCache = {};
    sentenceCache.clear();
    chrome.storage.local.set({ liveDictionary: {}, savedTerms: [] }).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === "PODHELP_OPEN_OPTIONS") {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
