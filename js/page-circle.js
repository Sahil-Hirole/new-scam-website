import { getEmptyStateSvg } from "./mascot.js";
import { initSharedChrome, copyToClipboard, showToast } from "./ui.js";
import { getTrustedContacts, saveTrustedContacts } from "./storage.js";

initSharedChrome("circle");

// Family Alert Generator
const situationSelect = document.getElementById("fa-situation");
const previewEl = document.getElementById("fa-preview");
const waBtn = document.getElementById("fa-wa-btn");
const smsBtn = document.getElementById("fa-sms-btn");

function buildFamilyAlertText() {
  const sit = situationSelect?.value || "scam call";
  return `URGENT: I may be facing a ${sit}. Please call me right now before I pay or share anything. (Sent from Ruko)`;
}

function updateAlertLinks() {
  const msg = buildFamilyAlertText();
  previewEl.textContent = msg;
  waBtn.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  smsBtn.href = `sms:?body=${encodeURIComponent(msg)}`;
}

situationSelect?.addEventListener("change", updateAlertLinks);
updateAlertLinks();

document.getElementById("fa-copy-btn")?.addEventListener("click", () => {
  copyToClipboard(buildFamilyAlertText(), "Family alert copied.");
});

document.getElementById("fa-share-btn")?.addEventListener("click", async () => {
  const text = buildFamilyAlertText();
  if (navigator.share) {
    try {
      await navigator.share({ title: "Ruko Family Alert", text });
      return;
    } catch {
      // fallback
    }
  }
  copyToClipboard(text, "Alert copied.");
});

// Trusted Contacts & Emergency Card
const listMount = document.getElementById("trusted-list-mount");
const cardPreview = document.getElementById("emergency-card-preview");

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getEmergencyCardText(contacts) {
  const lines = [
    "RUKO EMERGENCY SAFETY CARD",
    "1. Pause for 60 seconds before paying or sharing codes.",
    "2. Cybercrime Helpline: 1930 | Portal: cybercrime.gov.in",
    "3. Call your bank using the number on the back of your card.",
  ];
  if (contacts.length) {
    lines.push("4. Trusted people to call first:");
    contacts.forEach((c, i) => {
      lines.push(`   ${i + 1}) ${c.name} (${c.relation || "Family"}): ${c.phone}`);
    });
  } else {
    lines.push("4. Trusted family contact: ______________________");
  }
  return lines.join("\n");
}

function renderTrustedContacts() {
  const contacts = getTrustedContacts();
  cardPreview.innerText = getEmergencyCardText(contacts);

  if (!contacts.length) {
    listMount.innerHTML = `
      <div class="card" style="text-align:center; padding:14px;">
        <div style="display:flex; justify-content:center; margin-bottom:6px;">
          ${getEmptyStateSvg("No trusted contact saved yet")}
        </div>
        <p style="margin:0;">Add up to 2 trusted family members or friends below.</p>
      </div>
    `;
    return;
  }

  listMount.innerHTML = contacts
    .map(
      (c, idx) => `
      <div class="card" style="padding:14px 16px;">
        <div class="row-wrap" style="justify-content:space-between;">
          <div>
            <strong>${escapeHtml(c.name)}</strong>
            ${c.relation ? `<span> (${escapeHtml(c.relation)})</span>` : ""}
            <div class="tabular-nums" style="font-weight:700;">${escapeHtml(c.phone)}</div>
          </div>
          <div class="row-wrap">
            <a href="tel:${escapeHtml(c.phone.replace(/[^\d+]/g, ""))}" class="btn btn-safe" style="min-height:52px;">Call now</a>
            <button type="button" class="btn btn-outline" data-del-contact="${idx}" style="min-height:52px;">Remove</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  listMount.querySelectorAll("[data-del-contact]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-del-contact"));
      const next = getTrustedContacts().filter((_, i) => i !== idx);
      saveTrustedContacts(next);
      renderTrustedContacts();
      showToast("Contact removed.");
    });
  });
}

renderTrustedContacts();

document.getElementById("trusted-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("tc-name").value.trim();
  const relation = document.getElementById("tc-relation").value.trim();
  const phone = document.getElementById("tc-phone").value.trim();

  if (!name || !phone) {
    showToast("Please enter both a name and a phone number.");
    return;
  }

  const current = getTrustedContacts();
  const updated = [{ name, relation, phone }, ...current].slice(0, 2);
  saveTrustedContacts(updated);
  e.target.reset();
  renderTrustedContacts();
  showToast("Trusted person saved on your phone.");
});

document.getElementById("print-card-btn")?.addEventListener("click", () => {
  window.print();
});

document.getElementById("copy-card-btn")?.addEventListener("click", () => {
  copyToClipboard(getEmergencyCardText(getTrustedContacts()), "Emergency card copied.");
});

// Verification helper
const vhInput = document.getElementById("vh-text");
const vhWaBtn = document.getElementById("vh-wa-btn");

function buildVerifyPrompt() {
  const details = vhInput?.value.trim() || "a suspicious payment or call";
  return `Hi, can you help me double-check this before I do anything? Someone contacted me about: "${details}". Does this sound real or like a scam?`;
}

function updateVerifyWa() {
  vhWaBtn.href = `https://wa.me/?text=${encodeURIComponent(buildVerifyPrompt())}`;
}

vhInput?.addEventListener("input", updateVerifyWa);
updateVerifyWa();

document.getElementById("vh-copy-btn")?.addEventListener("click", () => {
  copyToClipboard(buildVerifyPrompt(), "Verification message copied.");
});
