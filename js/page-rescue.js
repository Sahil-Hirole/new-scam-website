import { RESCUE_STEPS, OFFICIAL_COMPANIES } from "./config.js";
import { getSaathiSvg, getTrackerStepSvg } from "./mascot.js";
import { initSharedChrome, copyToClipboard, showToast } from "./ui.js";
import { speakText } from "./speech.js";
import { maskSensitiveData } from "./rules.js";
import { createComplaintSummary } from "./api.js";
import {
  getRescueProgress,
  setRescueStepDone,
  getEvidenceNote,
  saveEvidenceNote,
} from "./storage.js";

initSharedChrome("rescue");

const stepsMount = document.getElementById("rescue-steps-mount");
const ringFill = document.getElementById("rescue-ring-fill");
const progressText = document.getElementById("rescue-progress-text");
const completeCard = document.getElementById("rescue-complete-card");
const happyOwlSlot = document.getElementById("rescue-happy-owl");

if (happyOwlSlot) {
  happyOwlSlot.innerHTML = getSaathiSvg("happy", 68, "Happy Saathi shield giving thumbs up");
}

function updateTrackerHeader(progress) {
  const doneCount = RESCUE_STEPS.filter((s) => Boolean(progress[s.id])).length;
  progressText.textContent = `${doneCount} of ${RESCUE_STEPS.length} done`;
  const circumference = 264;
  const offset = circumference - (doneCount / RESCUE_STEPS.length) * circumference;
  ringFill.style.strokeDashoffset = String(offset);
  completeCard.hidden = doneCount !== RESCUE_STEPS.length;
}

function renderSteps(animateId = null) {
  const progress = getRescueProgress();
  updateTrackerHeader(progress);

  stepsMount.innerHTML = RESCUE_STEPS.map((step) => {
    const isDone = Boolean(progress[step.id]);
    const popClass = isDone && animateId === step.id ? "check-pop" : "";
    let actionButton = "";
    if (step.actionType === "tel1930") {
      actionButton = `<a href="tel:1930" class="btn btn-safe">Call 1930</a>`;
    } else if (step.actionType === "portal") {
      actionButton = `<a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Open cybercrime.gov.in</a>`;
    } else if (step.actionType === "evidence") {
      actionButton = `<a href="#evidence-section" class="btn btn-outline">Jump to Evidence Note</a>`;
    } else if (step.actionType === "rbi") {
      actionButton = `<a href="https://cms.rbi.org.in" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Open cms.rbi.org.in</a>`;
    }

    return `
      <article class="tracker-step ${isDone ? "is-done" : ""}">
        <div class="row-wrap" style="justify-content:space-between;">
          <div class="row-wrap" style="gap:12px;">
            ${getTrackerStepSvg(step.id)}
            <h3 style="margin:0;">${step.title}</h3>
          </div>
          <button
            type="button"
            class="btn ${isDone ? "btn-safe" : "btn-outline"} ${popClass}"
            data-toggle-step="${step.id}"
            aria-pressed="${isDone ? "true" : "false"}"
          >
            ${isDone ? "✓ Done" : "Mark as done"}
          </button>
        </div>
        <p style="margin-top:8px;">${step.explain}</p>
        <div class="script-box">
          <p style="margin:0 0 8px;"><strong>What to say:</strong> "${step.script}"</p>
          <div class="row-wrap">
            <button type="button" class="btn btn-outline" data-copy-script="${step.id}" style="min-height:52px;">Copy</button>
            <button type="button" class="btn btn-outline" data-read-script="${step.id}" style="min-height:52px;">Read aloud</button>
            ${actionButton}
          </div>
        </div>
      </article>
    `;
  }).join("");

  stepsMount.querySelectorAll("[data-toggle-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-toggle-step");
      const current = getRescueProgress();
      const nextDone = !current[id];
      setRescueStepDone(id, nextDone);
      renderSteps(nextDone ? id : null);
    });
  });

  stepsMount.querySelectorAll("[data-copy-script]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = RESCUE_STEPS.find((s) => s.id === btn.getAttribute("data-copy-script"));
      if (step) copyToClipboard(step.script, "Script copied.");
    });
  });

  stepsMount.querySelectorAll("[data-read-script]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = RESCUE_STEPS.find((s) => s.id === btn.getAttribute("data-read-script"));
      if (step) speakText(step.script);
    });
  });
}

renderSteps();

// Complaint Writer
const cmpBtn = document.getElementById("cmp-generate-btn");
const cmpWrap = document.getElementById("cmp-output-wrap");
const cmpOut = document.getElementById("cmp-output-text");

cmpBtn?.addEventListener("click", async () => {
  const fields = {
    whatHappened: document.getElementById("cmp-what").value.trim(),
    whenHappened: document.getElementById("cmp-when").value.trim(),
    amountSent: document.getElementById("cmp-amount").value.trim(),
    howContacted: document.getElementById("cmp-how").value.trim(),
    transactionId: document.getElementById("cmp-txid").value.trim(),
  };

  if (Object.values(fields).some((v) => !v)) {
    showToast("Please answer all 5 short questions first.");
    return;
  }

  cmpBtn.disabled = true;
  cmpBtn.textContent = "Writing complaint...";

  try {
    const res = await createComplaintSummary(fields);
    cmpWrap.hidden = false;
    cmpOut.value = res.summary;
    if (res.didMask) {
      showToast("We hid possible OTP, card, or Aadhaar details for safety.");
    }
  } finally {
    cmpBtn.disabled = false;
    cmpBtn.textContent = "Write my complaint";
  }
});

document.getElementById("cmp-copy-btn")?.addEventListener("click", () => {
  copyToClipboard(cmpOut.value, "Complaint copied.");
});

document.getElementById("cmp-read-btn")?.addEventListener("click", () => {
  speakText(cmpOut.value);
});

// Evidence Note
const evInputs = document.querySelectorAll("[data-ev-key]");
const evWaLink = document.getElementById("ev-wa-link");

function buildEvidenceText() {
  const saved = getEvidenceNote();
  return [
    "RUKO CYBER FRAUD EVIDENCE NOTE",
    `Date & time: ${saved.date || "-"}`,
    `Scammer phone/WhatsApp: ${saved.phone || "-"}`,
    `Scammer UPI/account: ${saved.upi || "-"}`,
    `Amount lost: ${saved.amount || "-"}`,
    `Transaction ID / UTR: ${saved.utr || "-"}`,
    `App or website used: ${saved.app || "-"}`,
    `Scam type: ${saved.type || "-"}`,
    `Extra notes: ${saved.notes || "-"}`,
    "",
    "Helpline: 1930 | Portal: cybercrime.gov.in",
  ].join("\n");
}

function syncEvidenceLinks() {
  const text = buildEvidenceText();
  if (evWaLink) {
    evWaLink.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
}

const existingEv = getEvidenceNote();
evInputs.forEach((input) => {
  const key = input.getAttribute("data-ev-key");
  if (existingEv[key]) input.value = existingEv[key];

  input.addEventListener("input", () => {
    const next = getEvidenceNote();
    next[key] = maskSensitiveData(input.value).maskedText;
    saveEvidenceNote(next);
    syncEvidenceLinks();
  });
});

syncEvidenceLinks();

document.getElementById("ev-copy-btn")?.addEventListener("click", () => {
  copyToClipboard(buildEvidenceText(), "Evidence note copied.");
});

document.getElementById("ev-download-btn")?.addEventListener("click", () => {
  const blob = new Blob([buildEvidenceText()], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ruko-evidence-note.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Evidence note downloaded.");
});

// Call the real company helper
const companyChips = document.getElementById("company-chips-mount");
const companyBox = document.getElementById("company-steps-box");

function renderCompany(id) {
  const company = OFFICIAL_COMPANIES.find((c) => c.id === id) || OFFICIAL_COMPANIES[0];
  companyChips.querySelectorAll("[data-company-id]").forEach((b) => {
    b.classList.toggle("is-selected", b.getAttribute("data-company-id") === company.id);
  });
  companyBox.innerHTML = `
    <h3>${company.name}</h3>
    <ul style="margin:0; padding-left:20px;">
      ${company.steps.map((s) => `<li>${s}</li>`).join("")}
    </ul>
  `;
}

if (companyChips) {
  companyChips.innerHTML = OFFICIAL_COMPANIES.map(
    (c) => `<button type="button" class="chip-btn" data-company-id="${c.id}">${c.name}</button>`
  ).join("");

  companyChips.querySelectorAll("[data-company-id]").forEach((btn) => {
    btn.addEventListener("click", () => renderCompany(btn.getAttribute("data-company-id")));
  });

  renderCompany(OFFICIAL_COMPANIES[0].id);
}
