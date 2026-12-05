import { getSaathiSvg } from "./mascot.js";
import { initSharedChrome, showToast } from "./ui.js";
import { speakText, startVoiceInput } from "./speech.js";
import { askRukoQuestion } from "./api.js";

initSharedChrome("ask");

const QUICK_CHIPS = [
  "Someone says my account will be blocked",
  "I shared my OTP",
  "Police on video call said I am under digital arrest",
  "They asked me to enter UPI PIN to get a refund",
];

let currentLang = "en";
const chatHistory = [];

const owlMount = document.getElementById("ask-owl-mount");
if (owlMount) owlMount.innerHTML = getSaathiSvg("calm", 58, "Saathi the shield mascot");

const feedEl = document.getElementById("ask-chat-feed");
const inputEl = document.getElementById("ask-input");
const sendBtn = document.getElementById("ask-send-btn");
const voiceStatusEl = document.getElementById("ask-voice-status");

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function appendBubble(role, text, lang = "en") {
  chatHistory.push({ role, text });
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${role === "user" ? "is-user" : "is-ruko"}`;

  if (role === "user") {
    bubble.innerHTML = `<p style="margin:0; white-space:pre-wrap;">${escapeHtml(text)}</p>`;
  } else {
    const readId = `read_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    bubble.innerHTML = `
      <p style="margin:0 0 10px; white-space:pre-wrap;">${escapeHtml(text)}</p>
      <button type="button" class="btn btn-outline" id="${readId}" style="min-height:52px; padding:8px 14px; font-size:0.92rem;">
        Read aloud
      </button>
    `;
    bubble.querySelector(`#${readId}`).addEventListener("click", () => {
      speakText(text, lang === "hi" ? "hi-IN" : "en-IN");
    });
  }

  feedEl.appendChild(bubble);
  feedEl.scrollTop = feedEl.scrollHeight;
}

// Initial calm greeting
appendBubble(
  "ruko",
  "Hello, I am Ruko. Take a slow breath. Ask me anything about a suspicious call, SMS, UPI payment, or what to do next."
);

// Language toggle
document.querySelectorAll("[data-lang-choice]").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentLang = btn.getAttribute("data-lang-choice");
    document.querySelectorAll("[data-lang-choice]").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-selected", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
  });
});

// Quick chips
const chipsMount = document.getElementById("ask-quick-chips");
if (chipsMount) {
  chipsMount.innerHTML = QUICK_CHIPS.map(
    (q) => `<button type="button" class="chip-btn" data-quick-ask="${escapeHtml(q)}">${escapeHtml(q)}</button>`
  ).join("");
  chipsMount.querySelectorAll("[data-quick-ask]").forEach((btn) => {
    btn.addEventListener("click", () => {
      inputEl.value = btn.getAttribute("data-quick-ask");
      document.getElementById("ask-form").requestSubmit();
    });
  });
}

// Voice input
document.getElementById("ask-voice-btn")?.addEventListener("click", () => {
  startVoiceInput({
    lang: currentLang === "hi" ? "hi-IN" : "en-IN",
    onStatus: (msg) => {
      voiceStatusEl.textContent = msg;
    },
    onResult: (spoken) => {
      inputEl.value = inputEl.value ? `${inputEl.value.trim()} ${spoken}` : spoken;
    },
  });
});

// Submit question
document.getElementById("ask-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const question = inputEl.value.trim();
  if (!question) {
    showToast("Please type or speak a question first.");
    return;
  }

  appendBubble("user", question, currentLang);
  inputEl.value = "";
  sendBtn.disabled = true;
  sendBtn.textContent = "Thinking calmly...";

  try {
    const out = await askRukoQuestion({
      question,
      language: currentLang,
      history: chatHistory,
    });
    if (out.didMask) {
      showToast("We hid possible OTP, card, or Aadhaar details before checking.");
    }
    appendBubble("ruko", out.reply, currentLang);
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = "Ask Ruko";
  }
});
