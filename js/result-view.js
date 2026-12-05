// Reusable Check It result panel with Saathi expression, solid verdict icon tile,
// animated colour-interpolated risk meter, staggered fade-in, expandable "Why we say this",
// sequential Read-aloud step highlighting, 1930 call, family alert, and Story Replay handoff.

import { VERDICT_META } from "./config.js";
import { getSaathiSvg, getVerdictIconSvg } from "./mascot.js";
import { speakSequence, stopSpeaking } from "./speech.js";
import { copyToClipboard } from "./ui.js";
import { saveStoryHandoff } from "./storage.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderHighlightedText(sourceText, tactics) {
  if (!sourceText) return "";
  let html = escapeHtml(sourceText);
  const phrases = (tactics || [])
    .map((t) => String(t.phrase || "").trim())
    .filter((p) => p.length >= 4);

  const unique = [...new Set(phrases)].sort((a, b) => b.length - a.length);
  for (const phrase of unique) {
    const escapedPhrase = escapeHtml(phrase);
    const re = new RegExp(escapedPhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    html = html.replace(
      re,
      (match) => `<mark class="tactic-mark">${match}</mark>`
    );
  }
  return html;
}

export function getMeterColorForScore(score) {
  if (score >= 65) return "#D92D45";
  if (score >= 30) return "#E39A12";
  return "#1E9E6A";
}

export function renderResultPanel(container, { result, sourceText = "", didMask = false, usedFallback = false }) {
  if (!container || !result) return;

  stopSpeaking();
  const meta = VERDICT_META[result.risk_level] || VERDICT_META.Medium;
  const verdictCardClass =
    result.risk_level === "Critical"
      ? "verdict-card-critical"
      : result.risk_level === "High"
        ? "verdict-card-high"
        : result.risk_level === "Low"
          ? "verdict-card-low"
          : "verdict-card-medium";

  const show1930 =
    result.risk_level === "High" ||
    result.risk_level === "Critical" ||
    result.already_paid_or_shared;

  const familyText =
    result.family_message ||
    `URGENT: I may be facing a ${result.scam_category}. I am pausing before paying. Can you call me now?`;

  const shareText = `${familyText}\n\nChecked with Ruko.`;

  const tacticsChips = (result.manipulation_tactics || [])
    .map(
      (t) =>
        `<span class="chip-btn" style="cursor:default; min-height:44px; padding:6px 12px;">${escapeHtml(
          t.tactic
        )}: "${escapeHtml(t.phrase)}"</span>`
    )
    .join("");

  const indicatorsHtml = (result.suspicious_indicators || [])
    .map(
      (item) =>
        `<li><strong>${escapeHtml(item.indicator)}</strong>${
          item.evidence ? ` — <em>"${escapeHtml(item.evidence)}"</em>` : ""
        }</li>`
    )
    .join("");

  const consequencesHtml = (result.possible_consequences || [])
    .map((c) => `<li>${escapeHtml(c)}</li>`)
    .join("");

  const recsList = (result.safety_recommendations || []).slice(0, 4);
  const recsHtml = recsList
    .map(
      (r, idx) =>
        `<li class="speak-step-item" data-speak-step="${idx + 1}">${escapeHtml(r)}</li>`
    )
    .join("");

  const confidencePct = Math.round((Number(result.confidence) || 0.7) * 100);
  const saathiLabel =
    meta.owl === "happy"
      ? "Saathi shield happy with thumbs up"
      : "Saathi shield alert with raised eyebrows";

  container.hidden = false;
  container.innerHTML = `
    <div class="card stack-md" id="ruko-result-card">
      ${
        didMask
          ? `<div class="card card-saffron res-stagger" role="status" style="padding:12px 16px;">
              <strong>Privacy check:</strong> We hid possible OTP, card or Aadhaar details before checking. Never type them here.
            </div>`
          : ""
      }

      ${
        usedFallback
          ? `<div class="card card-lilac res-stagger" role="status" style="padding:12px 16px;">
              <strong>Quick check using known scam signs.</strong> Live AI is offline right now, so Ruko checked using trusted safety rules.
            </div>`
          : ""
      }

      <div class="card ${verdictCardClass} res-stagger" style="padding:18px;">
        <div class="row-wrap" style="justify-content:space-between; align-items:flex-start;">
          <div class="row-wrap" style="gap:14px; align-items:flex-start;">
            ${getSaathiSvg(meta.owl, 74, saathiLabel)}
            <div>
              <div class="row-wrap" style="gap:10px; margin-bottom:6px;">
                ${getVerdictIconSvg(result.risk_level)}
                <span class="verdict-badge ${meta.badgeClass}">
                  <span>${escapeHtml(meta.label)}</span>
                </span>
              </div>
              <h2 style="margin-top:6px; margin-bottom:4px;">${escapeHtml(result.headline)}</h2>
              <p style="margin:0; font-weight:700; color:var(--navy);">
                Scam type: ${escapeHtml(result.scam_category)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div class="meter-shell res-stagger">
        <div class="meter-header">
          <strong>Risk level score</strong>
          <span class="tabular-nums" style="font-family:var(--font-display); font-size:1.35rem; font-weight:800;">
            <span id="ruko-meter-value">0</span> / 100
          </span>
        </div>
        <div
          class="meter-track"
          role="meter"
          aria-label="Risk score"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="${result.risk_score}"
        >
          <div class="meter-fill" id="ruko-meter-fill" style="background:var(--safe);"></div>
        </div>
      </div>

      <div class="grid-2 res-stagger">
        <div class="card card-mint" style="padding:16px;">
          <h3>What they may want</h3>
          <p><strong>Goal:</strong> ${escapeHtml(result.sender_intention)}</p>
          <p style="margin:0;"><strong>Asked action:</strong> ${escapeHtml(result.requested_action)}</p>
        </div>
        <div class="card" style="padding:16px; background:var(--warm);">
          <h3>What happens if someone obeys</h3>
          <ul style="margin:0; padding-left:20px;">
            ${consequencesHtml || "<li>Possible loss of money or account control.</li>"}
          </ul>
        </div>
      </div>

      ${
        sourceText
          ? `<div class="res-stagger">
              <h3>Highlighted pressure phrases</h3>
              <div class="highlighted-quote-box">${renderHighlightedText(
                sourceText,
                result.manipulation_tactics
              )}</div>
            </div>`
          : ""
      }

      <div class="card card-saffron res-stagger" style="padding:18px;">
        <h3>Do this now</h3>
        <p class="speak-step-item" data-speak-step="0">${escapeHtml(result.explanation)}</p>
        <ol style="margin:0; padding-left:22px; font-weight:700;">
          ${recsHtml}
        </ol>
      </div>

      <div class="why-details res-stagger">
        <button
          type="button"
          class="why-summary-btn"
          id="why-toggle-btn"
          aria-expanded="false"
          aria-controls="why-details-panel"
        >
          <span>Why we say this (tap for full details)</span>
          <span id="why-toggle-arrow" aria-hidden="true">+</span>
        </button>
        <div id="why-details-panel" class="why-details-body" hidden>
          ${
            tacticsChips
              ? `<div style="margin-bottom:14px;">
                  <h3>Tricks spotted</h3>
                  <div class="chip-row">${tacticsChips}</div>
                </div>`
              : ""
          }
          ${
            indicatorsHtml
              ? `<div style="margin-bottom:14px;">
                  <h3>Warning signs found</h3>
                  <ul style="margin:0; padding-left:20px;">${indicatorsHtml}</ul>
                </div>`
              : ""
          }
          <p class="muted-note" style="margin:0;">
            Confidence: <strong class="tabular-nums">${confidencePct}%</strong> — ${escapeHtml(
              result.uncertainty
            )}
          </p>
        </div>
      </div>

      <div class="row-wrap res-stagger">
        <button type="button" class="btn btn-outline" id="res-read-btn">Read aloud</button>
        ${
          show1930
            ? `<a href="tel:1930" class="btn btn-safe btn-pulse-1930">Call 1930</a>`
            : ""
        }
        <a href="rescue.html" class="btn btn-danger">Open Rescue Plan</a>
        <a href="story.html" class="btn btn-primary" id="res-story-btn">See the story replay</a>
      </div>

      <div class="card card-family res-stagger" style="padding:18px;">
        <h3>Send family alert</h3>
        <p style="margin-bottom:10px;">${escapeHtml(familyText)}</p>
        <div class="row-wrap">
          <a
            href="https://wa.me/?text=${encodeURIComponent(shareText)}"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-safe"
          >WhatsApp</a>
          <a href="sms:?body=${encodeURIComponent(shareText)}" class="btn btn-outline">SMS</a>
          <button type="button" class="btn btn-outline" id="res-copy-family-btn">Copy</button>
          <button type="button" class="btn btn-family" id="res-share-btn">Share</button>
        </div>
      </div>
    </div>
  `;

  // Staggered section reveal once
  const staggerEls = Array.from(container.querySelectorAll(".res-stagger"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    staggerEls.forEach((el) => el.classList.add("is-shown"));
  } else {
    staggerEls.forEach((el, idx) => {
      setTimeout(() => {
        el.classList.add("is-shown");
      }, idx * 75);
    });
  }

  // Animated risk meter 0 -> score with smooth green -> amber -> red colour shift
  const fillEl = container.querySelector("#ruko-meter-fill");
  const valEl = container.querySelector("#ruko-meter-value");
  const targetScore = Math.max(0, Math.min(100, Number(result.risk_score) || 0));

  if (reducedMotion) {
    fillEl.style.transform = `scaleX(${targetScore / 100})`;
    fillEl.style.background = getMeterColorForScore(targetScore);
    valEl.textContent = String(targetScore);
  } else {
    requestAnimationFrame(() => {
      fillEl.style.transform = `scaleX(${targetScore / 100})`;
    });
    const start = performance.now();
    const duration = 700;
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const current = Math.round(targetScore * p);
      valEl.textContent = String(current);
      fillEl.style.background = getMeterColorForScore(current);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Tap-to-expand "Why we say this"
  const whyBtn = container.querySelector("#why-toggle-btn");
  const whyPanel = container.querySelector("#why-details-panel");
  const whyArrow = container.querySelector("#why-toggle-arrow");
  whyBtn?.addEventListener("click", () => {
    const nextOpen = whyPanel.hidden;
    whyPanel.hidden = !nextOpen;
    whyBtn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    if (whyArrow) whyArrow.textContent = nextOpen ? "−" : "+";
  });

  // Read aloud highlighting each step sequentially as spoken
  const readBtn = container.querySelector("#res-read-btn");
  let isReading = false;
  const clearHighlights = () => {
    container.querySelectorAll("[data-speak-step]").forEach((el) => el.classList.remove("is-speaking"));
  };

  readBtn?.addEventListener("click", () => {
    if (isReading) {
      stopSpeaking();
      isReading = false;
      clearHighlights();
      readBtn.textContent = "Read aloud";
      return;
    }

    const spokenParts = [
      `${meta.label}. ${result.headline}. Scam type: ${result.scam_category}. ${result.explanation}`,
      ...recsList,
    ];
    isReading = true;
    readBtn.textContent = "Stop reading";

    speakSequence(spokenParts, {
      onStepStart: (stepIdx) => {
        clearHighlights();
        const target = container.querySelector(`[data-speak-step="${stepIdx}"]`);
        if (target) target.classList.add("is-speaking");
      },
      onEnd: () => {
        isReading = false;
        clearHighlights();
        if (readBtn) readBtn.textContent = "Read aloud";
      },
    });
  });

  container.querySelector("#res-copy-family-btn").addEventListener("click", () => {
    copyToClipboard(shareText, "Family alert copied.");
  });

  container.querySelector("#res-share-btn").addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Ruko Scam Alert", text: shareText });
        return;
      } catch {
        // user cancelled or unsupported -> copy fallback
      }
    }
    copyToClipboard(shareText, "Share text copied.");
  });

  container.querySelector("#res-story-btn").addEventListener("click", () => {
    saveStoryHandoff({
      text: sourceText,
      scam_category: result.scam_category,
      summary: result.headline,
      stop_step_index: result.stop_step_index ?? 2,
      story_steps: result.story_steps || [],
    });
  });

  container.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
}
