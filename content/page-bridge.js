(function () {
  "use strict";

  if (window.__podHelpBridgeInstalled) return;
  window.__podHelpBridgeInstalled = true;

  let lastVideoId = null;
  let fetchInFlightId = null;
  let preferredLanguageMode = "auto"; // "auto" | "en" | "hi"

  function getVideoId() {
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

  function getPlayer() {
    return document.getElementById("movie_player");
  }

  function getPlayerResponse() {
    try {
      const player = getPlayer();
      if (player && typeof player.getPlayerResponse === "function") {
        const resp = player.getPlayerResponse();
        if (resp && resp.videoDetails) return resp;
      }
    } catch (_) {
      // Fallback
    }

    if (window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.videoDetails) {
      return window.ytInitialPlayerResponse;
    }

    return null;
  }

  function getActiveCaptionTrackCode() {
    try {
      const player = getPlayer();
      if (player && typeof player.getOption === "function") {
        const active = player.getOption("captions", "track");
        if (active && typeof active.languageCode === "string") {
          return active.languageCode;
        }
      }
    } catch (_) {
      // Ignore
    }
    return "";
  }

  function pickBestTrack(tracks, mode = "auto") {
    if (!Array.isArray(tracks) || tracks.length === 0) return null;

    const isLang = (t, prefix) =>
      typeof t.languageCode === "string" &&
      (t.languageCode === prefix || t.languageCode.startsWith(prefix + "-"));

    // Explicit Hindi preference
    if (mode === "hi") {
      const manualHi = tracks.find((t) => isLang(t, "hi") && t.kind !== "asr");
      if (manualHi) return manualHi;
      const autoHi = tracks.find((t) => isLang(t, "hi"));
      if (autoHi) return autoHi;
    }

    // Explicit English preference
    if (mode === "en") {
      const manualEn = tracks.find((t) => isLang(t, "en") && t.kind !== "asr");
      if (manualEn) return manualEn;
      const autoEn = tracks.find((t) => isLang(t, "en"));
      if (autoEn) return autoEn;
    }

    // Auto mode: respect the track currently selected in YouTube player first!
    const activeCode = getActiveCaptionTrackCode();
    if (activeCode) {
      const matchActive = tracks.find((t) => t.languageCode === activeCode);
      if (matchActive) return matchActive;
    }

    // Prefer manual Hindi or English (native podcast language), then auto Hindi/English
    const manualHi = tracks.find((t) => isLang(t, "hi") && t.kind !== "asr");
    const manualEn = tracks.find((t) => isLang(t, "en") && t.kind !== "asr");
    if (manualHi && !manualEn) return manualHi;
    if (manualEn && !manualHi) return manualEn;

    // If audio track default language hints at Hindi, prefer Hindi
    const autoHi = tracks.find((t) => isLang(t, "hi"));
    const autoEn = tracks.find((t) => isLang(t, "en"));
    if (autoHi && !autoEn) return autoHi;
    if (autoEn && !autoHi) return autoEn;

    // Check first track's order (YouTube often puts original spoken language first)
    const first = tracks[0];
    if (isLang(first, "hi")) return autoHi || manualHi || first;
    if (isLang(first, "en")) return manualEn || autoEn || first;

    return manualEn || manualHi || autoEn || autoHi || first;
  }

  function decodeEntities(str) {
    const el = document.createElement("textarea");
    el.innerHTML = str;
    return el.value;
  }

  function parseJson3(data) {
    const cues = [];
    const events = data && Array.isArray(data.events) ? data.events : [];

    for (const ev of events) {
      if (!ev || !Array.isArray(ev.segs)) continue;
      const text = ev.segs
        .map((s) => (s && typeof s.utf8 === "string" ? s.utf8 : ""))
        .join("")
        .replace(/\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!text) continue;
      const startMs = Number(ev.tStartMs) || 0;
      const durationMs = Number(ev.dDurationMs) || 3500;
      cues.push({
        startMs,
        endMs: startMs + Math.max(durationMs, 800),
        text
      });
    }

    return cues;
  }

  function parseXmlCaptions(xmlText) {
    const cues = [];
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(xmlText, "text/xml");

      const textNodes = doc.querySelectorAll("text");
      if (textNodes.length > 0) {
        textNodes.forEach((node) => {
          const text = decodeEntities(node.textContent || "")
            .replace(/\n+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (!text) return;
          const startMs = (parseFloat(node.getAttribute("start")) || 0) * 1000;
          const durMs = (parseFloat(node.getAttribute("dur")) || 3.5) * 1000;
          cues.push({ startMs, endMs: startMs + Math.max(durMs, 800), text });
        });
        return cues;
      }

      const pNodes = doc.querySelectorAll("p");
      pNodes.forEach((node) => {
        const text = decodeEntities(node.textContent || "")
          .replace(/\n+/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (!text) return;
        const startMs = parseFloat(node.getAttribute("t")) || 0;
        const durMs = parseFloat(node.getAttribute("d")) || 3500;
        cues.push({ startMs, endMs: startMs + Math.max(durMs, 800), text });
      });
    } catch (_) {
      // Ignore XML parse failure
    }
    return cues;
  }

  async function tryFetchTrack(baseUrl) {
    try {
      const jsonUrl = new URL(baseUrl);
      jsonUrl.searchParams.set("fmt", "json3");
      const res = await fetch(jsonUrl.toString(), { credentials: "include" });
      if (res.ok) {
        const text = await res.text();
        if (text && text.trim().startsWith("{")) {
          const cues = parseJson3(JSON.parse(text));
          if (cues.length > 0) return cues;
        }
      }
    } catch (_) {
      // Fallback
    }

    try {
      const res = await fetch(baseUrl, { credentials: "include" });
      if (res.ok) {
        const text = await res.text();
        if (text && text.trim()) {
          if (text.trim().startsWith("{")) {
            const cues = parseJson3(JSON.parse(text));
            if (cues.length > 0) return cues;
          } else {
            const cues = parseXmlCaptions(text);
            if (cues.length > 0) return cues;
          }
        }
      }
    } catch (_) {
      // Ignore
    }

    return [];
  }

  function postToContent(payload) {
    window.postMessage({ source: "PODHELP_BRIDGE", ...payload }, "*");
  }

  async function fetchCaptionsForCurrentVideo(force = false) {
    const videoId = getVideoId();
    if (!videoId) {
      lastVideoId = null;
      return;
    }

    if (!force && videoId === lastVideoId) return;
    if (fetchInFlightId === videoId) return;

    fetchInFlightId = videoId;

    let playerResponse = getPlayerResponse();
    let attempts = 0;
    while (
      (!playerResponse ||
        (playerResponse.videoDetails && playerResponse.videoDetails.videoId !== videoId)) &&
      attempts < 12
    ) {
      await new Promise((r) => setTimeout(r, 350));
      playerResponse = getPlayerResponse();
      attempts += 1;
    }

    if (videoId !== getVideoId()) {
      fetchInFlightId = null;
      return;
    }

    const tracks =
      playerResponse &&
      playerResponse.captions &&
      playerResponse.captions.playerCaptionsTracklistRenderer &&
      playerResponse.captions.playerCaptionsTracklistRenderer.captionTracks;

    const bestTrack = pickBestTrack(tracks, preferredLanguageMode);
    if (!bestTrack || !bestTrack.baseUrl) {
      lastVideoId = videoId;
      fetchInFlightId = null;
      postToContent({
        type: "PODHELP_CAPTIONS_UNAVAILABLE",
        videoId,
        reason: "no_tracks"
      });
      return;
    }

    const cues = await tryFetchTrack(bestTrack.baseUrl);
    lastVideoId = videoId;
    fetchInFlightId = null;

    if (cues.length === 0) {
      postToContent({
        type: "PODHELP_CAPTIONS_UNAVAILABLE",
        videoId,
        reason: "fetch_failed"
      });
      return;
    }

    const langCode = String(bestTrack.languageCode || "en").toLowerCase();
    postToContent({
      type: "PODHELP_CAPTIONS",
      videoId,
      title: playerResponse.videoDetails?.title || document.title,
      languageCode: langCode,
      isAuto: bestTrack.kind === "asr",
      cues
    });
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data || event.data.source !== "PODHELP_CONTENT") {
      return;
    }

    if (event.data.type === "PODHELP_REQUEST_CAPTIONS") {
      if (event.data.languageMode) preferredLanguageMode = event.data.languageMode;
      fetchCaptionsForCurrentVideo(Boolean(event.data.force));
      return;
    }

    if (event.data.type === "PODHELP_SEEK_TO") {
      const seconds = Number(event.data.seconds);
      if (Number.isFinite(seconds) && seconds >= 0) {
        const player = getPlayer();
        if (player && typeof player.seekTo === "function") {
          player.seekTo(seconds, true);
        } else {
          const video = document.querySelector("video");
          if (video) video.currentTime = seconds;
        }
      }
      return;
    }

    if (event.data.type === "PODHELP_TOGGLE_CC") {
      const ccButton = document.querySelector(".ytp-subtitles-button");
      if (ccButton) {
        const isPressed = ccButton.getAttribute("aria-pressed") === "true";
        if (event.data.enable === true && !isPressed) ccButton.click();
        else if (event.data.enable === false && isPressed) ccButton.click();
        else if (event.data.enable === undefined) ccButton.click();
      }
    }
  });

  window.addEventListener("yt-navigate-finish", () => {
    setTimeout(() => fetchCaptionsForCurrentVideo(true), 600);
  });

  window.addEventListener("yt-player-updated", () => {
    setTimeout(() => fetchCaptionsForCurrentVideo(false), 600);
  });

  setTimeout(() => fetchCaptionsForCurrentVideo(false), 1000);
})();
