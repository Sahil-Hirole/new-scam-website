import { initSharedChrome } from "./ui.js";
import { speakText } from "./speech.js";

initSharedChrome("pay");

const PAY_QUESTIONS = [
  {
    id: "collect",
    q: "Did someone send a UPI collect request saying you will RECEIVE money if you accept it?",
    reason: "Accepting a UPI collect request SENDS money out of your bank account.",
    severe: true,
  },
  {
    id: "qr_pin",
    q: "Are they asking you to scan a QR code or enter your UPI PIN to receive money or a refund?",
    reason: "Your UPI PIN is ONLY for sending money, never for receiving money.",
    severe: true,
  },
  {
    id: "refund_fee",
    q: "Are they asking you to pay a small 'verification', 'customs', or 'processing' fee to unlock a refund or prize?",
    reason: "Real refunds go back directly without paying any fee first.",
    severe: true,
  },
  {
    id: "job_deposit",
    q: "Is this a job or task asking you to pay a registration or prepaid deposit first?",
    reason: "Real jobs pay you salary; scammers take deposits and vanish.",
    severe: true,
  },
  {
    id: "invest",
    q: "Did a WhatsApp or Telegram group promise guaranteed big daily profits?",
    reason: "Guaranteed high-return groups use fake profit screens to trap money.",
    severe: false,
  },
  {
    id: "care_screen",
    q: "Did you find this customer care number from an online search/ad, or did they ask to share your screen?",
    reason: "Scammers place fake helpline numbers online and ask you to install remote-control apps.",
    severe: true,
  },
  {
    id: "otp_link",
    q: "Are they asking for an OTP, password, or asking you to pay through an unfamiliar short link?",
    reason: "Never share OTPs or pay via unverified SMS links.",
    severe: true,
  },
];

const BEFORE_SEND_ITEMS = [
  "I checked the exact receiver name inside my UPI app before pressing Pay.",
  "I spoke to the person or real company directly using a trusted saved number.",
  "Nobody is rushing me with a countdown or asking me to keep this secret.",
  "I am sure I am NOT entering my UPI PIN to receive money or a refund.",
];

const answers = {};
const questionsMount = document.getElementById("pay-questions-mount");
const verdictBox = document.getElementById("pay-verdict-box");

function renderVerdict() {
  const yesItems = PAY_QUESTIONS.filter((item) => answers[item.id] === "yes");
  const hasSevere = yesItems.some((item) => item.severe);
  const yesCount = yesItems.length;

  if (yesCount >= 2 || hasSevere) {
    verdictBox.className = "card verdict-high";
    verdictBox.innerHTML = `
      <span class="verdict-badge verdict-high">STOP AND VERIFY</span>
      <h3 style="margin-top:10px;">High risk of payment scam — do not pay now.</h3>
      <ul style="margin:8px 0 12px; padding-left:20px;">
        ${yesItems.map((y) => `<li>${y.reason}</li>`).join("")}
      </ul>
      <div class="row-wrap">
        <button type="button" class="btn btn-ruko" id="pay-open-pause">RUKO Pause</button>
        <a href="circle.html" class="btn btn-outline">Call someone you trust</a>
        <a href="tel:1930" class="btn btn-safe">Call 1930</a>
      </div>
    `;
    verdictBox.querySelector("#pay-open-pause")?.addEventListener("click", () => {
      if (typeof window.openRukoPause === "function") window.openRukoPause();
    });
  } else if (yesCount === 1) {
    verdictBox.className = "card verdict-medium";
    verdictBox.innerHTML = `
      <span class="verdict-badge verdict-high">HIGH RISK</span>
      <h3 style="margin-top:10px;">Pause and double-check independently.</h3>
      <p>${yesItems[0].reason}</p>
      <a href="circle.html" class="btn btn-primary">Ask My Circle first</a>
    `;
  } else {
    verdictBox.className = "card card-lilac";
    verdictBox.innerHTML = `
      <span class="verdict-badge verdict-low">NO OBVIOUS WARNING FOUND. VERIFY INDEPENDENTLY.</span>
      <p style="margin:10px 0 0;">
        Still confirm the receiver name on your screen and never share your OTP or UPI PIN with anyone.
      </p>
    `;
  }
}

if (questionsMount) {
  questionsMount.innerHTML = PAY_QUESTIONS.map(
    (item, idx) => `
    <div class="pause-question-card">
      <strong>${idx + 1}. ${item.q}</strong>
      <div class="yes-no-row">
        <button type="button" class="yn-btn" data-pay-q="${item.id}" data-choice="yes" aria-pressed="false">Yes</button>
        <button type="button" class="yn-btn" data-pay-q="${item.id}" data-choice="no" aria-pressed="false">No</button>
      </div>
    </div>
  `
  ).join("");

  questionsMount.querySelectorAll("[data-pay-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-pay-q");
      const choice = btn.getAttribute("data-choice");
      answers[id] = choice;
      questionsMount.querySelectorAll(`[data-pay-q="${id}"]`).forEach((sib) => {
        sib.setAttribute("aria-pressed", sib === btn ? "true" : "false");
      });
      renderVerdict();
    });
  });
}

renderVerdict();

document.getElementById("pay-reset-btn")?.addEventListener("click", () => {
  Object.keys(answers).forEach((k) => delete answers[k]);
  questionsMount?.querySelectorAll("[data-pay-q]").forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
  });
  renderVerdict();
});

document.getElementById("pay-read-btn")?.addEventListener("click", () => {
  speakText(
    "Your UPI PIN is only for sending money. You never enter a UPI PIN or scan a QR code to receive money or a refund."
  );
});

const beforeMount = document.getElementById("before-pay-list");
if (beforeMount) {
  beforeMount.innerHTML = BEFORE_SEND_ITEMS.map(
    (label, idx) => `
    <button type="button" class="sign-toggle" data-before-idx="${idx}" aria-pressed="false">
      <span>${label}</span>
      <span class="sign-check-box" aria-hidden="true"></span>
    </button>
  `
  ).join("");

  beforeMount.querySelectorAll("[data-before-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") === "true";
      btn.setAttribute("aria-pressed", on ? "false" : "true");
      btn.querySelector(".sign-check-box").textContent = on ? "" : "✓";
    });
  });
}
