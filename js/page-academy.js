import { ACADEMY_CARDS, ACADEMY_QUIZ, FIVE_SAFETY_RULES } from "./config.js";
import { getOwlSvg, getScamIconSvg } from "./mascot.js";
import { initSharedChrome, launchConfetti } from "./ui.js";
import { speakText } from "./speech.js";
import { getQuizProgress, saveQuizProgress } from "./storage.js";

initSharedChrome("academy");

// 10 Illustrated Scam Cards
let deckIndex = 0;
const deckMount = document.getElementById("deck-card-mount");
const deckCounter = document.getElementById("deck-counter");
const deckChips = document.getElementById("deck-nav-chips");

function renderDeck() {
  const card = ACADEMY_CARDS[deckIndex];
  deckCounter.textContent = `Card ${deckIndex + 1} of ${ACADEMY_CARDS.length}`;
  deckMount.innerHTML = `
    <div class="row-wrap" style="gap:12px; margin-bottom:10px;">
      ${getScamIconSvg(card.id)}
      <h3 style="margin:0;">${card.title}</h3>
    </div>
    <p><strong>The trick:</strong> ${card.trick}</p>
    <p><strong>The truth:</strong> ${card.rule}</p>
    <p style="margin:0; font-weight:700; color:var(--teal-dark);"><strong>What would you do?</strong> ${card.action}</p>
  `;

  deckChips.querySelectorAll("[data-deck-idx]").forEach((btn) => {
    btn.classList.toggle("is-selected", Number(btn.getAttribute("data-deck-idx")) === deckIndex);
  });
}

if (deckChips) {
  deckChips.innerHTML = ACADEMY_CARDS.map(
    (c, idx) =>
      `<button type="button" class="chip-btn" data-deck-idx="${idx}" style="min-width:52px; min-height:52px; padding:8px 14px;">${idx + 1}</button>`
  ).join("");
  deckChips.querySelectorAll("[data-deck-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      deckIndex = Number(btn.getAttribute("data-deck-idx"));
      renderDeck();
    });
  });
}

document.getElementById("deck-prev-btn")?.addEventListener("click", () => {
  deckIndex = (deckIndex - 1 + ACADEMY_CARDS.length) % ACADEMY_CARDS.length;
  renderDeck();
});

document.getElementById("deck-next-btn")?.addEventListener("click", () => {
  deckIndex = (deckIndex + 1) % ACADEMY_CARDS.length;
  renderDeck();
});

document.getElementById("deck-read-btn")?.addEventListener("click", () => {
  const c = ACADEMY_CARDS[deckIndex];
  speakText(`${c.title}. The trick: ${c.trick} The truth: ${c.rule} What to do: ${c.action}`);
});

renderDeck();

// 5-Question Quiz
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
    launchConfetti();
    quizMount.innerHTML = `
      <div class="card card-mint" style="text-align:center;">
        <div style="display:flex; justify-content:center; margin-bottom:10px;">
          ${getOwlSvg("happy", 80, "Happy Ruko owl celebrating")}
        </div>
        <h3>You scored ${score} out of ${ACADEMY_QUIZ.length}!</h3>
        <p>${
          score >= 4
            ? "Great job! Share this quiz with your parents or children so the whole family stays protected."
            : "Good practice! Review the 10 scam cards above and try once more."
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

  quizMount.innerHTML = `
    <div class="card" id="quiz-question-card" style="background:var(--cream);">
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
      fbEl.className = `card section-gap ${right ? "card-mint" : "card-saffron"}`;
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
