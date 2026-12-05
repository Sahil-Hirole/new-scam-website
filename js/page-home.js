import { HOME_SCAMS } from "./config.js";
import { getOwlSvg, getHeroSceneSvg, getScamIconSvg } from "./mascot.js";
import { initSharedChrome, launchConfetti } from "./ui.js";

initSharedChrome("home");

// Render Hero Owl & Scene SVG
const owlSlot = document.getElementById("hero-owl-slot");
if (owlSlot) owlSlot.innerHTML = getOwlSvg("calm", 58, "Ruko owl mascot");

const artSlot = document.getElementById("hero-art-slot");
if (artSlot) artSlot.innerHTML = getHeroSceneSvg();

// Gentle subtitle typing effect (only if reduced motion is off)
const subEl = document.getElementById("hero-subtitle");
if (subEl && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const fullText =
    "Check calls, messages and links before you pay, and know what to do if something goes wrong.";
  subEl.textContent = "";
  let i = 0;
  const interval = setInterval(() => {
    i += 2;
    subEl.textContent = fullText.slice(0, i);
    if (i >= fullText.length) {
      subEl.textContent = fullText;
      clearInterval(interval);
    }
  }, 24);
}

// Render common scams strip
const scamStrip = document.getElementById("home-scam-strip");
if (scamStrip) {
  scamStrip.innerHTML = HOME_SCAMS.map(
    (item) => `
    <article class="scam-mini-card">
      <div class="row-wrap" style="gap:10px;">
        ${getScamIconSvg(item.id)}
        <h3 style="margin:0;">${item.title}</h3>
      </div>
      <p style="margin:0; font-size:0.95rem;">${item.desc}</p>
    </article>
  `
  ).join("");
}

// Interactive Spot the Red Flags Demo
const FLAG_EXPLANATIONS = {
  "0": "Trick 1 — Fake authority: Real police or CBI officers never threaten people randomly over video calls.",
  "1": "Trick 2 — Fake 'digital arrest': There is no such thing as digital arrest in Indian law.",
  "2": "Trick 3 — Forced secrecy: Scammers tell you 'do not tell anyone' so family cannot warn you.",
  "3": "Trick 4 — Fake 'safe account': The RBI or courts never tell citizens to transfer money to verify funds.",
};

const foundFlags = new Set();
const counterEl = document.getElementById("demo-counter");
const revealEl = document.getElementById("demo-reveal");

document.querySelectorAll("[data-flag-id]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.getAttribute("data-flag-id");
    foundFlags.add(id);
    btn.classList.add("is-found");
    btn.setAttribute("aria-pressed", "true");

    if (counterEl) {
      counterEl.textContent = `${foundFlags.size} of 4 found`;
      if (foundFlags.size === 4) {
        counterEl.className = "verdict-badge verdict-low tabular-nums";
        launchConfetti();
      }
    }

    if (revealEl) {
      const doneNote =
        foundFlags.size === 4
          ? " You found all 4 scam tricks! Real calls like this are always scams — hang up and tell family."
          : "";
      revealEl.innerHTML = `<strong>${FLAG_EXPLANATIONS[id]}</strong>${doneNote}`;
    }
  });
});
