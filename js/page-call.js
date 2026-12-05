import { CALL_SIGNS } from "./config.js";
import { getSaathiSvg } from "./mascot.js";
import { initSharedChrome, showToast, activateFocusTrap } from "./ui.js";
import { speakText, stopSpeaking, startVoiceInput } from "./speech.js";
import { checkScam } from "./api.js";
import { renderResultPanel, getMeterColorForScore } from "./result-view.js";

initSharedChrome("call");

const SAY_LINES = [
  "I will call the official number myself.",
  "I do not share OTP, PIN, or passwords.",
  "I am ending this call now.",
];

const selectedIds = new Set();
let alertShownOnce = false;
let currentScore = 0;
let displayedScore = 0;
let scoreAnimFrame = null;

const listEl = document.getElementById("call-signs-list");
const scoreEl = document.getElementById("call-score-val");
const bandEl = document.getElementById("call-band-label");
const fillEl = document.getElementById("call-meter-fill");
const trackEl = document.getElementById("call-meter-track");
const alertModal = document.getElementById("call-fullscreen-alert");
const forceAlertBtn = document.getElementById("call-force-alert-btn");
const alertOwlMount = document.getElementById("alert-owl-mount");

if (alertOwlMount) {
  alertOwlMount.innerHTML = getSaathiSvg("alert", 88, "Saathi alert warning face");
}

let releaseAlertTrap = null;

function dismissAlert() {
  if (!alertModal) return;
  alertModal.hidden = true;
  stopSpeaking();
  if (releaseAlertTrap) {
    releaseAlertTrap();
    releaseAlertTrap = null;
  }
}

function showFullscreenAlert() {
  if (!alertModal) return;
  alertModal.hidden = false;
  if (navigator.vibrate) {
    try {
      navigator.vibrate([200, 100, 200]);
    } catch {
      // ignore
    }
  }
  if (releaseAlertTrap) releaseAlertTrap();
  releaseAlertTrap = activateFocusTrap(alertModal, dismissAlert);
}

function animateScoreNumber(target) {
  cancelAnimationFrame(scoreAnimFrame);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    displayedScore = target;
    scoreEl.textContent = String(target);
    fillEl.style.background = getMeterColorForScore(target);
    return;
  }

  const startVal = displayedScore;
  const startTime = performance.now();
  const duration = 380;

  function step(now) {
    const p = Math.min(1, (now - startTime) / duration);
    const val = Math.round(startVal + (target - startVal) * p);
    displayedScore = val;
    scoreEl.textContent = String(val);
    fillEl.style.background = getMeterColorForScore(val);
    if (p < 1) {
      scoreAnimFrame = requestAnimationFrame(step);
    }
  }

  scoreAnimFrame = requestAnimationFrame(step);
}

function updateCallMeter() {
  let total = 0;
  CALL_SIGNS.forEach((s) => {
    if (selectedIds.has(s.id)) total += s.points;
  });
  currentScore = Math.min(100, total);

  animateScoreNumber(currentScore);
  trackEl.setAttribute("aria-valuenow", String(currentScore));
  fillEl.style.transform = `scaleX(${currentScore / 100})`;

  if (currentScore >= 70) {
    bandEl.textContent = "Very high risk";
    bandEl.style.color = "var(--danger)";
    forceAlertBtn.hidden = false;
    if (!alertShownOnce) {
      alertShownOnce = true;
      showFullscreenAlert();
    }
  } else if (currentScore >= 35) {
    bandEl.textContent = "High risk";
    bandEl.style.color = "var(--amber-dark)";
    forceAlertBtn.hidden = true;
    alertShownOnce = false;
  } else {
    bandEl.textContent = "Not enough signs yet. Stay careful.";
    bandEl.style.color = "var(--safe)";
    forceAlertBtn.hidden = true;
    alertShownOnce = false;
  }
}

if (listEl) {
  listEl.innerHTML = CALL_SIGNS.map(
    (sign) => `
    <button
      type="button"
      class="sign-toggle"
      data-sign-id="${sign.id}"
      aria-pressed="false"
    >
      <span>${sign.label}</span>
      <span class="sign-check-box" aria-hidden="true"></span>
    </button>
  `
  ).join("");

  listEl.querySelectorAll("[data-sign-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-sign-id");
      const box = btn.querySelector(".sign-check-box");
      const active = selectedIds.has(id);

      btn.classList.add("is-tap-pop");
      setTimeout(() => btn.classList.remove("is-tap-pop"), 180);

      if (active) {
        selectedIds.delete(id);
        btn.setAttribute("aria-pressed", "false");
        box.textContent = "";
        box.classList.remove("check-pop");
      } else {
        selectedIds.add(id);
        btn.setAttribute("aria-pressed", "true");
        box.textContent = "✓";
        box.classList.remove("check-pop");
        void box.offsetWidth;
        box.classList.add("check-pop");
      }
      updateCallMeter();
    });
  });
}

document.getElementById("call-reset-btn")?.addEventListener("click", () => {
  selectedIds.clear();
  listEl?.querySelectorAll("[data-sign-id]").forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
    const box = btn.querySelector(".sign-check-box");
    box.textContent = "";
    box.classList.remove("check-pop");
  });
  updateCallMeter();
});

forceAlertBtn?.addEventListener("click", showFullscreenAlert);

document.getElementById("alert-dismiss-btn")?.addEventListener("click", dismissAlert);

document.getElementById("alert-read-btn")?.addEventListener("click", () => {
  speakText(
    "Hang up. This is a scam. Hang up now. Do not pay. Do not share OTP. Call 1930."
  );
});

// What should I say lines
const sayMount = document.getElementById("say-lines-list");
if (sayMount) {
  sayMount.innerHTML = SAY_LINES.map(
    (line, idx) => `
    <div class="card" style="padding:14px 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;">
      <strong style="font-size:1.04rem;">"${line}"</strong>
      <button type="button" class="btn btn-outline" data-say-idx="${idx}" style="min-height:52px;">Read aloud</button>
    </div>
  `
  ).join("");

  sayMount.querySelectorAll("[data-say-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const line = SAY_LINES[Number(btn.getAttribute("data-say-idx"))];
      speakText(line);
    });
  });
}

// Voice input & Gemini call details check
const notesEl = document.getElementById("call-notes-input");
const voiceStatusEl = document.getElementById("call-voice-status");
const checkBtn = document.getElementById("call-ai-check-btn");
const resultMount = document.getElementById("call-result-mount");

document.getElementById("call-voice-btn")?.addEventListener("click", () => {
  startVoiceInput({
    lang: "en-IN",
    onStatus: (msg) => {
      if (voiceStatusEl) voiceStatusEl.textContent = msg;
    },
    onResult: (text) => {
      if (notesEl) {
        notesEl.value = notesEl.value ? `${notesEl.value.trim()} ${text}` : text;
      }
    },
  });
});

checkBtn?.addEventListener("click", async () => {
  const notes = notesEl?.value.trim() || "";
  const tickedLabels = CALL_SIGNS.filter((s) => selectedIds.has(s.id)).map((s) => s.label);

  if (!notes && tickedLabels.length === 0) {
    showToast("Tick warning signs or write what the caller said first.");
    return;
  }

  const combinedText = [
    tickedLabels.length ? `Caller warning signs ticked: ${tickedLabels.join("; ")}.` : "",
    notes ? `Details shared by user: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  checkBtn.disabled = true;
  const oldLabel = checkBtn.textContent;
  checkBtn.textContent = "Checking calmly...";

  try {
    const out = await checkScam({
      text: combinedText,
      extraScore: currentScore,
    });
    renderResultPanel(resultMount, out);
  } finally {
    checkBtn.disabled = false;
    checkBtn.textContent = oldLabel;
  }
});
