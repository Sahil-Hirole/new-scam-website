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
        <h1
          className="text-[34px] sm:text-[42px] font-extrabold tracking-tight leading-tight"
          style={{ color: "var(--ink)" }}
        >
          Learn the common scams
        </h1>
        <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
          Read these simple examples so you can spot a scam early.
        </p>
      </div>

      {/* (a) Six scam guides in a clean 2-column grid on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SCAM_GUIDES.map((guide) => (
          <article key={guide.id} className="fs-card space-y-3">
            <h2
              className="text-[24px] font-extrabold tracking-tight"
              style={{ color: "var(--navy)" }}
            >
              {guide.title}
            </h2>
            <div className="space-y-2 leading-relaxed" style={{ color: "var(--ink)" }}>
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
              <p
                className="rounded-[14px] border p-3.5 font-bold"
                style={{
                  backgroundColor: "var(--page)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              >
                What to do: {guide.whatToDo}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* (b) Scam or Not? Quiz */}
      <section
        className="space-y-5 pt-6 border-t"
        style={{ borderTopColor: "var(--line)" }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2
            className="text-[26px] sm:text-[32px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            Scam or Not? Quiz
          </h2>
          <span
            className="font-mono font-bold tabular-nums"
            style={{ color: "var(--navy)" }}
          >
            Score: {correctCount} / {QUIZ_SCENARIOS.length}
          </span>
        </div>

        {answeredCount === QUIZ_SCENARIOS.length && (
          <div
            aria-live="polite"
            className="rounded-[20px] border-2 p-5 font-bold"
            style={{
              borderColor: "var(--green)",
              backgroundColor: "var(--green-tint)",
              color: "var(--ink)",
            }}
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
              <div key={item.id} className="fs-card space-y-4">
                <p className="font-bold leading-relaxed" style={{ color: "var(--ink)" }}>
                  <span className="tabular-nums">{idx + 1}.</span> {item.prompt}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setQuizAnswers((prev) => ({ ...prev, [item.id]: "SCAM" }))
                    }
                    aria-pressed={chosen === "SCAM"}
                    className="min-h-[52px] px-4 py-3 rounded-[14px] font-bold border-[1.5px] cursor-pointer transition-colors"
                    style={
                      chosen === "SCAM"
                        ? {
                            backgroundColor: "var(--red)",
                            borderColor: "var(--red)",
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: "#FFFFFF",
                            borderColor: "var(--red-line)",
                            color: "var(--red)",
                          }
                    }
                  >
                    Scam
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setQuizAnswers((prev) => ({ ...prev, [item.id]: "SAFE" }))
                    }
                    aria-pressed={chosen === "SAFE"}
                    className="min-h-[52px] px-4 py-3 rounded-[14px] font-bold border-[1.5px] cursor-pointer transition-colors"
                    style={
                      chosen === "SAFE"
                        ? {
                            backgroundColor: "var(--green)",
                            borderColor: "var(--green)",
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: "#FFFFFF",
                            borderColor: "var(--green)",
                            color: "var(--green)",
                          }
                    }
                  >
                    Not a scam
                  </button>
                </div>

                {chosen && (
                  <div
                    aria-live="polite"
                    className="rounded-[14px] p-4 border flex items-start gap-3"
                    style={
                      isCorrect
                        ? {
                            backgroundColor: "var(--green-tint)",
                            borderColor: "var(--green)",
                            color: "var(--ink)",
                          }
                        : {
                            backgroundColor: "var(--red-tint)",
                            borderColor: "var(--red-line)",
                            color: "var(--ink)",
                          }
                    }
                  >
                    {isCorrect ? (
                      <CheckIcon
                        className="w-6 h-6 shrink-0 mt-0.5"
                        style={{ color: "var(--green)" }}
                      />
                    ) : (
                      <XIcon
                        className="w-6 h-6 shrink-0 mt-0.5"
                        style={{ color: "var(--red)" }}
                      />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold">
                        {isCorrect ? "Correct" : "Incorrect"}
                      </p>
                      <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
                        {item.feedback}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* (c) Family safe word tip, Share with a parent on WhatsApp, and 5 simple rules */}
      <section
        className="space-y-5 pt-6 border-t"
        style={{ borderTopColor: "var(--line)" }}
      >
        <div className="fs-card space-y-3">
          <h2
            className="text-[24px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {FAMILY_COPY.safeWordTitle}
          </h2>
          <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
            {FAMILY_COPY.safeWordBody}
          </p>
          <p className="font-bold leading-relaxed" style={{ color: "var(--ink)" }}>
            {FAMILY_COPY.safeWordExtra}
          </p>
        </div>

        <div className="fs-card space-y-4">
          <h2
            className="text-[24px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {FAMILY_COPY.shareTitle}
          </h2>
          <p
            className="rounded-[14px] border p-4 leading-relaxed"
            style={{
              backgroundColor: "var(--page)",
              borderColor: "var(--line)",
              color: "var(--ink)",
            }}
          >
            {FAMILY_COPY.whatsappShareMessage}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fs-btn-call px-5 py-3 flex items-center justify-center text-center"
            >
              {FAMILY_COPY.shareButton}
            </a>

            <button
              type="button"
              onClick={handleCopyFamilyTip}
              className="fs-btn-secondary px-5 py-3 min-h-[56px] flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {copiedFamily ? (
                <CheckIcon
                  className="w-5 h-5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
              ) : (
                <CopyIcon className="w-5 h-5 shrink-0" />
              )}
              <span>{copiedFamily ? "Message copied" : "Copy message"}</span>
            </button>
          </div>
        </div>

        <div className="fs-card space-y-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheckIcon
              className="w-7 h-7 shrink-0"
              style={{ color: "var(--green)" }}
            />
            <h2
              className="text-[24px] font-extrabold tracking-tight"
              style={{ color: "var(--ink)" }}
            >
              {FAMILY_COPY.fiveRulesTitle}
            </h2>
          </div>
          <ol className="space-y-2.5 list-decimal pl-6" style={{ color: "var(--ink)" }}>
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
