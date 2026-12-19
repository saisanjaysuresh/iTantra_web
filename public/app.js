/* ============================================
   iTantra — Single-Page Interactive Preview & APK Config
   ============================================ */

// APK download hosted via GitHub Releases (609 MB exceeds GitHub's 100 MB git push limit).
// Upload iTantra-v1.1.0.apk to a GitHub Release tagged "v1.1.0" on saisanjaysuresh/iTantra_web.
const APK_CONFIG = {
  downloadUrl: "https://github.com/saisanjaysuresh/iTantra_web/releases/download/v1.1.0/iTantra-v1.1.0.apk",
  fileName: "iTantra-v1.1.0.apk",
  version: "v1.1.0",
  size: "609 MB",
  minAndroid: "Android APK",
};

const SAMPLE_MESSAGES = [
  { sender: "You", lang: "Telugu", code: "te", text: "నమస్కారం, నేను సురక్షితంగా ఉన్నాను.", cls: "tx-sender--teal" },
  { sender: "You", lang: "Hindi", code: "hi", text: "हम मुख्य गेट के पास पहुँच गए हैं।", cls: "tx-sender--teal" },
  { sender: "You", lang: "Telugu", code: "te", text: "దయచేసి సిగ్నల్ కోసం వేచి ఉండండి.", cls: "tx-sender--teal" },
  { sender: "You", lang: "English", code: "en", text: "Message received clearly offline.", cls: "tx-sender--teal" },
];

const INITIAL_TRANSCRIPT = [
  { sender: "Dhanush", lang: "English", code: "en", text: "Hello everyone! Connected offline.", status: "ACK · TTS done", cls: "tx-sender--blue", active: false },
  { sender: "Laksh", lang: "Telugu", code: "te", text: "సరే, స్పష్టంగా వినిపిస్తోంది!", status: "ACK · TTS done", cls: "tx-sender--amber", active: false },
];

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);

let toastTimer = null;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 4200);
}

// ---------- APK Download Wiring ----------
const apkMetaLine = $("apkMetaLine");
if (APK_CONFIG.downloadUrl) {
  apkMetaLine.textContent = `Start communicating offline, today. · ${APK_CONFIG.minAndroid} · ${APK_CONFIG.version} · ${APK_CONFIG.size}`;
}

document.querySelectorAll(".js-download-trigger").forEach((el) => {
  if (APK_CONFIG.downloadUrl && el.tagName === "A") {
    el.setAttribute("href", APK_CONFIG.downloadUrl);
    el.setAttribute("download", APK_CONFIG.fileName || "iTantra.apk");
    el.setAttribute("rel", "noopener noreferrer");
    return;
  }
  el.addEventListener("click", (e) => {
    if (el.id === "primaryDownloadBtn") {
      e.preventDefault();
    }
    showToast("APK link is not set yet. Update APK_CONFIG.downloadUrl in public/app.js.");
  });
});

// ---------- Mobile Nav ----------
const menuBtn = $("menuBtn");
const mobileMenu = $("mobileMenu");
menuBtn.addEventListener("click", () => {
  const open = mobileMenu.hidden;
  mobileMenu.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
});
mobileMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mobileMenu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

// ---------- Simulator State ----------
let currentScreen = "talk";
let currentMode = "walkie";
let currentTransport = "Wi-Fi Direct";
let isRecording = false;
let isBusy = false;
let floorLockedByOther = false;
let sampleIndex = 0;
let lockTimer = null;
let connectedCount = 3;

const simTranscript = $("simTranscript");
const simPttRing = $("simPttRing");
const simPttBtn = $("simPttBtn");
const simPttTitle = $("simPttTitle");
const simPttSub = $("simPttSub");
const simWaveL = $("simWaveL");
const simWaveR = $("simWaveR");
const simFloorBanner = $("simFloorBanner");
const simFloorText = $("simFloorText");
const peerYou = $("peerYou");
const peerYouBadge = $("peerYouBadge");
const peerLaksh = $("peerLaksh");
const simSosBanner = $("simSosBanner");
const simFooterStatus = $("simFooterStatus");
const pairPrompt = $("pairPrompt");

function renderTranscript(items) {
  simTranscript.innerHTML = "";
  items.forEach((item) => {
    const line = document.createElement("div");
    line.className = "tx-line" + (item.active ? " tx-line--active" : "");

    const meta = document.createElement("div");
    meta.className = "tx-meta";

    const sender = document.createElement("span");
    sender.className = `tx-sender ${item.cls}`;
    sender.textContent = `${item.sender} · ${item.lang}`;

    const status = document.createElement("span");
    status.className = "tx-status" + (item.ttsLive ? " tx-status--tts" : "");
    status.textContent = item.status;

    const text = document.createElement("span");
    text.className = "tx-text";
    text.lang = item.code || "en";
    text.textContent = item.text;

    meta.append(sender, status);
    line.append(meta, text);
    simTranscript.appendChild(line);
  });
  simTranscript.scrollTop = simTranscript.scrollHeight;
}

let transcript = INITIAL_TRANSCRIPT.map((m) => ({ ...m }));
renderTranscript(transcript);

function updateFooter() {
  simFooterStatus.innerHTML = `<span class="status-dot status-dot--live"></span>Connected · ${connectedCount} Peers`;
}

// ---------- Screen Switch ----------
function setScreen(screen) {
  currentScreen = screen;
  $("viewTalk").hidden = screen !== "talk";
  $("viewDiscover").hidden = screen !== "discover";
  $("btnScreenTalk").classList.toggle("active", screen === "talk");
  $("btnScreenDiscover").classList.toggle("active", screen === "discover");
}
$("btnScreenTalk").addEventListener("click", () => setScreen("talk"));
$("btnScreenDiscover").addEventListener("click", () => setScreen("discover"));

// ---------- Transport Switch ----------
function setTransport(transport) {
  currentTransport = transport;
  const isWifi = transport === "Wi-Fi Direct";
  $("btnWifi").classList.toggle("active", isWifi);
  $("btnBt").classList.toggle("active", !isWifi);
  $("simIconWifi").classList.toggle("mini-icon--active", isWifi);
  $("simIconBt").classList.toggle("mini-icon--active", !isWifi);
  $("simTransportLabel").textContent = transport;

  const sigBars = $("simSigBars");
  const sigBadge = $("simSigBadge");
  const sigText = $("simSigText");
  if (isWifi) {
    sigBars.className = "sig-bars sig-bars--4";
    sigText.textContent = "Est. 92%";
    sigBadge.textContent = "Strong";
    sigBadge.className = "badge-green";
  } else {
    sigBars.className = "sig-bars sig-bars--3";
    sigText.textContent = "Est. 78%";
    sigBadge.textContent = "Good";
    sigBadge.className = "badge-amber";
  }
}
$("btnWifi").addEventListener("click", () => setTransport("Wi-Fi Direct"));
$("btnBt").addEventListener("click", () => setTransport("Bluetooth"));

// ---------- Mode Switch ----------
function setMode(mode) {
  currentMode = mode;
  $("modeWalkie").classList.toggle("active", mode === "walkie");
  $("modeDuplex").classList.toggle("active", mode === "duplex");
  if (!floorLockedByOther) {
    simFloorBanner.classList.remove("is-locked");
    simFloorText.textContent =
      mode === "walkie"
        ? "Walkie-Talkie · Only one speaker holds the floor"
        : "Full-Duplex Phone · Two-way conversation mode";
  }
  if (!isRecording && !isBusy && !floorLockedByOther) {
    simPttTitle.textContent = mode === "walkie" ? "PUSH TO TALK" : "TWO-WAY MIC";
    simPttSub.textContent = mode === "walkie" ? "Hold to speak" : "Hold to preview";
  }
}
$("modeWalkie").addEventListener("click", () => setMode("walkie"));
$("modeDuplex").addEventListener("click", () => setMode("duplex"));

// ---------- PTT Hold Simulation ----------
function setWaveActive(active) {
  simWaveL.classList.toggle("is-active", active);
  simWaveR.classList.toggle("is-active", active);
}

function startTalking(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (isRecording || isBusy || floorLockedByOther || currentScreen !== "talk") return;
  isRecording = true;
  simPttRing.classList.add("is-recording");
  setWaveActive(true);
  peerYou.classList.add("peer--speaking");
  peerYouBadge.textContent = "Speaking";
  simPttTitle.textContent = "RELEASE TO SEND";
  simPttSub.textContent = "Recording locally...";
}

function stopTalking() {
  if (!isRecording) return;
  isRecording = false;
  isBusy = true;
  simPttRing.classList.remove("is-recording");
  setWaveActive(false);

  const sample = SAMPLE_MESSAGES[sampleIndex % SAMPLE_MESSAGES.length];
  sampleIndex += 1;

  simPttTitle.textContent = "TRANSCRIBING";
  simPttSub.textContent = "On-device STT...";
  peerYouBadge.textContent = "STT";

  const entry = {
    sender: sample.sender,
    lang: sample.lang,
    code: sample.code,
    text: "Listening to recognized text...",
    status: "Transcribing",
    cls: sample.cls,
    active: true,
    ttsLive: false,
  };
  transcript.forEach((m) => { m.active = false; });
  transcript.push(entry);
  renderTranscript(transcript);

  setTimeout(() => {
    entry.text = sample.text;
    entry.status = "Sending packet...";
    simPttTitle.textContent = "SENDING";
    simPttSub.textContent = currentTransport;
    renderTranscript(transcript);
  }, 550);

  setTimeout(() => {
    entry.status = "ACK · TTS playing";
    entry.ttsLive = true;
    simPttTitle.textContent = "DELIVERED";
    simPttSub.textContent = "Local TTS playing";
    peerYouBadge.textContent = "Ready";
    peerYou.classList.remove("peer--speaking");
    renderTranscript(transcript);
  }, 1150);

  setTimeout(() => {
    entry.status = "ACK · TTS done";
    entry.ttsLive = false;
    entry.active = false;
    isBusy = false;
    if (!floorLockedByOther) {
      simPttTitle.textContent = currentMode === "walkie" ? "PUSH TO TALK" : "TWO-WAY MIC";
      simPttSub.textContent = currentMode === "walkie" ? "Hold to speak" : "Hold to preview";
    }
    renderTranscript(transcript);
  }, 2400);
}

simPttBtn.addEventListener("pointerdown", startTalking);
window.addEventListener("pointerup", stopTalking);
simPttBtn.addEventListener("pointercancel", stopTalking);
simPttBtn.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "Enter") startTalking(e);
});
simPttBtn.addEventListener("keyup", (e) => {
  if (e.code === "Space" || e.code === "Enter") stopTalking();
});

// ---------- Simulate Floor Lock ----------
$("btnSimulateLock").addEventListener("click", () => {
  setScreen("talk");
  setMode("walkie");
  if (isRecording) stopTalking();
  clearTimeout(lockTimer);

  floorLockedByOther = true;
  simPttBtn.disabled = true;
  simPttRing.classList.add("is-locked");
  peerLaksh.classList.add("peer--speaking");
  simFloorBanner.classList.add("is-locked");
  simFloorText.textContent = "Floor held by Laksh · PTT temporarily locked";
  simPttTitle.textContent = "FLOOR LOCKED";
  simPttSub.textContent = "Wait for turn...";

  lockTimer = setTimeout(() => {
    floorLockedByOther = false;
    simPttBtn.disabled = false;
    simPttRing.classList.remove("is-locked");
    peerLaksh.classList.remove("peer--speaking");
    simFloorBanner.classList.remove("is-locked");
    simFloorText.textContent = "Floor released · Walkie-Talkie ready";
    simPttTitle.textContent = "PUSH TO TALK";
    simPttSub.textContent = "Hold to speak";
  }, 3600);
});

// ---------- SOS Emergency Alert ----------
function triggerSos() {
  simSosBanner.hidden = false;
}
$("btnSimulateSos").addEventListener("click", triggerSos);
$("phoneSosBtn").addEventListener("click", triggerSos);
$("btnDismissSos").addEventListener("click", () => {
  simSosBanner.hidden = true;
});

// ---------- Radial Discovery Pairing ----------
let activeNode = null;
document.querySelectorAll(".radar-node").forEach((node) => {
  node.addEventListener("click", () => {
    const stateEl = node.querySelector(".node-state");
    if (stateEl.textContent === "Connected") {
      showToast(`${node.dataset.device} is already connected.`);
      return;
    }
    activeNode = node;
    stateEl.textContent = "Request sent";
    $("pairPromptTitle").textContent = `Pairing with ${node.dataset.device}`;
    $("pairPromptDesc").textContent = "Preview incoming request: accept or reject connection.";
    pairPrompt.hidden = false;
  });
});

$("btnPairAccept").addEventListener("click", () => {
  if (!activeNode) return;
  const dot = activeNode.querySelector(".radar-node__dot");
  dot.className = "radar-node__dot radar-node__dot--connected";
  activeNode.querySelector(".node-state").textContent = "Connected";
  connectedCount = Math.min(connectedCount + 1, 5);
  updateFooter();
  pairPrompt.hidden = true;
  showToast(`${activeNode.dataset.device} accepted — connected over ${currentTransport}.`);
  activeNode = null;
});

$("btnPairReject").addEventListener("click", () => {
  if (!activeNode) return;
  activeNode.querySelector(".node-state").textContent = "Rejected";
  pairPrompt.hidden = true;
  showToast(`${activeNode.dataset.device} rejected the pairing request.`);
  activeNode = null;
});

// ---------- Reset Demo ----------
$("btnResetSim").addEventListener("click", () => {
  clearTimeout(lockTimer);
  floorLockedByOther = false;
  isRecording = false;
  isBusy = false;
  connectedCount = 3;
  simPttBtn.disabled = false;
  simPttRing.classList.remove("is-recording", "is-locked");
  setWaveActive(false);
  peerYou.classList.remove("peer--speaking");
  peerLaksh.classList.remove("peer--speaking");
  peerYouBadge.textContent = "Ready";
  simSosBanner.hidden = true;
  pairPrompt.hidden = true;
  setTransport("Wi-Fi Direct");
  setMode("walkie");
  setScreen("talk");
  transcript = INITIAL_TRANSCRIPT.map((m) => ({ ...m }));
  renderTranscript(transcript);
  updateFooter();
  const n1 = document.querySelector(".radar-node--1");
  n1.querySelector(".node-state").textContent = "Available";
  n1.querySelector(".radar-node__dot").className = "radar-node__dot";
  const n3 = document.querySelector(".radar-node--3");
  n3.querySelector(".node-state").textContent = "Weak est.";
  n3.querySelector(".radar-node__dot").className = "radar-node__dot radar-node__dot--amber";
});

// ---------- Scroll-Driven 3D Hero Phone (Zoom In -> Inner Scroll -> Zoom Out) ----------
const heroScrollStage = $("heroScrollStage");
const heroContent = $("heroContent");
const phoneAnchor = $("phoneAnchor");
const heroPhone3d = $("heroPhone3d");
const heroScreenTrack = $("heroScreenTrack");
const heroHalo = $("heroHalo");

const MAX_INNER_SCROLL = 1112; // 2 panels * 556px panel height
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let targetProgress = 0;
let currentProgress = 0;
let mouseTiltX = 0;
let mouseTiltY = 0;
let targetMouseX = 0;
let targetMouseY = 0;
let rafId = null;

function computeTargetProgress() {
  const rect = heroScrollStage.getBoundingClientRect();
  const scrollable = Math.max(1, heroScrollStage.offsetHeight - window.innerHeight);
  targetProgress = clamp(-rect.top / scrollable, 0, 1);
}

function getZoomScale(anchorRect) {
  const availH = (window.innerHeight - 108) / anchorRect.height;
  const availW = (window.innerWidth - 36) / anchorRect.width;
  return clamp(Math.min(availH, availW), 0.72, 1.22);
}

function applyScrollFrame() {
  const p = currentProgress;

  // Phase curves: zoom in (0 -> 0.24), scroll inside phone (0.22 -> 0.80), zoom out (0.78 -> 1.0)
  const zoomIn = easeInOut(clamp(p / 0.24, 0, 1));
  const zoomOut = easeInOut(clamp((p - 0.78) / 0.22, 0, 1));
  const zoomFactor = zoomIn * (1 - zoomOut);
  const innerT = clamp((p - 0.22) / 0.58, 0, 1);

  const aRect = phoneAnchor.getBoundingClientRect();
  const anchorCX = aRect.left + aRect.width / 2;
  const anchorCY = aRect.top + aRect.height / 2;
  const viewCX = window.innerWidth / 2;
  const viewCY = window.innerHeight / 2 + 12;

  const dx = (viewCX - anchorCX) * zoomFactor;
  const dy = (viewCY - anchorCY) * zoomFactor;

  const targetScale = getZoomScale(aRect);
  const mobileBase = window.innerWidth <= 980 ? clamp((window.innerHeight * 0.42) / aRect.height, 0.55, 0.9) : 1;
  const scale = mobileBase + (targetScale - mobileBase) * zoomFactor;

  // Dynamic 3D rotation: angled at rest -> straight forward while zoomed -> subtle parallax during inner scroll
  const tiltWeight = clamp(1 - p / 0.14, 0, 1);
  const swayY = prefersReducedMotion ? 0 : Math.sin(innerT * Math.PI * 2) * 7 * zoomFactor;
  const restRotY = -20 + 4 * zoomOut;
  const restRotX = 6 - 1 * zoomOut;
  const rotY = restRotY * (1 - zoomFactor) + swayY + mouseTiltY * tiltWeight;
  const rotX = restRotX * (1 - zoomFactor) + mouseTiltX * tiltWeight;
  const tz = prefersReducedMotion ? 0 : 120 * zoomFactor;

  heroPhone3d.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

  // Scroll the screen inside the 3D phone down & back up seamlessly with page scroll
  const innerY = -innerT * MAX_INNER_SCROLL;
  heroScreenTrack.style.transform = `translate3d(0, ${innerY.toFixed(1)}px, 0)`;

  // Fade & slide hero copy out of the way when phone zooms into the center (reverses on scroll up!)
  const copyFade = clamp(1 - zoomIn * 1.25 + zoomOut * 0.0, 0, 1);
  const isDesktop = window.innerWidth > 980;
  heroContent.style.opacity = copyFade.toFixed(3);
  heroContent.style.transform = isDesktop
    ? `translate3d(${(-48 * zoomIn).toFixed(1)}px, 0, 0)`
    : `translate3d(0, ${(-32 * zoomIn).toFixed(1)}px, 0)`;
  heroContent.style.pointerEvents = copyFade < 0.2 ? "none" : "auto";

  // Subtle glow intensifies while zoomed in
  heroHalo.style.opacity = (0.75 + 0.35 * zoomFactor).toFixed(2);
  heroHalo.style.transform = `translate(-50%, -50%) scale(${(1 + 0.28 * zoomFactor).toFixed(2)})`;
}

function tick() {
  const dp = targetProgress - currentProgress;
  const dmx = targetMouseX - mouseTiltX;
  const dmy = targetMouseY - mouseTiltY;

  currentProgress += Math.abs(dp) < 0.0005 ? dp : dp * 0.14;
  mouseTiltX += Math.abs(dmx) < 0.02 ? dmx : dmx * 0.12;
  mouseTiltY += Math.abs(dmy) < 0.02 ? dmy : dmy * 0.12;

  applyScrollFrame();

  if (Math.abs(targetProgress - currentProgress) > 0.0005 || Math.abs(targetMouseX - mouseTiltX) > 0.02 || Math.abs(targetMouseY - mouseTiltY) > 0.02) {
    rafId = requestAnimationFrame(tick);
  } else {
    rafId = null;
  }
}

function requestTick() {
  if (rafId === null) {
    rafId = requestAnimationFrame(tick);
  }
}

window.addEventListener("scroll", () => {
  computeTargetProgress();
  requestTick();
}, { passive: true });

window.addEventListener("resize", () => {
  computeTargetProgress();
  requestTick();
}, { passive: true });

// Subtle desktop 3D mouse tilt when resting at the top
window.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || prefersReducedMotion || targetProgress > 0.12) {
    if (targetMouseX !== 0 || targetMouseY !== 0) {
      targetMouseX = 0;
      targetMouseY = 0;
      requestTick();
    }
    return;
  }
  const nx = e.clientX / window.innerWidth - 0.5;
  const ny = e.clientY / window.innerHeight - 0.5;
  targetMouseY = nx * 16;
  targetMouseX = -ny * 10;
  requestTick();
}, { passive: true });

// Initial frame render on load
computeTargetProgress();
currentProgress = targetProgress;
applyScrollFrame();

// ---------- Interactive Spotlight Glow on Bento Feature Cards ----------
document.querySelectorAll(".bento-card").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(0)}px`);
    card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(0)}px`);
  });
});


