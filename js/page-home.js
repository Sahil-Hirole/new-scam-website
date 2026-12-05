import { HOME_SCAMS } from "./config.js";
import { getSaathiSvg, getHeroSceneSvg, getScamIconSvg } from "./mascot.js";
import { initSharedChrome, launchConfetti } from "./ui.js";

initSharedChrome("home");

// Render Hero Saathi mascot & hero scene SVG
const owlSlot = document.getElementById("hero-owl-slot");
if (owlSlot) owlSlot.innerHTML = getSaathiSvg("calm", 60, "Saathi the shield mascot");

const artSlot = document.getElementById("hero-art-slot");
if (artSlot) artSlot.innerHTML = getHeroSceneSvg();

// Typing effect cycling through 3 example scam lines (stops under prefers-reduced-motion)
const subEl = document.getElementById("hero-subtitle");
const HERO_SCAM_LINES = [
  "Fake police on a video call? Pause 60 seconds first.",
  "Urgent bank KYC SMS link? Check before you tap.",
  "Asked to scan a QR or enter UPI PIN to receive money? Stop and check.",
];

if (subEl && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let lineIdx = 0;
  let charIdx = 0;
  let mode = "typing";

  const stepTyping = () => {
    const current = HERO_SCAM_LINES[lineIdx];
    if (mode === "typing") {
      charIdx += 2;
      subEl.textContent = current.slice(0, charIdx);
      if (charIdx >= current.length) {
        subEl.textContent = current;
        mode = "pause";
        setTimeout(stepTyping, 2200);
        return;
      }
      setTimeout(stepTyping, 32);
    } else {
      lineIdx = (lineIdx + 1) % HERO_SCAM_LINES.length;
      charIdx = 0;
      mode = "typing";
      subEl.textContent = "";
      setTimeout(stepTyping, 220);
    }
  };
  setTimeout(stepTyping, 350);
}

// Render Common scams horizontal carousel with expandable/flippable scam cards
const scamStrip = document.getElementById("home-scam-strip");
if (scamStrip) {
  scamStrip.innerHTML = HOME_SCAMS.map(
    (item, idx) => `
    <article class="scam-slide">
      <div>
        <div class="row-wrap" style="gap:12px; margin-bottom:10px;">
          ${getScamIconSvg(item.id)}
          <h3 style="margin:0;">${item.title}</h3>
        </div>
        <p style="margin:0 0 10px; font-size:0.95rem;">${item.desc}</p>
        <div id="home-scam-detail-${idx}" class="scam-detail-panel" hidden>
          <p><strong>How it starts:</strong> ${item.starts}</p>
          <p><strong>What they say:</strong> "${item.theySay}"</p>
          <p><strong>The trick:</strong> ${item.trick}</p>
          <p style="color:var(--safe); font-weight:700;"><strong>What to do:</strong> ${item.action}</p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline"
        data-toggle-home-scam="${idx}"
        aria-expanded="false"
        aria-controls="home-scam-detail-${idx}"
        style="min-height:52px; padding:8px 14px; font-size:0.92rem;"
      >
        How it starts &amp; what to do
      </button>
    </article>
  `
  ).join("");

  scamStrip.querySelectorAll("[data-toggle-home-scam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.getAttribute("data-toggle-home-scam");
      const panel = document.getElementById(`home-scam-detail-${idx}`);
      if (!panel) return;
      const nextOpen = panel.hidden;
      panel.hidden = !nextOpen;
      btn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      btn.textContent = nextOpen ? "Hide scam details" : "How it starts & what to do";
    });
  });
}

document.getElementById("home-scam-prev")?.addEventListener("click", () => {
  scamStrip?.scrollBy({ left: -300, behavior: "smooth" });
});

document.getElementById("home-scam-next")?.addEventListener("click", () => {
  scamStrip?.scrollBy({ left: 300, behavior: "smooth" });
});

// Interactive Spot the Red Flags Demo
const FLAG_EXPLANATIONS = {
  "0": "Fake authority: Real police or CBI officers never threaten people randomly over video calls.",
  "1": "Fear tactic ('digital arrest'): There is no such thing as digital arrest in Indian law.",
  "2": "Secrecy trap: Scammers tell you 'do not tell anyone' so family cannot warn you.",
  "3": "Money demand ('safe account'): The RBI or courts never tell citizens to transfer money to verify funds.",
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
      counterEl.textContent = `${foundFlags.size} of 4 red flags found`;
      if (foundFlags.size === 4) {
        counterEl.className = "verdict-badge verdict-low tabular-nums";
        launchConfetti();
      }
    }

    if (revealEl) {
      const doneNote =
        foundFlags.size === 4
          ? " You spotted all 4 red flags! Real calls like this are always scams — hang up and tell family."
          : "";
      revealEl.innerHTML = `<strong>${FLAG_EXPLANATIONS[id]}</strong>${doneNote}`;
    }
  });
});
