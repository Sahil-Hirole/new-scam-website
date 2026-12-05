import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CallCoachPanel } from "../components/CallCoachPanel";
import {
  CheckIcon,
  PhoneIcon,
  ShieldIcon,
  ShieldXIcon,
  SpeakerIcon,
  SpinnerIcon,
  StopSquareIcon,
  XIcon,
} from "../components/Icons";
import { ResultCard } from "../components/ResultCard";
import { RiskMeter } from "../components/RiskMeter";
import {
  HELPLINE_NUMBER,
  LIVE_CALL_COPY,
  LIVE_CALL_QUESTIONS,
} from "../constants";
import { analyzePossibleScam } from "../lib/gemini";
import {
  isSpeechSynthesisSupported,
  speakIndianEnglish,
  stopSpeaking,
} from "../lib/speech";
import { loadPrimaryTrustedPerson, sanitizeTelHref } from "../lib/trustedContact";
import type { CheckResult, Screen } from "../types";

interface LiveCallProps {
  onCheckCompleted: (
    rawText: string,
    linkText: string,
    result: CheckResult
  ) => void;
  onNavigate?: (screen: Screen) => void;
}

export function LiveCall({ onCheckCompleted, onNavigate }: LiveCallProps) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [callNotes, setCallNotes] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [deepResult, setDeepResult] = useState<CheckResult | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const totalQuestions = LIVE_CALL_QUESTIONS.length;
  const riskScore = Math.min(
    100,
    LIVE_CALL_QUESTIONS.reduce(
      (sum, q) => sum + (answers[q.id] === true ? q.weight : 0),
      0
    )
  );

  const isHighRiskAlert = riskScore >= 70;
  const allQuestionsDone = stepIndex >= totalQuestions;

  function handleAnswer(yes: boolean) {
    const currentQ = LIVE_CALL_QUESTIONS[stepIndex];
    if (!currentQ) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: yes }));
    setStepIndex((prev) => prev + 1);
  }

  function handleBackQuestion() {
    if (stepIndex > 0) {
      const prevQ = LIVE_CALL_QUESTIONS[stepIndex - 1];
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[prevQ.id];
        return next;
      });
      setStepIndex((prev) => prev - 1);
    }
  }

  function handleRestart() {
    stopSpeaking();
    setIsSpeaking(false);
    setSpeechNotice(null);
    setAnswers({});
    setStepIndex(0);
    setShowFollowUpForm(false);
    setCallNotes("");
    setDeepResult(null);
    setSubmittedSummary("");
  }

  function handleReadAlertAloud() {
    if (!isSpeechSynthesisSupported()) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please follow the 4 steps above."
      );
      return;
    }

    setSpeechNotice(null);
    const ok = speakIndianEnglish(
      LIVE_CALL_COPY.alertReadAloudText,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false),
      () => {
        setIsSpeaking(false);
        setSpeechNotice(
          "Could not play voice on this phone. Please follow the 4 steps above."
        );
      }
    );

    if (!ok) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please follow the 4 steps above."
      );
    }
  }

  async function handleSubmitFollowUp(e: FormEvent) {
    e.preventDefault();
    if (isAnalyzing) return;

    const yesSummary = LIVE_CALL_QUESTIONS.filter((q) => answers[q.id] === true)
      .map((q) => `Yes: ${q.question}`)
      .join(" ");

    const combinedText = [
      yesSummary,
      callNotes.trim() ? `Caller details: ${callNotes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (!combinedText.trim()) return;

    setIsAnalyzing(true);
    const analysis = await analyzePossibleScam({ text: combinedText });
    setSubmittedSummary(analysis.maskedText);
    setDeepResult(analysis.result);
    setIsAnalyzing(false);
    onCheckCompleted(analysis.maskedText, "", analysis.result);
  }

  if (deepResult) {
    return (
      <div className="space-y-6">
        <h1
          className="text-[30px] sm:text-[36px] font-extrabold tracking-tight leading-tight"
          style={{ color: "var(--ink)" }}
        >
          Call check result
        </h1>
        <ResultCard
          result={deepResult}
          originalText={submittedSummary}
          onCheckAnother={handleRestart}
          onOpenRecovery={onNavigate ? () => onNavigate("emergency") : undefined}
          onManageTrusted={onNavigate ? () => onNavigate("family") : undefined}
        />
      </div>
    );
  }

  // Full-screen Signal red alert with subtle darker radial vignette at the edges
  if (isHighRiskAlert && !showFollowUpForm) {
    return (
      <section
        role="alert"
        aria-live="assertive"
        className="fs-live-alert p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-4">
          <div
            className="w-16 h-16 rounded-[16px] bg-white flex items-center justify-center"
            style={{ color: "var(--red)" }}
          >
            <ShieldXIcon className="w-10 h-10" />
          </div>
          <h1 className="text-[48px] sm:text-[60px] font-extrabold leading-none tracking-tight">
            {LIVE_CALL_COPY.alertTitle}
          </h1>
          <p className="text-[24px] sm:text-[28px] font-bold leading-tight">
            {LIVE_CALL_COPY.alertSubtitle}
          </p>
        </div>

        {/* Four numbered action rows on translucent white-10% panels */}
        <ol className="space-y-3">
          {LIVE_CALL_COPY.alertSteps.map((step, i) => (
            <li
              key={i}
              className="rounded-[14px] px-4 py-3.5 flex items-center gap-3.5 text-[1.15rem] font-bold"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.12)" }}
            >
              <span
                className="shrink-0 w-9 h-9 rounded-full bg-white flex items-center justify-center font-extrabold tabular-nums"
                style={{ color: "var(--red)" }}
              >
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        {/* White Call 1930 button with red text and soft pulsing ring */}
        <div className="space-y-3 pt-1">
          <a
            href={`tel:${HELPLINE_NUMBER}`}
            className="w-full min-h-[64px] px-6 py-4 rounded-[14px] bg-white text-[1.2rem] font-extrabold flex items-center justify-center gap-3 animate-alert-ring transition-colors"
            style={{ color: "var(--red)" }}
          >
            <PhoneIcon className="w-7 h-7 shrink-0" />
            <span>{LIVE_CALL_COPY.call1930Label}</span>
          </a>

          {(() => {
            const trusted = loadPrimaryTrustedPerson();
            const trustedTel = trusted ? sanitizeTelHref(trusted.phone) : "";
            if (!trusted || !trustedTel) return null;
            return (
              <a
                href={trustedTel}
                className="w-full min-h-[56px] px-5 py-3 rounded-[14px] text-white border-2 border-white font-bold flex items-center justify-center gap-2.5 transition-colors"
                style={{ backgroundColor: "var(--navy)" }}
              >
                <PhoneIcon className="w-6 h-6 shrink-0" />
                <span>
                  Call {trusted.name.trim() || "trusted family member"}
                </span>
              </a>
            );
          })()}

          <CallCoachPanel variant="on-red" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleReadAlertAloud}
              className="min-h-[56px] px-5 py-3 rounded-[14px] text-white border-2 border-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.14)" }}
            >
              <SpeakerIcon className="w-6 h-6 shrink-0" />
              <span>{LIVE_CALL_COPY.readAloudLabel}</span>
            </button>

            {isSpeaking ? (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsSpeaking(false);
                }}
                className="min-h-[56px] px-5 py-3 rounded-[14px] bg-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
                style={{ color: "var(--ink)" }}
              >
                <StopSquareIcon className="w-5 h-5 shrink-0" />
                <span>Stop reading</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsSpeaking(false);
                  setShowFollowUpForm(true);
                }}
                className="min-h-[56px] px-5 py-3 rounded-[14px] text-white border-2 border-white font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                style={{ backgroundColor: "rgba(255, 255, 255, 0.14)" }}
              >
                <span>{LIVE_CALL_COPY.tellMoreLabel}</span>
              </button>
            )}
          </div>

          {isSpeaking && (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setIsSpeaking(false);
                setShowFollowUpForm(true);
              }}
              className="w-full min-h-[56px] px-5 py-3 rounded-[14px] text-white border-2 border-white font-bold cursor-pointer transition-colors"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.14)" }}
            >
              {LIVE_CALL_COPY.tellMoreLabel}
            </button>
          )}

          {speechNotice && (
            <p
              className="rounded-[14px] bg-white px-4 py-3 font-bold"
              style={{ color: "var(--ink)" }}
            >
              {speechNotice}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="w-full min-h-[52px] px-4 py-2.5 rounded-[14px] bg-transparent text-white border-[1.5px] border-white/80 font-bold cursor-pointer transition-colors"
        >
          Start questions again
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1
          className="text-[34px] sm:text-[42px] font-extrabold tracking-tight leading-tight"
          style={{ color: "var(--ink)" }}
        >
          {LIVE_CALL_COPY.title}
        </h1>
        <div className="fs-card py-4 flex items-start gap-3.5">
          <div
            className="shrink-0 w-10 h-10 rounded-[12px] flex items-center justify-center"
            style={{
              backgroundColor: "var(--green-tint)",
              color: "var(--green)",
            }}
          >
            <ShieldIcon className="w-6 h-6" />
          </div>
          <p className="font-bold leading-snug pt-1" style={{ color: "var(--ink)" }}>
            {LIVE_CALL_COPY.reassurance}
          </p>
        </div>
      </div>

      {/* Live risk meter */}
      <RiskMeter score={riskScore} compact />

      {/* Big "What should I say?" Call Coach */}
      <CallCoachPanel />

      {!allQuestionsDone && !showFollowUpForm ? (
        <div className="fs-card space-y-6">
          <div className="flex items-center justify-between gap-2 font-bold">
            <span className="tabular-nums" style={{ color: "var(--ink-2)" }}>
              Question {stepIndex + 1} of {totalQuestions}
            </span>
            <div className="flex gap-1.5" aria-hidden="true">
              {LIVE_CALL_QUESTIONS.map((q, idx) => (
                <span
                  key={q.id}
                  className="h-2.5 w-6 rounded-full"
                  style={{
                    backgroundColor:
                      idx < stepIndex
                        ? "var(--green)"
                        : idx === stepIndex
                          ? "var(--navy)"
                          : "var(--track)",
                  }}
                />
              ))}
            </div>
          </div>

          <h2
            className="text-[26px] sm:text-[30px] font-extrabold tracking-tight leading-snug"
            style={{ color: "var(--ink)" }}
          >
            {LIVE_CALL_QUESTIONS[stepIndex].question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleAnswer(true)}
              className="fs-btn-danger min-h-[64px] px-6 py-4 text-[1.2rem] flex items-center justify-center gap-3 cursor-pointer"
            >
              <CheckIcon className="w-7 h-7 shrink-0" />
              <span>Yes</span>
            </button>

            <button
              type="button"
              onClick={() => handleAnswer(false)}
              className="fs-btn-call min-h-[64px] px-6 py-4 text-[1.2rem] flex items-center justify-center gap-3 cursor-pointer"
            >
              <XIcon className="w-7 h-7 shrink-0" />
              <span>No</span>
            </button>
          </div>

          {stepIndex > 0 && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
              style={{ borderTopColor: "var(--line)" }}
            >
              <button
                type="button"
                onClick={handleBackQuestion}
                className="fs-btn-secondary px-5 py-2.5 cursor-pointer"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="fs-btn-secondary px-5 py-2.5 cursor-pointer"
              >
                Start over
              </button>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmitFollowUp} className="fs-card space-y-5">
          {isHighRiskAlert && (
            <div
              className="rounded-[16px] border p-4 sm:p-5 font-bold space-y-3"
              style={{
                backgroundColor: "var(--red-tint)",
                borderColor: "var(--red-line)",
                color: "var(--ink)",
              }}
            >
              <p>
                {LIVE_CALL_COPY.alertTitle} {LIVE_CALL_COPY.alertSubtitle}
              </p>
              <a
                href={`tel:${HELPLINE_NUMBER}`}
                className="fs-btn-call inline-flex items-center justify-center min-h-[52px] px-5 py-2.5 gap-2"
              >
                <PhoneIcon className="w-5 h-5 shrink-0" />
                <span>{LIVE_CALL_COPY.call1930Label}</span>
              </a>
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="live-call-details"
              className="block font-bold"
              style={{ color: "var(--ink)" }}
            >
              {LIVE_CALL_COPY.followUpLabel}
            </label>
            <textarea
              id="live-call-details"
              rows={4}
              value={callNotes}
              onChange={(e) => setCallNotes(e.target.value)}
              placeholder={LIVE_CALL_COPY.followUpPlaceholder}
              className="w-full rounded-[14px] border-[1.5px] p-4 leading-relaxed"
              style={{
                backgroundColor: "var(--page)",
                borderColor: "var(--line)",
                color: "var(--ink)",
              }}
            />
          </div>

          <div aria-live="polite">
            {isAnalyzing && (
              <div
                className="rounded-[14px] border p-4 font-bold flex items-center gap-3"
                style={{
                  borderColor: "var(--blue)",
                  backgroundColor: "var(--blue-tint)",
                  color: "var(--ink)",
                }}
              >
                <SpinnerIcon
                  className="w-5 h-5 shrink-0"
                  style={{ color: "var(--navy)" }}
                />
                <span>Checking. Please do not send any money while we check.</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={isAnalyzing}
              className="fs-btn-primary flex-1 px-5 py-3 cursor-pointer"
            >
              Check this call now
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="fs-btn-secondary px-5 py-3 min-h-[56px] cursor-pointer"
            >
              Start over
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
