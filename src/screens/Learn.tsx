import { useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  ShieldCheckIcon,
  XIcon,
} from "../components/Icons";
import {
  FAMILY_COPY,
  FIVE_SAFETY_RULES,
  QUIZ_SCENARIOS,
  SCAM_GUIDES,
} from "../constants";

export function Learn() {
  const [quizAnswers, setQuizAnswers] = useState<
    Record<string, "SCAM" | "SAFE">
  >({});
  const [copiedFamily, setCopiedFamily] = useState(false);

  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = QUIZ_SCENARIOS.filter(
    (q) => quizAnswers[q.id] === q.answer
  ).length;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    FAMILY_COPY.whatsappShareMessage
  )}`;

  async function handleCopyFamilyTip() {
    try {
      await navigator.clipboard.writeText(FAMILY_COPY.whatsappShareMessage);
      setCopiedFamily(true);
      window.setTimeout(() => setCopiedFamily(false), 4000);
    } catch {
      setCopiedFamily(true);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#0F1F2E]">
          Learn the common scams
        </h1>
        <p className="text-[#334155]">
          Read these simple examples so you can spot a scam early.
        </p>
      </div>

      {/* (a) Six scam guides in a clean 2-column grid on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SCAM_GUIDES.map((guide) => (
          <article
            key={guide.id}
            className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-3"
          >
            <h2 className="text-[24px] font-bold tracking-tight text-[#0B4F9E]">
              {guide.title}
            </h2>
            <div className="space-y-2 text-[#0F1F2E] leading-relaxed">
              <p>
                <span className="font-bold">How it starts:</span>{" "}
                {guide.howItStarts}
              </p>
              <p>
                <span className="font-bold">What they say:</span>{" "}
                {guide.whatTheySay}
              </p>
              <p>
                <span className="font-bold">The trick:</span> {guide.theTrick}
              </p>
              <p className="rounded-xl bg-[#F4F7F9] border border-[#D8E1EA] p-3.5 font-bold text-[#0B2545]">
                What to do: {guide.whatToDo}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* (b) Scam or Not? Quiz */}
      <section className="space-y-5 pt-4 border-t border-[#D8E1EA]">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0F1F2E]">
            Scam or Not? Quiz
          </h2>
          <span className="font-bold text-[#0B4F9E] tabular-nums">
            Score: {correctCount} / {QUIZ_SCENARIOS.length}
          </span>
        </div>

        {answeredCount === QUIZ_SCENARIOS.length && (
          <div
            aria-live="polite"
            className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 font-bold text-[#0F1F2E]"
          >
            You finished all {QUIZ_SCENARIOS.length} questions and got{" "}
            <span className="tabular-nums">{correctCount}</span> right. Share
            this quiz with your family so they stay safe too.
          </div>
        )}

        <div className="space-y-4">
          {QUIZ_SCENARIOS.map((item, idx) => {
            const chosen = quizAnswers[item.id];
            const isCorrect = chosen === item.answer;

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-4"
              >
                <p className="font-bold text-[#0F1F2E] leading-relaxed">
                  <span className="tabular-nums">{idx + 1}.</span> {item.prompt}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setQuizAnswers((prev) => ({ ...prev, [item.id]: "SCAM" }))
                    }
                    aria-pressed={chosen === "SCAM"}
                    className={`min-h-[54px] px-4 py-3 rounded-xl font-bold border-2 cursor-pointer transition-colors ${
                      chosen === "SCAM"
                        ? "bg-[#C0261C] border-[#C0261C] text-white"
                        : "bg-white border-[#C0261C] text-[#C0261C] hover:bg-[#FEF2F2]"
                    }`}
                  >
                    Scam
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setQuizAnswers((prev) => ({ ...prev, [item.id]: "SAFE" }))
                    }
                    aria-pressed={chosen === "SAFE"}
                    className={`min-h-[54px] px-4 py-3 rounded-xl font-bold border-2 cursor-pointer transition-colors ${
                      chosen === "SAFE"
                        ? "bg-[#1B6E3C] border-[#1B6E3C] text-white"
                        : "bg-white border-[#1B6E3C] text-[#1B6E3C] hover:bg-[#F0FDF4]"
                    }`}
                  >
                    Not a scam
                  </button>
                </div>

                {chosen && (
                  <div
                    aria-live="polite"
                    className={`rounded-xl p-4 border flex items-start gap-3 ${
                      isCorrect
                        ? "bg-[#F0FDF4] border-[#86EFAC] text-[#0F1F2E]"
                        : "bg-[#FEF2F2] border-[#FCA5A5] text-[#0F1F2E]"
                    }`}
                  >
                    {isCorrect ? (
                      <CheckIcon className="w-6 h-6 text-[#1B6E3C] shrink-0 mt-0.5" />
                    ) : (
                      <XIcon className="w-6 h-6 text-[#C0261C] shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold">
                        {isCorrect ? "Correct" : "Incorrect"}
                      </p>
                      <p className="leading-relaxed">{item.feedback}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* (c) Family safe word tip, Share with a parent on WhatsApp, and 5 simple rules */}
      <section className="space-y-5 pt-4 border-t border-[#D8E1EA]">
        <div className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-3">
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            {FAMILY_COPY.safeWordTitle}
          </h2>
          <p className="text-[#0F1F2E] leading-relaxed">
            {FAMILY_COPY.safeWordBody}
          </p>
          <p className="font-bold text-[#0F1F2E] leading-relaxed">
            {FAMILY_COPY.safeWordExtra}
          </p>
        </div>

        <div className="rounded-2xl border border-[#0B6E69] bg-white p-6 space-y-4">
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            {FAMILY_COPY.shareTitle}
          </h2>
          <p className="rounded-xl bg-[#F4F7F9] border border-[#D8E1EA] p-4 text-[#0F1F2E] leading-relaxed">
            {FAMILY_COPY.whatsappShareMessage}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[56px] px-5 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold flex items-center justify-center text-center transition-colors"
            >
              {FAMILY_COPY.shareButton}
            </a>

            <button
              type="button"
              onClick={handleCopyFamilyTip}
              className="min-h-[56px] px-5 py-3 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
            >
              {copiedFamily ? (
                <CheckIcon className="w-5 h-5 text-[#1B6E3C] shrink-0" />
              ) : (
                <CopyIcon className="w-5 h-5 shrink-0" />
              )}
              <span>{copiedFamily ? "Message copied" : "Copy message"}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheckIcon className="w-7 h-7 text-[#0B6E4F] shrink-0" />
            <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
              {FAMILY_COPY.fiveRulesTitle}
            </h2>
          </div>
          <ol className="space-y-2.5 list-decimal pl-6 text-[#0F1F2E]">
            {FIVE_SAFETY_RULES.map((rule, index) => (
              <li key={index} className="leading-relaxed">
                {rule}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
