(function () {
  "use strict";

  if (window.__podHelpContentLoaded) return;
  window.__podHelpContentLoaded = true;

  const DEFAULT_SETTINGS = {
    enabled: true,
    sensitivity: "balanced", // "strict" | "balanced" | "broad"
    languageMode: "auto",    // "auto" | "en" | "hi"
    liveTranslate: true,     // Translate Hindi <-> English live in ticker & cards
    panelCollapsed: false,
    showToasts: true,
    highlightTicker: true,
    autoEnableCC: false
  };

  /*
   * Everyday grammatical filler/stop-word exclusion lists ONLY.
   * ZERO hardcoded dictionary of meanings: every main/heavy word in both
   * English and Hindi is detected dynamically and fetched LIVE.
   */
  const EN_STOP_WORDS = new Set([
    "about","above","across","actually","after","again","against","almost","along","already",
    "always","among","another","answer","anyone","anything","anyway","anywhere","around","asked",
    "asking","away","because","become","becomes","before","began","begin","beginning","behind",
    "being","believe","below","better","between","beyond","biggest","billion","brought","build",
    "building","called","calling","cannot","cause","certain","certainly","change","changed",
    "changes","changing","check","clear","clearly","close","comes","coming","common","companies",
    "company","completely","consider","could","couldn","country","course","create","created",
    "creating","current","currently","decide","decided","definitely","different","doing","dollars",
    "during","earlier","early","easier","easily","either","energy","enough","entire","especially",
    "everyone","everything","everywhere","exact","exactly","example","expect","explain","family",
    "feeling","feels","finally","finding","first","follow","following","forever","forgot","found",
    "friend","friends","front","future","general","generally","getting","given","gives","giving",
    "going","gonna","gotta","great","greater","greatest","group","guess","happen","happened",
    "happening","happens","happy","having","heard","hearing","hello","helpful","helping","herself",
    "himself","history","honest","honestly","hopefully","hours","house","however","hundred","ideas",
    "important","include","including","indeed","inside","instead","interest","interesting","into",
    "itself","kinda","knowing","known","knows","large","larger","later","laugh","learn","learned",
    "learning","least","leave","leaving","level","likely","listen","listening","little","living",
    "longer","looked","looking","looks","losing","major","makes","making","maybe","meaning","means",
    "meant","might","million","minutes","moment","money","month","months","morning","mostly","mother",
    "moved","moving","music","myself","natural","nearly","necessarily","necessary","needed","needs",
    "never","night","nobody","normal","nothing","notice","number","numbers","obviously","often",
    "online","opening","order","original","other","others","outside","overall","paper","parts",
    "party","people","perhaps","period","person","personal","personally","phone","piece","place",
    "places","plans","played","playing","please","point","points","possible","possibly","power",
    "pretty","probably","problem","problems","process","produce","product","products","program",
    "project","public","question","questions","quick","quickly","quite","rather","reading","ready",
    "really","reason","reasons","recall","recent","recently","remember","report","research","result",
    "results","right","running","saying","school","second","seconds","seems","sense","series",
    "serious","seriously","several","shall","share","shared","short","should","shouldn","showing",
    "shown","shows","similar","simple","simply","since","single","small","smaller","social","somebody",
    "someone","something","sometimes","somewhere","sorry","sound","sounds","speak","speaking","special",
    "spend","spending","spent","start","started","starting","state","states","still","stories","story",
    "strong","stuff","super","support","supposed","system","systems","taken","takes","taking","talked",
    "talking","telling","terms","thank","thanks","their","theirs","themselves","there","therefore",
    "these","thing","things","think","thinking","thinks","third","those","though","thought","thoughts",
    "thousand","three","through","throughout","times","today","together","tomorrow","tonight","topic",
    "total","totally","toward","towards","tried","trying","turned","turning","turns","twice","under",
    "understand","understanding","until","using","usually","various","version","video","videos","watch",
    "watching","water","weeks","weird","welcome","whatever","whenever","where","whether","which",
    "while","whole","whose","within","without","woman","women","wonder","wonderful","word","words",
    "worked","working","works","world","worry","worse","worst","worth","would","wouldn","write",
    "writing","written","wrong","years","yesterday","young","yourself","youtube","podcast","podcasts",
    "episode","subscribe","channel","guys","folks","yeah","nope","okay","alright","basically",
    "literally","anybody","everybody","somehow","somewhat","business","human","humans","market",
    "markets","present","modern","global"
  ]);

  const HI_STOP_WORDS = new Set([
    "है","हैं","था","थी","थे","हो","होता","होती","होते","होगा","होगी","होंगे","हुआ","हुई","हुए","हूं","हूँ",
    "का","की","के","को","में","से","पर","ने","पे","तक","द्वारा","लिए","लिये",
    "और","या","तो","भी","ही","ना","नहीं","नही","मत","बस","कि","जो","जब","तब","अब","फिर","अगर","लेकिन","मगर","क्योंकि","जैसे","वैसे","ताकि","इसलिए","इसीलिए","बल्कि","अलावा","सिर्फ","सिर्फ़","केवल",
    "यह","वह","ये","वे","इस","उस","इन","उन","इसे","उसे","इन्हें","उन्हें","यहाँ","वहाँ","जहाँ","कहाँ","यही","वही","यहीं","वहीं","कहीं",
    "मैं","हम","तुम","आप","मेरा","मेरी","मेरे","हमारा","हमारी","हमारे","तुम्हारा","तुम्हारी","तुम्हारे","आपका","आपकी","आपके","हमें","तुम्हें","आपको","मुझे","उनको","इसको","उसको","जिसको","सबको","सबका","सबकी",
    "मैंने","हमने","उसने","इसने","उन्होंने","इन्होंने","जिसने","किसने","जिसे","जिन्हें","जिस","जिसका","जिसकी","जिसके",
    "अपना","अपनी","अपने","उनका","उनकी","उनके","इसका","इसकी","इसके","उसका","उसकी","उसके","किसका","किसकी",
    "क्या","कैसे","कैसी","कैसा","क्यों","कौन","कब","कितना","कितनी","कितने","कोई","कुछ","सब","सभी","बहुत","ज्यादा","ज़्यादा","कम","थोड़ा","थोड़ी","इतना","इतनी","इतने","उतना","उतनी","उतने","ऐसा","ऐसी","ऐसे","वैसा","वैसी",
    "एक","दो","तीन","चार","पाँच","पांच","दूसरा","दूसरी","पहला","पहली","तीसरा","कई","सारे","सारा","सारी","पूरा","पूरी","पूरे","बाकी","सबसे",
    "कर","करना","करने","करते","करती","करता","करेंगे","करेंगी","करें","किया","किए","करके","करो","करूंगा","करूंगी",
    "दिया","दिए","देना","देने","देता","देती","देते","देंगे","देकर","लिया","लिए","लेना","लेने","लेता","लेती","लेते","लेकर",
    "जा","जाना","जाने","जाता","जाती","जाते","जाएगा","जाएंगे","जाएंगी","गया","गई","गए","गये","जाकर",
    "आ","आना","आने","आता","आती","आते","आया","आई","आए","आएंगे","आएंगी","आइए","चलो","चला","चली","चले","चलता","चलती","चलते",
    "रहा","रही","रहे","रहो","रहना","रहते","रहती","रहता","सकता","सकती","सकते","सके","सकना","वाला","वाली","वाले","चाहिए","चाहता","चाहती","चाहते",
    "बोल","बोलना","बोलते","बोलती","बोलता","बोला","बोली","कहा","कहते","कहना","कहने","बता","बताया","बताई","बताते","बताती","बताता","बताइए",
    "देखो","देख","देखना","देखते","देखती","देखता","देखा","देखी","देखे","सुनो","सुनना","सुनते","सुनती","सुनता","सुना","सुनी",
    "समझ","समझना","समझते","समझती","समझता","समझा","समझी","सोच","सोचना","सोचते","सोचती","सोचता","सोचा","सोची","सोचे",
    "माना","मानी","माने","मानते","मानती","मानता","मानना","जानते","जानती","जानता","जानना","पता","पड़ता","पड़ती","पड़ते",
    "पढ़ा","पढ़े","पढ़ी","पढ़ना","लिखा","लिखी","लिखे","लिखना","लाया","लाई","लाए","लाना","पाया","पाई","पाते","पाती","पाता",
    "मिला","मिली","मिले","मिल","मिलता","मिलती","मिलते","लगा","लगी","लगे","लगता","लगती","लगते","रख","रखने","रखते","रखा","रखी","रखे",
    "बना","बनाने","बनाते","बनाया","साथ","बाद","पहले","अंदर","बाहर","ऊपर","नीचे","आगे","पीछे","बीच","पास","दूर",
    "तरह","तरफ","बार","बात","बातें","चीज","चीज़","चीजें","चीज़ें","लोग","लोगों","आज","कल","अभी","हमेशा","कभी","अक्सर",
    "अच्छा","अच्छी","अच्छे","ठीक","सही","गलत","बड़ा","बड़ी","बड़े","छोटा","छोटी","छोटे","तैयार","शुरू","खत्म","ज़रूर","जरूर","शायद","बिल्कुल",
    "मतलब","यानी","वगैरह","इत्यादि","भाई","दोस्त","दोस्तों","जी","हाँ","हां","काम","समय","वक्त","दिन","साल","महीने","जल्दी","धीरे","तुरंत","आखिर","देश","दुनिया","हुआ","होने","होकर","जाकर","देकर","लेकर","होनी","होंगी"
  ]);

  const IGNORED_ACRONYMS = new Set([
    "AI","AM","AN","AS","AT","BE","BY","DO","GO","HA","HE","HI","ID","IF","IN","IS","IT",
    "ME","MY","NO","OF","OH","OK","ON","OR","PM","SO","TO","TV","UK","UP","US","USA","WE","VS"
  ]);

  const EN_HEAVY_SUFFIXES = /(ology|ologist|ical|ism|ist|tion|sion|ment|ity|ance|ence|eous|ious|ous|ive|ize|ise|ify|graphy|metry|scopy|phobia|philia|genesis|thesis|cracy|archy|nomics|cide|oid|arium|orium|tude|escence|atory|itory|ization|isation)$/i;
  const EN_HEAVY_PREFIXES = /^(hyper|hypo|meta|macro|micro|multi|poly|omni|quasi|pseudo|proto|neuro|bio|geo|crypto|cyber|trans|inter|intra|counter|anti|neo|retro|sub|super|supra|ultra|para|hemi|epi|endo|exo|peri|mis|dis|over|under|non)/i;

  // Heavy Hindi (Tatsama / formal) suffix patterns
  const HI_HEAVY_SUFFIXES = /(ता|त्व|वाद|शील|पूर्ण|करण|त्मक|नीय|विज्ञान|शास्त्र|नीति|तंत्र|अर्थ|व्यवस्था|आलय|जीवी|शाली|धारक|प्रद|युक्त|हीन|गत|मय|बद्ध)$/;
  const DEVANAGARI_RE = /[\u0900-\u0963\u0971-\u097F]/g;
  const HI_WORD_RE = /[\u0900-\u0963\u0971-\u097F]+/g;
  const EN_WORD_RE = /[A-Za-z][A-Za-z-]{1,28}/g;

  const state = {
    settings: { ...DEFAULT_SETTINGS },
    liveCache: {},
    savedKeys: new Set(),

    videoId: null,
    detectedLang: "en",      // Auto-detected active podcast language: "en" | "hi"
    captionTrackLang: "",    // Track language code reported by YouTube bridge
    activeTab: "live",
    manualShowOverride: false,

    // Synced transcript
    captionsCues: [],
    captionsAvailable: false,
    captionsChecked: false,
    lastSyncedCueIdx: -1,
    lastSyncedTickAt: 0,

    // DOM captions fallback
    lastDomCaptionText: "",

    // Live session
    detectedEntries: [],
    detectedMap: new Map(),
    attemptTimestamps: new Map(),
    lookupQueue: [],
    activeLookups: 0,
    currentlyFetchingWord: "",
    activeHighlightedKeys: new Set(),

    // Live ticker + live translation
    tickerText: "",
    tickerTranslation: "",
    tickerTransLang: "",
    tickerSource: "waiting",
    translateTimer: null,
    lastTranslatedLine: "",

    // Mic state
    micActive: false,
    micSupported: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    recognition: null,
    micNotice: "",

    // History search
    historyQuery: "",
    lookupError: "",

    // UI refs
    host: null,
    shadow: null,
    els: {},
    toastTimer: null,
    syncInterval: null,
    captionObserver: null
  };

  /* -------------------- Utilities -------------------- */
  function normKey(str, lang = "") {
    const clean = String(str || "")
      .toLowerCase()
      .replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "")
      .replace(/\s+/g, " ")
      .trim();
    return lang ? `${lang}:${clean}` : clean;
  }

  function stripLangPrefix(key) {
    return String(key || "").replace(/^(hi|en):/, "");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }

  function getVideoIdFromUrl() {
    try {
      const url = new URL(window.location.href);
      if (url.pathname === "/watch") return url.searchParams.get("v");
      const m = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } catch (_) {
      // Ignore
    }
    return null;
  }

  function isVideoPage() {
    return Boolean(getVideoIdFromUrl());
  }

  function getCurrentTimeSec() {
    const v = document.querySelector("video");
    return v && Number.isFinite(v.currentTime) ? v.currentTime : 0;
  }

  function detectLineLanguage(text) {
    const mode = state.settings.languageMode || "auto";
    if (mode === "hi") return "hi";
    if (mode === "en") return "en";

    const s = String(text || "");
    const devMatches = s.match(DEVANAGARI_RE) || [];
    const latMatches = s.match(/[A-Za-z]/g) || [];
    const devCount = devMatches.length;
    const latCount = latMatches.length;

    if (devCount >= 2 && devCount / Math.max(1, devCount + latCount) >= 0.18) {
      return "hi";
    }
    if (latCount >= 4 && devCount === 0) {
      return "en";
    }
    if (state.captionTrackLang.startsWith("hi")) return "hi";
    return state.detectedLang || "en";
  }

  /* -------------------- English Dynamic Heavy-Word Scorer -------------------- */
  function countSyllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, "");
    if (w.length <= 3) return 1;
    const cleaned = w
      .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
      .replace(/^y/, "");
    const groups = cleaned.match(/[aeiouy]{1,2}/g);
    return groups ? groups.length : 1;
  }

  function scoreEnglishWord(rawToken) {
    const clean = rawToken.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
    if (!clean) return 0;
    if (/\d/.test(clean) && !/^[A-Z0-9]{2,6}$/.test(clean)) return 0;
    if (clean.includes("'") || clean.includes("’")) return 0;

    if (clean.length >= 3 && clean.length <= 7 && /^[A-Z]+$/.test(clean)) {
      return IGNORED_ACRONYMS.has(clean) ? 0 : 6;
    }

    const lower = clean.toLowerCase();
    if (lower.length < 6 || EN_STOP_WORDS.has(lower)) return 0;
    if (clean.includes("-") && lower.length >= 8) return 4;

    let score = 0;
    if (lower.length >= 7) score += 1;
    if (lower.length >= 9) score += 2;
    if (lower.length >= 11) score += 2;

    const syl = countSyllables(lower);
    if (syl >= 3) score += 2;
    if (syl >= 4) score += 2;

    if (EN_HEAVY_SUFFIXES.test(lower)) score += 2;
    if (EN_HEAVY_PREFIXES.test(lower)) score += 1;
    if (/(ph|ps|pn|pt|gn|rh|ae|oe|eu|x|z|q)/i.test(lower)) score += 1;
    return score;
  }

  /* -------------------- Hindi Main-Word Scorer (Devanagari) -------------------- */
  function countHindiBaseChars(word) {
    // Count consonants/independent vowels (excluding combining matras/halant/nukta)
    const stripped = word.replace(/[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962-\u0963]/g, "");
    return stripped.length;
  }

  function scoreHindiWord(word) {
    const clean = word.replace(/[^\u0900-\u0963\u0971-\u097F]/g, "").trim();
    if (!clean) return 0;
    // Skip Devanagari digits and single-letter particles
    if (/[\u0966-\u096F]/.test(clean)) return 0;
    // Skip English loanwords written in Hindi using English vowel signs (ऑ, ॉ, ऍ, ॅ)
    // e.g. टेक्नोलॉजी, प्रॉब्लम, कॉलेज, ऑफिस, बैंक, टैक्स, ऑनलाइन, मॉडल, पॉडकास्ट
    if (/[\u090D\u0911\u0945\u0949]/.test(clean)) return 0;
    if (clean.length < 3) return 0;
    if (HI_STOP_WORDS.has(clean)) return 0;

    const baseLen = countHindiBaseChars(clean);
    if (baseLen < 2) return 0;

    let score = 0;
    // Base length scoring (e.g. अर्थव्यवस्था=7, लोकतंत्र=5, संविधान=5, विकास=3)
    if (baseLen >= 2 && clean.length >= 4) score += 1;
    if (baseLen >= 3) score += 1;
    if (baseLen >= 4) score += 2;
    if (baseLen >= 5) score += 2;
    if (baseLen >= 7) score += 2;

    // Total code-point length includes matras/conjuncts
    if (clean.length >= 6) score += 1;
    if (clean.length >= 9) score += 1;

    // Conjunct halant clusters (्) strongly indicate Sanskrit/formal/heavy Hindi words
    const conjuncts = (clean.match(/\u094D/g) || []).length;
    if (conjuncts >= 1) score += 2;
    if (conjuncts >= 2) score += 1;

    // Heavy formal/academic Hindi suffixes
    if (HI_HEAVY_SUFFIXES.test(clean)) score += 2;

    // Anusvara/visarga in meaningful words (e.g. शांति, संतुलन, इंसान)
    if (baseLen >= 2 && /[\u0902\u0903]/.test(clean)) score += 1;

    return score;
  }

  function getMinScore(lang) {
    const s = state.settings.sensitivity || "balanced";
    if (lang === "hi") {
      if (s === "strict") return 5;   // Formal/heavy Hindi words only
      if (s === "broad") return 1;    // Almost every non-stopword Hindi content word
      return 2;                       // Balanced: catches all meaningful actual Hindi words!
    }
    if (s === "strict") return 5;
    if (s === "broad") return 2;
    return 3;
  }

  function extractCandidateWords(text, lineLang = "en") {
    const seen = new Set();
    const candidates = [];

    // 1. Hindi words (when mode is auto or hi)
    if (state.settings.languageMode !== "en" && (lineLang === "hi" || state.settings.languageMode === "hi")) {
      const hiMin = getMinScore("hi");
      const hiTokens = String(text || "").match(HI_WORD_RE) || [];
      for (const tok of hiTokens) {
        const clean = tok.replace(/[^\u0900-\u0963\u0971-\u097F]/g, "").trim();
        if (!clean) continue;
        const key = normKey(clean, "hi");
        if (seen.has(key)) continue;
        const score = scoreHindiWord(clean);
        if (score >= hiMin) {
          seen.add(key);
          candidates.push({ word: clean, lang: "hi", key, score });
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      // In Hindi videos, focus strictly on actual Hindi words (not English words spoken in Hindi)
      return candidates.slice(0, 6);
    }

    // 2. English words (only for English podcasts / English mode)
    if (state.settings.languageMode !== "hi") {
      const enMin = getMinScore("en");
      const enTokens = String(text || "").match(EN_WORD_RE) || [];
      for (const tok of enTokens) {
        const clean = tok.replace(/^-+|-+$/g, "");
        if (!clean) continue;
        const key = normKey(clean, "en");
        if (seen.has(key)) continue;
        const score = scoreEnglishWord(clean);
        if (score >= enMin) {
          seen.add(key);
          candidates.push({ word: clean, lang: "en", key, score });
        }
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, 4);
  }

  /* -------------------- Live Sentence Translation -------------------- */
  function scheduleLiveTranslation(text, lineLang) {
    if (!state.settings.liveTranslate) {
      state.tickerTranslation = "";
      state.tickerTransLang = "";
      renderTicker();
      return;
    }

    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length < 4) return;
    if (clean === state.lastTranslatedLine && state.tickerTranslation) return;

    const targetLang = lineLang === "hi" ? "en" : "hi";
    const sourceLang = lineLang === "hi" ? "hi" : "en";

    clearTimeout(state.translateTimer);
    state.translateTimer = setTimeout(async () => {
      try {
        const res = await chrome.runtime.sendMessage({
          type: "PODHELP_TRANSLATE_TEXT",
          text: clean,
          sourceLang,
          targetLang
        });
        if (res && res.ok && res.result && res.result.translated) {
          // Only update if ticker is still showing this same line
          if (state.tickerText === clean) {
            state.lastTranslatedLine = clean;
            state.tickerTranslation = res.result.translated;
            state.tickerTransLang = targetLang;
            renderTicker();
          }
        }
      } catch (_) {
        // Ignore transient translation error
      }
    }, 220);
  }

  /* -------------------- Live Lookup Queue -------------------- */
  function enqueueWordLookup(word, lang, snippet, timeSec, manual = false) {
    const clean = String(word || "")
      .trim()
      .replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "");
    if (!clean || clean.length < 2) return;

    const resolvedLang =
      lang || (/[\u0900-\u097F]/.test(clean) ? "hi" : "en");
    const key = normKey(clean, resolvedLang);
    const now = Date.now();

    if (!manual) {
      const lastAttempt = state.attemptTimestamps.get(key) || 0;
      if (now - lastAttempt < 45000) return;
      if (state.lookupQueue.length > 20) state.lookupQueue.shift();
    }

    state.attemptTimestamps.set(key, now);

    // Check local cache (including legacy unprefixed English key)
    const cached =
      state.liveCache[key] ||
      (resolvedLang === "en" ? state.liveCache[normKey(clean)] : null);
    if (cached && cached.isLoanword && !manual) {
      return;
    }
    if (cached && cached.meaning) {
      const maxFreq =
        state.settings.sensitivity === "strict"
          ? 12
          : state.settings.sensitivity === "broad"
            ? 250
            : 38;
      const freqOk =
        manual || resolvedLang === "hi" || !Number.isFinite(cached.freq) || cached.freq <= maxFreq;
      if (freqOk) {
        addOrBumpDetected(cached.key || key, cached, timeSec, snippet);
        return;
      }
      return;
    }

    if (state.lookupQueue.some((i) => i.key === key)) return;
    state.lookupQueue.push({
      word: clean,
      lang: resolvedLang,
      key,
      snippet,
      timeSec,
      manual
    });
    processQueue();
  }

  async function processQueue() {
    while (state.activeLookups < 4 && state.lookupQueue.length > 0) {
      const item = state.lookupQueue.shift();
      state.activeLookups += 1;
      state.currentlyFetchingWord = item.word;
      renderFetchingBar();

      try {
        const res = await chrome.runtime.sendMessage({
          type: "PODHELP_LOOKUP_WORD",
          word: item.word,
          lang: item.lang,
          manual: item.manual,
          sensitivity: state.settings.sensitivity || "balanced",
          wantHindiGloss: Boolean(state.settings.liveTranslate)
        });

        if (res && res.found && res.entry) {
          const storeKey = res.entry.key || item.key;
          state.liveCache[storeKey] = res.entry;
          state.lookupError = "";
          addOrBumpDetected(storeKey, res.entry, item.timeSec, item.snippet);
          renderCounts();
          if (state.activeTab === "history") renderBody();
        } else if (item.manual) {
          state.lookupError = `Couldn't find a live meaning for “${item.word}”. Try checking spelling.`;
          renderBody();
        }
      } catch (_) {
        if (item.manual) {
          state.lookupError = "Live lookup failed — check your internet connection or reload YouTube.";
          renderBody();
        }
      } finally {
        state.activeLookups -= 1;
        if (state.activeLookups === 0) state.currentlyFetchingWord = "";
        renderFetchingBar();
      }
    }
  }

  function addOrBumpDetected(key, entryData, timeSec, snippet) {
    state.liveCache[key] = entryData;
    state.activeHighlightedKeys.add(stripLangPrefix(key));

    const now = Date.now();
    const existing = state.detectedMap.get(key);
    let isBrandNew = false;

    if (existing) {
      existing.timeSec = timeSec;
      existing.detectedAt = now;
      existing.snippet = snippet || existing.snippet;
      existing.isNew = true;
      state.detectedEntries = [
        existing,
        ...state.detectedEntries.filter((e) => e.key !== key)
      ];
    } else {
      const rec = { key, timeSec, detectedAt: now, snippet: snippet || "", isNew: true };
      state.detectedMap.set(key, rec);
      state.detectedEntries.unshift(rec);
      isBrandNew = true;
    }

    setTimeout(() => {
      const ref = state.detectedMap.get(key);
      if (ref) ref.isNew = false;
    }, 4500);

    if (isBrandNew && state.settings.panelCollapsed && state.settings.showToasts) {
      showToast(entryData);
    }

    renderTicker();
    renderCounts();
    renderStatus();
    if (state.activeTab === "live") renderBody();
  }

  function observeSpokenText(text, source, timeSecOverride = null) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return;

    const lineLang = detectLineLanguage(clean);
    const langChanged = lineLang !== state.detectedLang;
    state.detectedLang = lineLang;

    if (clean !== state.tickerText) {
      state.tickerTranslation = "";
      state.tickerTransLang = "";
    }
    state.tickerText = clean;
    state.tickerSource = source;
    if (source === "synced") state.lastSyncedTickAt = Date.now();

    renderTicker();
    renderStatus();

    // Update live translation of the sentence
    scheduleLiveTranslation(clean, lineLang);

    // Extract main heavy words (actual Hindi words in HI videos, English words in EN videos)
    const timeSec = Number.isFinite(timeSecOverride) ? timeSecOverride : getCurrentTimeSec();
    const candidates = extractCandidateWords(clean, lineLang);
    for (const c of candidates) {
      enqueueWordLookup(c.word, c.lang, clean, timeSec, false);
    }

    if (langChanged && state.micActive) {
      // Inform mic language status silently; next restart picks updated lang
      renderStatus();
    }
  }

  /* -------------------- Listening Engines -------------------- */
  function requestSyncedCaptions(force = false) {
    window.postMessage(
      {
        source: "PODHELP_CONTENT",
        type: "PODHELP_REQUEST_CAPTIONS",
        languageMode: state.settings.languageMode || "auto",
        force
      },
      "*"
    );
  }

  function startSyncedTickerLoop() {
    if (state.syncInterval) clearInterval(state.syncInterval);
    state.syncInterval = setInterval(() => {
      if (!state.settings.enabled || !isVideoPage()) return;
      if (state.micActive) return;
      if (!state.captionsAvailable || state.captionsCues.length === 0) return;

      const nowMs = getCurrentTimeSec() * 1000;
      let activeIdx = -1;

      for (let i = 0; i < state.captionsCues.length; i += 1) {
        const cue = state.captionsCues[i];
        if (nowMs >= cue.startMs - 200 && nowMs <= cue.endMs + 600) {
          activeIdx = i;
        }
        if (cue.startMs > nowMs + 600) break;
      }

      if (activeIdx !== -1 && activeIdx !== state.lastSyncedCueIdx) {
        state.lastSyncedCueIdx = activeIdx;
        const cue = state.captionsCues[activeIdx];
        observeSpokenText(cue.text, "synced", cue.startMs / 1000);
      }
    }, 320);
  }

  function startDomCaptionObserver() {
    if (state.captionObserver) state.captionObserver.disconnect();

    let debounceTimer = null;
    state.captionObserver = new MutationObserver(() => {
      if (!state.settings.enabled || !isVideoPage()) return;
      if (state.micActive) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const segments = document.querySelectorAll(".ytp-caption-segment");
        if (!segments || segments.length === 0) return;

        const text = Array.from(segments)
          .map((el) => el.textContent || "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (!text || text === state.lastDomCaptionText) return;
        state.lastDomCaptionText = text;

        const syncedFresh =
          state.captionsAvailable && Date.now() - state.lastSyncedTickAt < 2500;
        if (!syncedFresh) {
          observeSpokenText(text, "dom");
        }
      }, 110);
    });

    state.captionObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function getMicLocale() {
    if (state.settings.languageMode === "hi") return "hi-IN";
    if (state.settings.languageMode === "en") return "en-US";
    return state.detectedLang === "hi" || state.captionTrackLang.startsWith("hi")
      ? "hi-IN"
      : "en-US";
  }

  function startMicListening() {
    if (!state.micSupported) {
      state.micNotice = "Speech recognition isn't supported in this browser. Turn on YouTube CC instead.";
      renderBody();
      return;
    }

    stopMicListening(false);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = getMicLocale();

    state.micActive = true;
    state.micNotice = `Mic active (${rec.lang === "hi-IN" ? "हिन्दी" : "English"}). For headphones, turn on YouTube CC instead.`;
    state.tickerSource = "mic";
    renderHeaderControls();
    renderStatus();
    renderBody();

    rec.onresult = (event) => {
      let chunk = "";
      for (let i = Math.max(0, event.resultIndex - 1); i < event.results.length; i += 1) {
        chunk += " " + event.results[i][0].transcript;
      }
      chunk = chunk.replace(/\s+/g, " ").trim();
      if (chunk) observeSpokenText(chunk, "mic");
    };

    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        state.micNotice = "Microphone permission blocked. Allow mic access in Chrome or turn on YouTube CC.";
        stopMicListening(true);
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        state.micNotice = `Mic listener notice: ${event.error}`;
      }
      renderBody();
    };

    rec.onend = () => {
      if (state.micActive && state.settings.enabled) {
        try {
          rec.lang = getMicLocale();
          rec.start();
        } catch (_) {
          // Ignore rapid restart
        }
      }
    };

    try {
      rec.start();
      state.recognition = rec;
    } catch (_) {
      state.micActive = false;
      state.micNotice = "Could not start microphone listener.";
    }

    renderHeaderControls();
    renderStatus();
  }

  function stopMicListening(updateUi = true) {
    state.micActive = false;
    if (state.recognition) {
      try {
        state.recognition.onend = null;
        state.recognition.stop();
      } catch (_) {
        // Ignore
      }
      state.recognition = null;
    }
    if (updateUi) {
      state.micNotice = "";
      state.tickerSource = state.captionsAvailable ? "synced" : "waiting";
      renderHeaderControls();
      renderStatus();
      renderBody();
    }
  }

  function toggleMic() {
    if (state.micActive) stopMicListening(true);
    else startMicListening();
  }

  /* -------------------- Video Navigation -------------------- */
  function handleVideoChange() {
    const newVideoId = getVideoIdFromUrl();
    if (newVideoId !== state.videoId) {
      state.videoId = newVideoId;
      state.captionsCues = [];
      state.captionsAvailable = false;
      state.captionsChecked = false;
      state.captionTrackLang = "";
      state.lastSyncedCueIdx = -1;
      state.lastSyncedTickAt = 0;
      state.lastDomCaptionText = "";
      state.detectedEntries = [];
      state.detectedMap.clear();
      state.attemptTimestamps.clear();
      state.lookupQueue = [];
      state.activeHighlightedKeys.clear();
      state.tickerText = "";
      state.tickerTranslation = "";
      state.lastTranslatedLine = "";
      state.tickerSource = state.micActive ? "mic" : "waiting";
      state.lookupError = "";
      state.detectedLang = state.settings.languageMode === "hi" ? "hi" : "en";

      if (newVideoId) requestSyncedCaptions(true);
    }

    updateVisibility();
    renderAll();
  }

  async function loadInitialState() {
    const stored = await chrome.storage.local.get([
      "settings",
      "savedTerms",
      "liveDictionary"
    ]);
    if (stored.settings) state.settings = { ...DEFAULT_SETTINGS, ...stored.settings };
    if (Array.isArray(stored.savedTerms)) {
      state.savedKeys = new Set(stored.savedTerms.map((k) => normKey(k)));
    }
    if (stored.liveDictionary && typeof stored.liveDictionary === "object") {
      state.liveCache = stored.liveDictionary;
    }
    if (state.settings.languageMode === "hi") state.detectedLang = "hi";
  }

  /* -------------------- Shadow DOM UI -------------------- */
  async function mountUI() {
    if (state.host && document.body.contains(state.host)) return;

    const host = document.createElement("div");
    host.id = "pod-help-extension-root";
    const shadow = host.attachShadow({ mode: "open" });

    let cssText = "";
    try {
      const cssRes = await fetch(chrome.runtime.getURL("content/overlay.css"));
      cssText = await cssRes.text();
    } catch (_) {
      cssText = "";
    }

    const style = document.createElement("style");
    style.textContent = cssText;
    shadow.appendChild(style);

    const logoUrl = chrome.runtime.getURL("icons/icon48.png");

    const root = document.createElement("div");
    root.className = "ph-root";
    root.innerHTML = `
      <div class="ph-panel" id="phPanel">
        <div class="ph-header" id="phHeader" title="Drag to reposition">
          <div class="ph-brand">
            <img class="ph-logo" src="${logoUrl}" alt="Pod Help" />
            <div class="ph-brand-text">
              <div class="ph-title" style="display:flex;align-items:center;gap:6px;">
                <span>Pod Help</span>
                <span class="ph-lang-badge" id="phLangBadge">AUTO · EN</span>
              </div>
              <div class="ph-status-row">
                <span class="ph-dot" id="phDot"></span>
                <span class="ph-status-text" id="phStatusText">Standby</span>
              </div>
            </div>
          </div>
          <div class="ph-header-actions">
            <button class="ph-icon-btn" id="phMicBtn" title="Listen via Microphone">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="22"/>
              </svg>
            </button>
            <button class="ph-icon-btn" id="phMinBtn" title="Minimize to pill">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
            <button class="ph-icon-btn" id="phCloseBtn" title="Hide panel">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="ph-ticker" id="phTicker">
          <div class="ph-ticker-label">
            <span id="phTickerSource">Live Listen</span>
            <button class="ph-ticker-cc-btn ph-hidden" id="phCcBtn">Turn on CC</button>
          </div>
          <div class="ph-ticker-text" id="phTickerText">
            <span class="ph-ticker-placeholder">Play an English or Hindi video — Pod Help auto-detects language & translates live.</span>
          </div>
          <div class="ph-ticker-trans ph-hidden" id="phTickerTrans"></div>
        </div>

        <form class="ph-lookup-bar" id="phLookupForm">
          <input class="ph-search" id="phLookupInput" type="text" placeholder="Type any English or Hindi word…" autocomplete="off" />
          <button class="ph-lookup-btn" type="submit">Define</button>
        </form>

        <div class="ph-tabs">
          <button class="ph-tab is-active" data-tab="live">
            Live <span class="ph-badge-count" id="phCountLive">0</span>
          </button>
          <button class="ph-tab" data-tab="saved">
            Saved <span class="ph-badge-count" id="phCountSaved">0</span>
          </button>
          <button class="ph-tab" data-tab="history">
            History <span class="ph-badge-count" id="phCountHistory">0</span>
          </button>
        </div>

        <div class="ph-subbar" id="phSubbar"></div>

        <div class="ph-body" id="phBody"></div>

        <div class="ph-footer">
          <span id="phFooterStats">EN & HI live translation</span>
          <button class="ph-footer-link" id="phOpenOptionsBtn">Open History →</button>
        </div>
      </div>

      <button class="ph-pill ph-hidden" id="phPill" title="Open Pod Help">
        <img src="${logoUrl}" alt="" />
        <span>Pod Help</span>
        <span class="ph-pill-count" id="phPillCount">0</span>
      </button>

      <div class="ph-toast ph-hidden" id="phToast">
        <div class="ph-toast-kicker">Live Meaning</div>
        <div class="ph-toast-term" id="phToastTerm"></div>
        <div class="ph-toast-meaning" id="phToastMeaning"></div>
      </div>
    `;

    shadow.appendChild(root);
    document.body.appendChild(host);

    state.host = host;
    state.shadow = shadow;
    state.els = {
      root,
      panel: shadow.getElementById("phPanel"),
      header: shadow.getElementById("phHeader"),
      langBadge: shadow.getElementById("phLangBadge"),
      dot: shadow.getElementById("phDot"),
      statusText: shadow.getElementById("phStatusText"),
      micBtn: shadow.getElementById("phMicBtn"),
      minBtn: shadow.getElementById("phMinBtn"),
      closeBtn: shadow.getElementById("phCloseBtn"),
      ticker: shadow.getElementById("phTicker"),
      tickerSource: shadow.getElementById("phTickerSource"),
      tickerText: shadow.getElementById("phTickerText"),
      tickerTrans: shadow.getElementById("phTickerTrans"),
      ccBtn: shadow.getElementById("phCcBtn"),
      lookupForm: shadow.getElementById("phLookupForm"),
      lookupInput: shadow.getElementById("phLookupInput"),
      countLive: shadow.getElementById("phCountLive"),
      countSaved: shadow.getElementById("phCountSaved"),
      countHistory: shadow.getElementById("phCountHistory"),
      subbar: shadow.getElementById("phSubbar"),
      body: shadow.getElementById("phBody"),
      footerStats: shadow.getElementById("phFooterStats"),
      openOptionsBtn: shadow.getElementById("phOpenOptionsBtn"),
      pill: shadow.getElementById("phPill"),
      pillCount: shadow.getElementById("phPillCount"),
      toast: shadow.getElementById("phToast"),
      toastTerm: shadow.getElementById("phToastTerm"),
      toastMeaning: shadow.getElementById("phToastMeaning")
    };

    bindUIEvents();
    makeDraggable(state.els.header, state.els.root);
    updateVisibility();
    renderAll();
  }

  function bindUIEvents() {
    state.els.micBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMic();
    });

    state.els.minBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      saveSettings({ panelCollapsed: true });
    });

    state.els.closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.manualShowOverride = false;
      stopMicListening(false);
      saveSettings({ enabled: false });
    });

    state.els.pill.addEventListener("click", () => {
      hideToast();
      saveSettings({ panelCollapsed: false });
    });

    state.els.toast.addEventListener("click", () => {
      hideToast();
      state.activeTab = "live";
      saveSettings({ panelCollapsed: false });
    });

    state.els.ccBtn.addEventListener("click", () => {
      window.postMessage(
        { source: "PODHELP_CONTENT", type: "PODHELP_TOGGLE_CC", enable: true },
        "*"
      );
    });

    state.els.lookupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = state.els.lookupInput.value.trim();
      if (!val) return;
      state.lookupError = "";
      state.activeTab = "live";
      switchTabHighlight();
      renderSubbar();
      const lang = /[\u0900-\u097F]/.test(val) ? "hi" : "en";
      enqueueWordLookup(val, lang, "", getCurrentTimeSec(), true);
      state.els.lookupInput.value = "";
    });

    state.els.lookupInput.addEventListener("keydown", (e) => e.stopPropagation());
    state.els.lookupInput.addEventListener("keyup", (e) => e.stopPropagation());

    state.els.openOptionsBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "PODHELP_OPEN_OPTIONS" });
    });

    state.shadow.querySelectorAll(".ph-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        switchTabHighlight();
        renderSubbar();
        renderBody();
      });
    });
  }

  function switchTabHighlight() {
    state.shadow.querySelectorAll(".ph-tab").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === state.activeTab);
    });
  }

  function makeDraggable(handle, container) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;

    handle.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true;
      const rect = container.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      container.style.right = "auto";
      container.style.left = `${rect.left}px`;
      container.style.top = `${rect.top}px`;
      e.preventDefault();
    });

    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const maxLeft = Math.max(8, window.innerWidth - container.offsetWidth - 8);
      const maxTop = Math.max(8, window.innerHeight - 64);
      container.style.left = `${Math.min(maxLeft, Math.max(8, startLeft + dx))}px`;
      container.style.top = `${Math.min(maxTop, Math.max(8, startTop + dy))}px`;
    });

    window.addEventListener("mouseup", () => {
      dragging = false;
    });
  }

  async function saveSettings(patch) {
    const prevLangMode = state.settings.languageMode;
    state.settings = { ...state.settings, ...patch };
    await chrome.storage.local.set({ settings: state.settings });

    if (patch.languageMode && patch.languageMode !== prevLangMode) {
      if (patch.languageMode === "hi") state.detectedLang = "hi";
      else if (patch.languageMode === "en") state.detectedLang = "en";
      if (isVideoPage()) requestSyncedCaptions(true);
      if (state.micActive) startMicListening();
    }

    if (patch.liveTranslate === false) {
      state.tickerTranslation = "";
      state.tickerTransLang = "";
    }

    updateVisibility();
    renderStatus();
    renderTicker();
    if (patch.languageMode || patch.sensitivity) renderSubbar();
  }

  async function toggleSaved(key) {
    if (state.savedKeys.has(key)) state.savedKeys.delete(key);
    else state.savedKeys.add(key);
    await chrome.storage.local.set({ savedTerms: Array.from(state.savedKeys) });
    renderCounts();
    renderBody();
  }

  function exportSavedJson() {
    const items = [];
    for (const key of state.savedKeys) {
      if (state.liveCache[key]) items.push(state.liveCache[key]);
    }
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), terms: items }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pod-help-saved-words.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function seekVideo(seconds) {
    window.postMessage(
      { source: "PODHELP_CONTENT", type: "PODHELP_SEEK_TO", seconds },
      "*"
    );
  }

  function showToast(entry) {
    if (!entry || !state.els.toast) return;
    const title = entry.translation
      ? `${entry.term} → ${entry.translation}`
      : entry.term;
    state.els.toastTerm.textContent = title;
    state.els.toastMeaning.textContent =
      entry.meaning.length > 105 ? entry.meaning.slice(0, 102) + "…" : entry.meaning;
    state.els.toast.classList.remove("ph-hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(hideToast, 5400);
  }

  function hideToast() {
    if (state.els.toast) state.els.toast.classList.add("ph-hidden");
  }

  /* -------------------- Rendering -------------------- */
  function updateVisibility() {
    if (!state.els.root) return;
    const show =
      (state.settings.enabled && (isVideoPage() || state.manualShowOverride)) ||
      state.manualShowOverride;
    state.els.root.classList.toggle("ph-hidden", !show);
    if (!show) return;

    const collapsed = Boolean(state.settings.panelCollapsed);
    state.els.panel.classList.toggle("ph-hidden", collapsed);
    state.els.pill.classList.toggle("ph-hidden", !collapsed);
  }

  function renderHeaderControls() {
    if (!state.els.micBtn) return;
    state.els.micBtn.classList.toggle("is-active", state.micActive);
  }

  function renderStatus() {
    if (!state.els.dot) return;
    state.els.dot.className = "ph-dot";

    const mode = state.settings.languageMode || "auto";
    const isHi = state.detectedLang === "hi";
    state.els.langBadge.classList.toggle("is-hi", isHi);
    state.els.langBadge.textContent =
      mode === "auto"
        ? `AUTO · ${isHi ? "हिन्दी" : "EN"}`
        : isHi
          ? "हिन्दी"
          : "EN";

    if (state.micActive) {
      state.els.dot.classList.add("is-mic");
      state.els.statusText.textContent = `Live · Mic (${isHi ? "हिन्दी" : "EN"})`;
    } else if (state.captionsAvailable && Date.now() - state.lastSyncedTickAt < 6000) {
      state.els.dot.classList.add("is-live");
      state.els.statusText.textContent = `Live · Synced (${state.detectedEntries.length} found)`;
    } else if (state.tickerSource === "dom") {
      state.els.dot.classList.add("is-live");
      state.els.statusText.textContent = `Live · Captions (${state.detectedEntries.length} found)`;
    } else if (state.captionsAvailable) {
      state.els.dot.classList.add("is-live");
      state.els.statusText.textContent = "Ready · Transcript synced (press play)";
    } else if (isVideoPage()) {
      state.els.dot.classList.add("is-waiting");
      state.els.statusText.textContent = "Turn on CC or click Mic to listen";
    } else {
      state.els.statusText.textContent = "Open any YouTube podcast video";
    }
  }

  function renderTicker() {
    if (!state.els.tickerText) return;
    state.els.ticker.classList.toggle("ph-hidden", !state.settings.highlightTicker);

    const labels = {
      synced: "Synced Transcript · Live",
      dom: "YouTube Captions · Live",
      mic: "Microphone · Live",
      waiting: "Live Listen"
    };
    state.els.tickerSource.textContent = labels[state.tickerSource] || "Live Listen";

    const showCcHelper =
      isVideoPage() &&
      !state.micActive &&
      state.tickerSource !== "dom" &&
      (!state.captionsAvailable || Date.now() - state.lastSyncedTickAt > 8000);
    state.els.ccBtn.classList.toggle("ph-hidden", !showCcHelper);

    if (!state.tickerText) {
      state.els.tickerText.innerHTML =
        '<span class="ph-ticker-placeholder">Play an English or Hindi video — Pod Help auto-detects language & translates live.</span>';
      state.els.tickerTrans.classList.add("ph-hidden");
      return;
    }

    // Highlight caught words inline (both English and Devanagari!)
    const parts = state.tickerText.split(/([\u0900-\u0963\u0971-\u097F]+|[A-Za-z][A-Za-z-]{1,28})/);
    const html = parts
      .map((part) => {
        if (!part) return "";
        const k = normKey(part);
        if (k && state.activeHighlightedKeys.has(k)) {
          return `<span class="ph-inline-term">${escapeHtml(part)}</span>`;
        }
        return escapeHtml(part);
      })
      .join("");
    state.els.tickerText.innerHTML = html;

    // Show live sentence translation directly underneath
    if (state.settings.liveTranslate && state.tickerTranslation) {
      const tag = state.tickerTransLang === "hi" ? "HI" : "EN";
      state.els.tickerTrans.innerHTML = `<span class="ph-ticker-trans-tag">${tag} Live</span>${escapeHtml(
        state.tickerTranslation
      )}`;
      state.els.tickerTrans.classList.remove("ph-hidden");
    } else {
      state.els.tickerTrans.classList.add("ph-hidden");
    }
  }

  function renderFetchingBar() {
    if (!state.els.body || state.activeTab !== "live") return;
    let bar = state.els.body.querySelector("#phFetchingBar");

    if (state.activeLookups > 0 && state.currentlyFetchingWord) {
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "phFetchingBar";
        bar.className = "ph-fetching";
        state.els.body.prepend(bar);
      }
      bar.innerHTML = `<span class="ph-spinner"></span><span>Fetching live meaning for <strong>${escapeHtml(
        state.currentlyFetchingWord
      )}</strong>…</span>`;
    } else if (bar) {
      bar.remove();
    }
  }

  function getRealCachedItems() {
    return Object.values(state.liveCache).filter((t) => t && t.meaning && !t.isLoanword);
  }

  function renderCounts() {
    if (!state.els.countLive) return;
    const historyCount = getRealCachedItems().length;
    state.els.countLive.textContent = String(state.detectedEntries.length);
    state.els.countSaved.textContent = String(state.savedKeys.size);
    state.els.countHistory.textContent = String(historyCount);
    state.els.pillCount.textContent = String(state.detectedEntries.length);
    state.els.footerStats.textContent =
      state.detectedLang === "hi"
        ? `${historyCount} words · actual Hindi only`
        : `${historyCount} words fetched live · EN/HI`;
  }

  function renderSubbar() {
    const subbar = state.els.subbar;
    if (!subbar) return;

    if (state.activeTab === "live") {
      subbar.innerHTML = `
        <select class="ph-select" id="phLangSelect" title="Caption language mode">
          <option value="auto" ${state.settings.languageMode === "auto" ? "selected" : ""}>Auto (EN/HI)</option>
          <option value="hi" ${state.settings.languageMode === "hi" ? "selected" : ""}>हिन्दी → EN</option>
          <option value="en" ${state.settings.languageMode === "en" ? "selected" : ""}>English</option>
        </select>
        <select class="ph-select" id="phSensSelect" style="flex:1;" title="Word detection sensitivity">
          <option value="strict" ${state.settings.sensitivity === "strict" ? "selected" : ""}>Strict</option>
          <option value="balanced" ${state.settings.sensitivity === "balanced" ? "selected" : ""}>Balanced</option>
          <option value="broad" ${state.settings.sensitivity === "broad" ? "selected" : ""}>Broad</option>
        </select>
        <button class="ph-mini-btn" id="phClearLiveBtn">Clear</button>
      `;
      subbar.querySelector("#phLangSelect")?.addEventListener("change", (e) => {
        saveSettings({ languageMode: e.target.value });
      });
      subbar.querySelector("#phSensSelect")?.addEventListener("change", (e) => {
        saveSettings({ sensitivity: e.target.value });
      });
      subbar.querySelector("#phClearLiveBtn")?.addEventListener("click", () => {
        state.detectedEntries = [];
        state.detectedMap.clear();
        state.attemptTimestamps.clear();
        state.lookupError = "";
        renderCounts();
        renderBody();
      });
      return;
    }

    if (state.activeTab === "saved") {
      subbar.innerHTML = `
        <button class="ph-mini-btn" id="phExportBtn" style="flex:1;">Export Saved Words (JSON)</button>
      `;
      subbar.querySelector("#phExportBtn")?.addEventListener("click", exportSavedJson);
      return;
    }

    subbar.innerHTML = `
      <input class="ph-search" id="phHistSearch" type="text" placeholder="Filter English or Hindi history…" value="${escapeHtml(
        state.historyQuery
      )}" />
    `;
    const input = subbar.querySelector("#phHistSearch");
    if (input) {
      input.addEventListener("keydown", (e) => e.stopPropagation());
      input.addEventListener("keyup", (e) => e.stopPropagation());
      input.addEventListener("input", (e) => {
        state.historyQuery = e.target.value;
        renderBody();
      });
    }
  }

  function createCard(entry, options = {}) {
    const key = entry.key || normKey(entry.term, entry.lang || "en");
    const isSaved = state.savedKeys.has(key);
    const isHi = entry.lang === "hi" || /[\u0900-\u097F]/.test(entry.term || "");
    const card = document.createElement("div");
    card.className = `ph-card${options.isNew ? " is-new" : ""}`;

    const timeHtml = Number.isFinite(options.timeSec)
      ? `<button class="ph-time-btn" data-seek="${options.timeSec}" title="Jump to ${formatTime(
          options.timeSec
        )}">${formatTime(options.timeSec)}</button>`
      : "";

    const rarityLabel =
      !isHi && Number.isFinite(entry.freq) && entry.freq <= 2
        ? "Very Rare"
        : !isHi && Number.isFinite(entry.freq) && entry.freq <= 10
          ? "Rare"
          : "";

    const translationHtml = entry.translation
      ? `<div class="ph-translation-pill">${isHi ? "EN" : "HI"} → ${escapeHtml(entry.translation)}</div>`
      : "";

    card.innerHTML = `
      <div class="ph-card-top">
        <div class="ph-term-wrap">
          <div class="ph-term">${escapeHtml(entry.term)}</div>
          ${entry.phonetic ? `<div class="ph-pronunciation">${escapeHtml(entry.phonetic)}</div>` : ""}
        </div>
        <div class="ph-card-actions">
          ${timeHtml}
          <button class="ph-save-btn ${isSaved ? "is-saved" : ""}" title="${
      isSaved ? "Remove bookmark" : "Save word"
    }">
            <svg viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
        </div>
      </div>
      ${translationHtml}
      <div class="ph-meaning">${escapeHtml(entry.meaning)}</div>
      ${entry.example ? `<div class="ph-example">“${escapeHtml(entry.example)}”</div>` : ""}
      <div class="ph-meta">
        <span class="ph-chip ph-chip-lang">${isHi ? "हिन्दी → EN" : "English"}</span>
        ${entry.partOfSpeech ? `<span class="ph-chip ph-chip-pos">${escapeHtml(entry.partOfSpeech)}</span>` : ""}
        <span class="ph-chip ph-chip-source">${escapeHtml(entry.source || "Live")}</span>
        ${rarityLabel ? `<span class="ph-chip ph-chip-rare">${rarityLabel}</span>` : ""}
      </div>
    `;

    card.querySelector(".ph-save-btn")?.addEventListener("click", () => toggleSaved(key));
    const seekBtn = card.querySelector("[data-seek]");
    if (seekBtn) {
      seekBtn.addEventListener("click", () => seekVideo(Number(seekBtn.dataset.seek)));
    }
    return card;
  }

  function renderBody() {
    const body = state.els.body;
    if (!body) return;
    body.innerHTML = "";

    if (state.micNotice) {
      const n = document.createElement("div");
      n.className = "ph-notice";
      n.textContent = state.micNotice;
      body.appendChild(n);
    }

    if (state.lookupError && state.activeTab === "live") {
      const n = document.createElement("div");
      n.className = "ph-notice";
      n.textContent = state.lookupError;
      body.appendChild(n);
    }

    if (state.activeTab === "live") {
      renderFetchingBar();

      if (state.detectedEntries.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ph-empty";
        empty.innerHTML = `
          <div class="ph-empty-icon">🎧</div>
          <div class="ph-empty-title">Auto-detecting English & हिन्दी</div>
          <div class="ph-empty-desc">
            Play any English or Hindi podcast with <strong>CC</strong> or <strong>Mic Listen</strong>. Main words & live sentence translations appear automatically here.
          </div>
          <div class="ph-cta-row">
            <button class="ph-cta-btn" id="phEmptyCcBtn">Turn on CC</button>
            <button class="ph-cta-btn" id="phEmptyMicBtn">Use Mic Listen</button>
          </div>
        `;
        empty.querySelector("#phEmptyCcBtn")?.addEventListener("click", () => {
          window.postMessage({ source: "PODHELP_CONTENT", type: "PODHELP_TOGGLE_CC", enable: true }, "*");
        });
        empty.querySelector("#phEmptyMicBtn")?.addEventListener("click", startMicListening);
        body.appendChild(empty);
        return;
      }

      for (const item of state.detectedEntries) {
        const data = state.liveCache[item.key];
        if (!data) continue;
        body.appendChild(createCard(data, { timeSec: item.timeSec, isNew: item.isNew }));
      }
      return;
    }

    if (state.activeTab === "saved") {
      const saved = [];
      for (const k of state.savedKeys) {
        if (state.liveCache[k]) saved.push(state.liveCache[k]);
      }
      saved.sort((a, b) => a.term.localeCompare(b.term));

      if (saved.length === 0) {
        body.innerHTML += `
          <div class="ph-empty">
            <div class="ph-empty-icon">🔖</div>
            <div class="ph-empty-title">No bookmarked words yet</div>
            <div class="ph-empty-desc">Bookmark any English or Hindi word to review it later.</div>
          </div>
        `;
        return;
      }

      for (const item of saved) body.appendChild(createCard(item));
      return;
    }

    const q = normKey(state.historyQuery);
    const items = getRealCachedItems()
      .filter((t) => {
        if (!q) return true;
        return `${t.term} ${t.translation || ""} ${t.meaning} ${t.partOfSpeech}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (b.lookedUpAt || 0) - (a.lookedUpAt || 0));

    if (items.length === 0) {
      body.innerHTML += `
        <div class="ph-empty">
          <div class="ph-empty-icon">🌐</div>
          <div class="ph-empty-title">No live lookups yet</div>
          <div class="ph-empty-desc">Every English or Hindi word fetched live is saved here automatically.</div>
        </div>
      `;
      return;
    }

    for (const item of items.slice(0, 80)) body.appendChild(createCard(item));
  }

  function renderAll() {
    if (!state.shadow) return;
    switchTabHighlight();
    renderHeaderControls();
    renderStatus();
    renderTicker();
    renderCounts();
    renderSubbar();
    renderBody();
  }

  /* -------------------- Event Listeners -------------------- */
  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data || event.data.source !== "PODHELP_BRIDGE") {
      return;
    }

    if (event.data.type === "PODHELP_CAPTIONS") {
      if (event.data.videoId !== getVideoIdFromUrl()) return;
      state.videoId = event.data.videoId;
      state.captionsCues = Array.isArray(event.data.cues) ? event.data.cues : [];
      state.captionsAvailable = state.captionsCues.length > 0;
      state.captionsChecked = true;
      state.captionTrackLang = String(event.data.languageCode || "").toLowerCase();
      state.lastSyncedCueIdx = -1;

      if (state.settings.languageMode === "auto") {
        if (state.captionTrackLang.startsWith("hi")) state.detectedLang = "hi";
        else if (state.captionTrackLang.startsWith("en")) state.detectedLang = "en";
      }

      if (state.captionsAvailable && !state.micActive) {
        state.tickerSource = "synced";
      }
      renderStatus();
      renderTicker();
      return;
    }

    if (event.data.type === "PODHELP_CAPTIONS_UNAVAILABLE") {
      if (event.data.videoId !== getVideoIdFromUrl()) return;
      state.captionsAvailable = false;
      state.captionsChecked = true;
      if (state.settings.autoEnableCC && !state.micActive) {
        window.postMessage(
          { source: "PODHELP_CONTENT", type: "PODHELP_TOGGLE_CC", enable: true },
          "*"
        );
      }
      renderStatus();
      renderTicker();
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;

    if (changes.settings?.newValue) {
      const prev = state.settings;
      state.settings = { ...DEFAULT_SETTINGS, ...changes.settings.newValue };
      if (!state.settings.enabled) {
        stopMicListening(false);
        state.manualShowOverride = false;
      }
      if (prev.languageMode !== state.settings.languageMode) {
        if (state.settings.languageMode === "hi") state.detectedLang = "hi";
        else if (state.settings.languageMode === "en") state.detectedLang = "en";
        if (isVideoPage()) requestSyncedCaptions(true);
      }
      if (prev.liveTranslate !== state.settings.liveTranslate && !state.settings.liveTranslate) {
        state.tickerTranslation = "";
      }
      updateVisibility();
      renderStatus();
      renderTicker();
      if (
        (prev.sensitivity !== state.settings.sensitivity ||
          prev.languageMode !== state.settings.languageMode) &&
        state.activeTab === "live"
      ) {
        renderSubbar();
      }
    }

    if (changes.savedTerms?.newValue) {
      state.savedKeys = new Set(changes.savedTerms.newValue.map((k) => normKey(k)));
      renderCounts();
    }

    if (changes.liveDictionary?.newValue) {
      state.liveCache = changes.liveDictionary.newValue;
      renderCounts();
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || !message.type) return false;

    if (message.type === "PODHELP_GET_STATUS") {
      sendResponse({
        isVideoPage: isVideoPage(),
        videoId: state.videoId,
        enabled: state.settings.enabled,
        micActive: state.micActive,
        detectedLang: state.detectedLang,
        captionsAvailable: state.captionsAvailable,
        tickerSource: state.tickerSource,
        detectedCount: state.detectedEntries.length,
        historyCount: getRealCachedItems().length,
        savedCount: state.savedKeys.size
      });
      return false;
    }

    if (message.type === "PODHELP_SHOW_PANEL") {
      state.manualShowOverride = true;
      if (message.tab) state.activeTab = message.tab;
      saveSettings({ enabled: true, panelCollapsed: false });
      renderAll();
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === "PODHELP_TOGGLE_MIC") {
      state.manualShowOverride = true;
      saveSettings({ enabled: true, panelCollapsed: false }).then(() => toggleMic());
      sendResponse({ ok: true, micActive: !state.micActive });
      return false;
    }

    return false;
  });

  window.addEventListener("yt-navigate-finish", () => {
    setTimeout(handleVideoChange, 300);
  });

  let lastHref = window.location.href;
  setInterval(() => {
    if (window.location.href !== lastHref) {
      lastHref = window.location.href;
      setTimeout(handleVideoChange, 400);
    }
  }, 1000);

  async function init() {
    await loadInitialState();
    await mountUI();
    state.videoId = getVideoIdFromUrl();
    startDomCaptionObserver();
    startSyncedTickerLoop();
    if (isVideoPage()) {
      setTimeout(() => requestSyncedCaptions(false), 900);
    }
  }

  init();
})();
