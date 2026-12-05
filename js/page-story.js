import { SAMPLE_MESSAGES } from "./config.js";
import { getStoryStageSvg } from "./mascot.js";
import { initSharedChrome, showToast } from "./ui.js";
import { speakText } from "./speech.js";
import { buildStoryReplay } from "./api.js";
import { readStoryHandoff } from "./storage.js";

initSharedChrome("story");

const storyInput = document.getElementById("story-input");
const buildBtn = document.getElementById("story-build-btn");
const outMount = document.getElementById("story-output-mount");
const chipsMount = document.getElementById("story-sample-chips");

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderStoryResult(story, didMask = false, usedFallback = false) {
  const stopIdx =
    typeof story.stop_step_index === "number"
      ? Math.max(0, Math.min(3, story.stop_step_index))
      : 2;

  const stepsHtml = (story.story_steps || [])
    .slice(0, 4)
    .map((step, i) => {
      const isStop = i === stopIdx;
      return `
        <article class="story-card ${isStop ? "is-stop-step" : ""}">
          <div class="row-wrap" style="justify-content:space-between; margin-bottom:10px;">
            <div class="row-wrap" style="gap:10px;">
              ${getStoryStageSvg(i)}
              <div>
                <span style="font-size:0.82rem; font-weight:700; color:var(--indigo-soft);">Step ${i + 1} of 4</span>
                <h3 style="margin:0;">${escapeHtml(step.stage)}</h3>
              </div>
            </div>
            ${isStop ? `<span class="stop-here-badge">STOP HERE</span>` : ""}
          </div>
          <p><strong>What was said:</strong> "${escapeHtml(step.what_was_said)}"</p>
          <p><strong>Scammer's goal:</strong> ${escapeHtml(step.goal)}</p>
          <p><strong>Why it is a warning sign:</strong> ${escapeHtml(step.why_suspicious)}</p>
          <p style="margin:0; font-weight:700; color:var(--teal-dark);"><strong>What to do:</strong> ${escapeHtml(step.what_to_do)}</p>
        </article>
      `;
    })
    .join("");

  outMount.hidden = false;
  outMount.innerHTML = `
    <div class="card stack-md">
      ${
        didMask
          ? `<div class="card card-saffron" style="padding:12px 16px;">We hid possible OTP, card or Aadhaar details before checking. Never type them here.</div>`
          : ""
      }
      ${
        usedFallback
          ? `<div class="card card-lilac" style="padding:12px 16px;">Quick check using known scam signs.</div>`
          : ""
      }
      <div>
        <h2>${escapeHtml(story.scam_category || "Scam Story Breakdown")}</h2>
        <p style="margin:0;">${escapeHtml(story.summary || "")}</p>
      </div>
      <div class="story-grid">${stepsHtml}</div>
      <div class="row-wrap">
        <button type="button" class="btn btn-outline" id="story-read-btn">Read whole story aloud</button>
        <a href="check.html" class="btn btn-primary">Back to Check It</a>
        <a href="rescue.html" class="btn btn-danger">Open Rescue Plan</a>
      </div>
    </div>
  `;

  outMount.querySelector("#story-read-btn")?.addEventListener("click", () => {
    const narration = (story.story_steps || [])
      .map(
        (s, idx) =>
          `Step ${idx + 1}, ${s.stage}. ${idx === stopIdx ? "Stop here. " : ""}${s.what_was_said}. Goal: ${s.goal}. What to do: ${s.what_to_do}.`
      )
      .join(" ");
    speakText(narration);
  });

  outMount.scrollIntoView({ behavior: "smooth", block: "start" });
}

if (chipsMount) {
  chipsMount.innerHTML = SAMPLE_MESSAGES.slice(0, 5)
    .map(
      (s) =>
        `<button type="button" class="chip-btn" data-story-sample="${s.id}">${s.title}</button>`
    )
    .join("");

  chipsMount.querySelectorAll("[data-story-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sample = SAMPLE_MESSAGES.find(
        (s) => s.id === btn.getAttribute("data-story-sample")
      );
      if (sample) {
        storyInput.value = sample.text;
        storyInput.focus();
      }
    });
  });
}

document.getElementById("story-clear-btn")?.addEventListener("click", () => {
  storyInput.value = "";
  outMount.hidden = true;
});

buildBtn?.addEventListener("click", async () => {
  const text = storyInput.value.trim();
  if (!text) {
    showToast("Paste a message or pick a sample first.");
    return;
  }

  buildBtn.disabled = true;
  buildBtn.textContent = "Building 4-step story...";
  try {
    const out = await buildStoryReplay({ text });
    renderStoryResult(out.story, out.didMask, out.usedFallback);
  } finally {
    buildBtn.disabled = false;
    buildBtn.textContent = "Replay as 4-step story";
  }
});

// Check handoff from check.html
const handoff = readStoryHandoff();
if (handoff) {
  if (handoff.text) storyInput.value = handoff.text;
  if (Array.isArray(handoff.story_steps) && handoff.story_steps.length === 4) {
    renderStoryResult(handoff, false, false);
  }
}
