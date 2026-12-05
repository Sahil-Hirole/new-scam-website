import { ACADEMY_CARDS, ACADEMY_QUIZ, FIVE_SAFETY_RULES } from "./config.js";
import { getSaathiSvg, getScamIconSvg } from "./mascot.js";
import { initSharedChrome, launchConfetti } from "./ui.js";
import { speakText } from "./speech.js";
import { getQuizProgress, saveQuizProgress } from "./storage.js";

initSharedChrome("academy");

// 10 Illustrated Scam Cards horizontal swipe/arrow carousel with expand/flip details
let deckIndex = 0;
const deckMount = document.getElementById("deck-card-mount");
const deckCounter = document.getElementById("deck-counter");
const deckChips = document.getElementById("deck-nav-chips");

function syncDeckUi() {
  if (deckCounter) {
    deckCounter.textContent = `Card ${deckIndex + 1} of ${ACADEMY_CARDS.length}`;
  }
  deckChips?.querySelectorAll("[data-deck-idx]").forEach((btn) => {
    btn.classList.toggle("is-selected", Number(btn.getAttribute("data-deck-idx")) === deckIndex);
  });
}

function scrollToDeckIndex(idx) {
  deckIndex = (idx + ACADEMY_CARDS.length) % ACADEMY_CARDS.length;
  syncDeckUi();
  const targetSlide = deckMount?.querySelector(`[data-slide-idx="${deckIndex}"]`);
  if (targetSlide && deckMount) {
    deckMount.scrollTo({
      left: targetSlide.offsetLeft - 4,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }
}

if (deckMount) {
  deckMount.innerHTML = ACADEMY_CARDS.map(
    (card, idx) => `
    <article class="scam-slide" data-slide-idx="${idx}">
      <div>
        <div class="row-wrap" style="gap:12px; margin-bottom:10px;">
          ${getScamIconSvg(card.id)}
          <h3 style="margin:0;">${card.title}</h3>
        </div>
        <p style="margin-bottom:8px;"><strong>The trick:</strong> ${card.trick}</p>
        <p style="margin-bottom:8px;"><strong>The truth:</strong> ${card.rule}</p>
        <div id="acad-detail-${idx}" class="scam-detail-panel" hidden>
          <p><strong>How it starts:</strong> ${card.starts}</p>
          <p><strong>What they say:</strong> "${card.theySay}"</p>
          <p><strong>The trick:</strong> ${card.trick}</p>
          <p style="color:var(--safe); font-weight:700;"><strong>What to do:</strong> ${card.action}</p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline"
        data-toggle-acad="${idx}"
        aria-expanded="false"
        aria-controls="acad-detail-${idx}"
        style="min-height:52px; padding:8px 14px;"
      >
        Flip for How it starts &amp; What to do
      </button>
    </article>
  `
  ).join("");

  deckMount.querySelectorAll("[data-toggle-acad]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.getAttribute("data-toggle-acad");
      const panel = document.getElementById(`acad-detail-${idx}`);
      if (!panel) return;
      const nextOpen = panel.hidden;
      panel.hidden = !nextOpen;
      btn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      btn.textContent = nextOpen ? "Hide full breakdown" : "Flip for How it starts & What to do";
    });
  });

  // Update active indicator when user swipes horizontally
  deckMount.addEventListener(
    "scroll",
    () => {
      const slides = Array.from(deckMount.querySelectorAll("[data-slide-idx]"));
      let closestIdx = 0;
      let minDist = Infinity;
      const scrollLeft = deckMount.scrollLeft;
      slides.forEach((slide, idx) => {
        const dist = Math.abs(slide.offsetLeft - scrollLeft);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });
      if (closestIdx !== deckIndex) {
        deckIndex = closestIdx;
        syncDeckUi();
      }
    },
    { passive: true }
  );
}

if (deckChips) {
  deckChips.innerHTML = ACADEMY_CARDS.map(
    (_c, idx) =>
      `<button type="button" class="chip-btn" data-deck-idx="${idx}" style="min-width:52px; min-height:52px; padding:8px 14px;">${idx + 1}</button>`
  ).join("");
  deckChips.querySelectorAll("[data-deck-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      scrollToDeckIndex(Number(btn.getAttribute("data-deck-idx")));
    });
  });
}

document.getElementById("deck-prev-btn")?.addEventListener("click", () => {
  scrollToDeckIndex(deckIndex - 1);
});

document.getElementById("deck-next-btn")?.addEventListener("click", () => {
  scrollToDeckIndex(deckIndex + 1);
});

document.getElementById("deck-read-btn")?.addEventListener("click", () => {
  const c = ACADEMY_CARDS[deckIndex];
  speakText(
    `${c.title}. How it starts: ${c.starts} What they say: ${c.theySay} The trick: ${c.trick} What to do: ${c.action}`
  );
});

syncDeckUi();

// 5-Question Quiz with Saathi mascot
const quizSaathiSlot = document.getElementById("quiz-saathi-slot");
if (quizSaathiSlot) {
  quizSaathiSlot.innerHTML = getSaathiSvg("calm", 56, "Saathi the shield mascot");
}

let qIdx = 0;
let score = 0;
let answeredCurrent = false;

const quizMount = document.getElementById("quiz-stage-mount");
const quizStepBadge = document.getElementById("quiz-step-badge");
const quizFill = document.getElementById("quiz-progress-fill");
const quizBestBadge = document.getElementById("quiz-best-badge");

function refreshBestBadge() {
  const saved = getQuizProgress();
  quizBestBadge.textContent = saved.completed
    ? `Saved best score: ${saved.bestScore} of ${ACADEMY_QUIZ.length}`
    : "Test yourself — 5 short real-life examples";
}

function renderQuiz() {
  refreshBestBadge();
  if (qIdx >= ACADEMY_QUIZ.length) {
    saveQuizProgress(score, ACADEMY_QUIZ.length);
    refreshBestBadge();
    quizStepBadge.textContent = "Quiz finished!";
    quizFill.style.transform = "scaleX(1)";
    quizFill.style.background = score >= 3 ? "var(--safe)" : "var(--amber)";
    if (score >= 3) launchConfetti();

    const expression = score >= 3 ? "happy" : "alert";
    const saathiMsg =
      score >= 3 ? "Happy Saathi shield giving thumbs up" : "Alert Saathi shield encouraging practice";

    quizMount.innerHTML = `
      <div class="card ${score >= 3 ? "verdict-card-low" : "verdict-card-medium"}" style="text-align:center;">
        <div style="display:flex; justify-content:center; margin-bottom:10px;">
          ${getSaathiSvg(expression, 86, saathiMsg)}
        </div>
        <h3>You scored ${score} out of ${ACADEMY_QUIZ.length}!</h3>
        <p>${
          score >= 4
            ? "Great job! Share this quiz with your parents or children so the whole family stays protected."
            : score >= 3
              ? "Good work! Review any missed card above and try once more."
              : "Good practice! Read the 10 scam cards above and play again so every trick feels easy to spot."
        }</p>
        <button type="button" class="btn btn-primary" id="quiz-retry-btn">Play quiz again</button>
      </div>
    `;
    quizMount.querySelector("#quiz-retry-btn")?.addEventListener("click", () => {
      qIdx = 0;
      score = 0;
      answeredCurrent = false;
      renderQuiz();
    });
    return;
  }

  const q = ACADEMY_QUIZ[qIdx];
  quizStepBadge.textContent = `Question ${qIdx + 1} of ${ACADEMY_QUIZ.length}`;
  quizFill.style.transform = `scaleX(${qIdx / ACADEMY_QUIZ.length})`;
  quizFill.style.background = "var(--blue)";

  quizMount.innerHTML = `
    <div class="card" id="quiz-question-card" style="background:var(--warm);">
      <p style="font-size:1.15rem; font-weight:700;">"${q.prompt}"</p>
      <div class="grid-2">
        <button type="button" class="btn btn-danger" data-quiz-choice="scam">Scam</button>
        <button type="button" class="btn btn-safe" data-quiz-choice="not_scam">Not a scam</button>
      </div>
      <div id="quiz-feedback" class="section-gap" hidden></div>
    </div>
  `;

  const cardEl = quizMount.querySelector("#quiz-question-card");
  const fbEl = quizMount.querySelector("#quiz-feedback");

  quizMount.querySelectorAll("[data-quiz-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (answeredCurrent) return;
      answeredCurrent = true;
      const choice = btn.getAttribute("data-quiz-choice");
      const right = choice === q.correctAnswer;

      if (right) {
        score += 1;
        launchConfetti();
      } else {
        cardEl.classList.add("is-shake");
      }

      fbEl.hidden = false;
      fbEl.className = `card section-gap ${right ? "verdict-card-low" : "verdict-card-medium"}`;
      fbEl.innerHTML = `
        <h3 style="margin:0 0 6px;">${right ? "Correct!" : "Watch out — here is why:"}</h3>
        <p>${q.explain}</p>
        <button type="button" class="btn btn-primary" id="quiz-next-btn">
          ${qIdx + 1 === ACADEMY_QUIZ.length ? "See my score" : "Next question"}
        </button>
      `;

      fbEl.querySelector("#quiz-next-btn").addEventListener("click", () => {
        qIdx += 1;
        answeredCurrent = false;
        renderQuiz();
      });
    });
  });
}

renderQuiz();

// 5 Safety Rules
const rulesList = document.getElementById("five-rules-list");
if (rulesList) {
  rulesList.innerHTML = FIVE_SAFETY_RULES.map((r) => `<li style="margin-bottom:8px;">${r}</li>`).join("");
}

document.getElementById("rules-read-btn")?.addEventListener("click", () => {
  speakText(`The 5 golden safety rules. ${FIVE_SAFETY_RULES.join(". ")}`);
});
