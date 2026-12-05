import { SAMPLE_MESSAGES, VERDICT_META } from "./config.js";
import { getEmptyStateSvg } from "./mascot.js";
import { initSharedChrome, showToast } from "./ui.js";
import { startVoiceInput } from "./speech.js";
import { maskSensitiveData } from "./rules.js";
import { checkScam } from "./api.js";
import { renderResultPanel } from "./result-view.js";
import { getHistory, addHistoryItem, clearHistory } from "./storage.js";

initSharedChrome("check");

const textInput = document.getElementById("check-text-input");
const linkInput = document.getElementById("check-link-input");
const imageInput = document.getElementById("check-image-input");
const imageStatus = document.getElementById("check-image-status");
const imagePreviewWrap = document.getElementById("check-image-preview");
const imagePreviewImg = document.getElementById("check-image-img");
const voiceStatus = document.getElementById("check-voice-status");
const submitBtn = document.getElementById("check-submit-btn");
const resultMount = document.getElementById("check-result-mount");
const historyMount = document.getElementById("history-list-mount");

let attachedImage = { base64: "", mimeType: "" };

// Sample chips
const sampleMount = document.getElementById("sample-chips-mount");
if (sampleMount) {
  sampleMount.innerHTML = SAMPLE_MESSAGES.map(
    (s) =>
      `<button type="button" class="chip-btn" data-sample-id="${s.id}">${s.title}</button>`
  ).join("");

  sampleMount.querySelectorAll("[data-sample-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sample = SAMPLE_MESSAGES.find((s) => s.id === btn.getAttribute("data-sample-id"));
      if (!sample) return;
      textInput.value = sample.text;
      linkInput.value = sample.link || "";
      sampleMount.querySelectorAll("[data-sample-id]").forEach((b) => {
        b.classList.toggle("is-selected", b === btn);
      });
      textInput.focus();
    });
  });
}

// Voice input
document.getElementById("check-speak-btn")?.addEventListener("click", () => {
  startVoiceInput({
    lang: "en-IN",
    onStatus: (msg) => {
      voiceStatus.textContent = msg;
    },
    onResult: (spoken) => {
      textInput.value = textInput.value ? `${textInput.value.trim()} ${spoken}` : spoken;
    },
  });
});

// Clear
document.getElementById("check-clear-btn")?.addEventListener("click", () => {
  textInput.value = "";
  linkInput.value = "";
  clearAttachedImage();
  resultMount.hidden = true;
  sampleMount?.querySelectorAll("[data-sample-id]").forEach((b) => b.classList.remove("is-selected"));
});

function clearAttachedImage() {
  attachedImage = { base64: "", mimeType: "" };
  if (imageInput) imageInput.value = "";
  if (imagePreviewWrap) imagePreviewWrap.hidden = true;
  if (imagePreviewImg) imagePreviewImg.removeAttribute("src");
  if (imageStatus) imageStatus.textContent = "Screenshots are sent for this check only and never saved.";
}

document.getElementById("check-remove-img-btn")?.addEventListener("click", clearAttachedImage);

function compressScreenshot(file, maxEdge = 1280) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width > maxEdge || height > maxEdge) {
          const scale = maxEdge / Math.max(width, height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = "image/jpeg";
        const dataUrl = canvas.toDataURL(outMime, 0.84);
        const commaIdx = dataUrl.indexOf(",");
        if (commaIdx === -1) {
          reject(new Error("Compression failed"));
          return;
        }
        resolve({
          dataUrl,
          base64: dataUrl.slice(commaIdx + 1),
          mimeType: outMime,
          width,
          height,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image"));
    };
    img.src = objectUrl;
  });
}

imageInput?.addEventListener("change", async () => {
  const file = imageInput.files?.[0];
  if (!file) {
    clearAttachedImage();
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showToast("Please choose an image smaller than 10 MB.");
    clearAttachedImage();
    return;
  }
  try {
    const compressed = await compressScreenshot(file, 1280);
    if (compressed.base64.length > 5_400_000) {
      showToast("Image is still too large after resizing. Please crop it smaller.");
      clearAttachedImage();
      return;
    }
    attachedImage = {
      base64: compressed.base64,
      mimeType: compressed.mimeType,
    };
    imagePreviewImg.src = compressed.dataUrl;
    imagePreviewWrap.hidden = false;
    imageStatus.textContent = `Attached (${compressed.width}x${compressed.height}px compressed, not stored on your phone).`;
  } catch {
    showToast("Could not read that image file. Try a PNG or JPG screenshot.");
    clearAttachedImage();
  }
});

// Render History
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHistory() {
  const items = getHistory();
  if (!items.length) {
    historyMount.innerHTML = `
      <div style="text-align:center; padding:16px;">
        <div style="display:flex; justify-content:center; margin-bottom:8px;">
          ${getEmptyStateSvg("No checks yet")}
        </div>
        <p style="margin:0; font-weight:700;">No checks saved yet.</p>
      </div>
    `;
    return;
  }

  historyMount.innerHTML = `<div class="stack-sm">${items
    .map((item, idx) => {
      const meta = VERDICT_META[item.risk_level] || VERDICT_META.Medium;
      const dateStr = new Date(item.createdAt).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
      return `
        <div class="card" style="padding:14px 16px; background:var(--cream);">
          <div class="row-wrap" style="justify-content:space-between; margin-bottom:6px;">
            <span class="verdict-badge ${meta.badgeClass}" style="padding:4px 10px; font-size:0.8rem;">
              ${escapeHtml(meta.label)} (${item.risk_score}/100)
            </span>
            <span style="font-size:0.82rem;">${escapeHtml(dateStr)}</span>
          </div>
          <p style="margin:0 0 6px; font-weight:700;">${escapeHtml(item.scam_category)}</p>
          <p style="margin:0 0 8px; font-size:0.92rem;">${escapeHtml(item.preview)}</p>
          <button type="button" class="btn btn-outline" data-recheck-idx="${idx}" style="min-height:52px; padding:8px 16px;">
            Put back in checker
          </button>
        </div>
      `;
    })
    .join("")}</div>`;

  historyMount.querySelectorAll("[data-recheck-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-recheck-idx"));
      const item = items[idx];
      if (!item) return;
      textInput.value = item.preview || "";
      textInput.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

// Two-tap safe Clear History (no window.confirm)
const clearWrap = document.getElementById("history-clear-wrap");
let confirmClear = false;
document.getElementById("history-clear-btn")?.addEventListener("click", () => {
  if (!confirmClear) {
    confirmClear = true;
    clearWrap.innerHTML = `
      <button type="button" class="btn btn-danger" id="history-confirm-yes">Yes, delete history</button>
      <button type="button" class="btn btn-outline" id="history-confirm-no">Cancel</button>
    `;
    document.getElementById("history-confirm-yes")?.addEventListener("click", () => {
      clearHistory();
      confirmClear = false;
      renderHistory();
      showToast("Saved checks cleared.");
      restoreClearButton();
    });
    document.getElementById("history-confirm-no")?.addEventListener("click", () => {
      confirmClear = false;
      restoreClearButton();
    });
  }
});

function restoreClearButton() {
  clearWrap.innerHTML = `<button type="button" class="btn btn-outline" id="history-clear-btn">Clear history</button>`;
  document.getElementById("history-clear-btn")?.addEventListener("click", () => {
    confirmClear = false;
    clearWrap.innerHTML = `
      <button type="button" class="btn btn-danger" id="history-confirm-yes">Yes, delete history</button>
      <button type="button" class="btn btn-outline" id="history-confirm-no">Cancel</button>
    `;
    document.getElementById("history-confirm-yes")?.addEventListener("click", () => {
      clearHistory();
      renderHistory();
      showToast("Saved checks cleared.");
      restoreClearButton();
    });
    document.getElementById("history-confirm-no")?.addEventListener("click", restoreClearButton);
  });
}

renderHistory();

// Run Check
submitBtn?.addEventListener("click", async () => {
  const rawText = textInput.value.trim();
  const rawLink = linkInput.value.trim();

  if (!rawText && !rawLink && !attachedImage.base64) {
    showToast("Paste a message, enter a link, or attach a screenshot first.");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Checking calmly...";

  try {
    const out = await checkScam({
      text: rawText,
      link: rawLink,
      imageBase64: attachedImage.base64,
      imageMimeType: attachedImage.mimeType,
    });
    renderResultPanel(resultMount, out);

    const previewSafe = maskSensitiveData(rawText || rawLink || "Screenshot check").maskedText;
    addHistoryItem({
      preview: previewSafe,
      risk_level: out.result.risk_level,
      risk_score: out.result.risk_score,
      scam_category: out.result.scam_category,
      headline: out.result.headline,
      source: out.result.source,
    });
    renderHistory();
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Check now";
  }
});
