import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CallCoachPanel } from "../components/CallCoachPanel";
import {
  CheckIcon,
  PhoneIcon,
  ShieldIcon,
  ShieldXIcon,
  SpeakerIcon,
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
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#0F1F2E]">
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

  // Full-screen Signal red alert when score >= 70
  if (isHighRiskAlert && !showFollowUpForm) {
    return (
      <section
        role="alert"
        aria-live="assertive"
        className="rounded-[16px] bg-[#C0261C] text-white p-6 space-y-6 border-2 border-[#0F1F2E]"
      >
        <div className="space-y-3">
          <ShieldXIcon className="w-16 h-16 text-white" />
          <h1 className="text-[56px] sm:text-[64px] font-bold leading-none tracking-tight">
            {LIVE_CALL_COPY.alertTitle}
          </h1>
          <p className="text-[26px] font-bold leading-tight">
            {LIVE_CALL_COPY.alertSubtitle}
          </p>
        </div>

        {/* Four numbered action rows on translucent dark panels */}
        <ol className="space-y-3">
          {LIVE_CALL_COPY.alertSteps.map((step, i) => (
            <li
              key={i}
              className="rounded-[14px] bg-black/25 px-4 py-3.5 flex items-center gap-3 text-[1.2rem] font-bold"
            >
              <span className="shrink-0 w-9 h-9 rounded-full bg-white text-[#C0261C] flex items-center justify-center tabular-nums">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        {/* White Call 1930 button with soft pulsing ring (disabled under prefers-reduced-motion) */}
        <div className="space-y-3 pt-1">
          <a
            href={`tel:${HELPLINE_NUMBER}`}
            className="w-full min-h-[64px] px-6 py-4 rounded-[14px] bg-white hover:bg-[#F4F7F9] text-[#C0261C] text-[1.25rem] font-bold flex items-center justify-center gap-3 animate-alert-ring transition-colors"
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
                className="w-full min-h-[56px] px-5 py-3 rounded-[14px] bg-[#0B2545] hover:bg-[#133866] text-white border-2 border-white font-bold flex items-center justify-center gap-2.5 transition-colors"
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
              className="min-h-[56px] px-5 py-3 rounded-[14px] bg-black/25 hover:bg-black/40 text-white border-2 border-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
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
                className="min-h-[56px] px-5 py-3 rounded-[14px] bg-white text-[#0F1F2E] font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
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
                className="min-h-[56px] px-5 py-3 rounded-[14px] bg-black/25 hover:bg-black/40 text-white border-2 border-white font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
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
              className="w-full min-h-[56px] px-5 py-3 rounded-[14px] bg-black/25 hover:bg-black/40 text-white border-2 border-white font-bold cursor-pointer transition-colors"
            >
              {LIVE_CALL_COPY.tellMoreLabel}
            </button>
          )}

          {speechNotice && (
            <p className="rounded-[14px] bg-white text-[#0F1F2E] px-4 py-3 font-bold">
              {speechNotice}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="w-full min-h-[52px] px-4 py-2.5 rounded-[14px] bg-transparent hover:bg-black/20 text-white border-2 border-white/70 font-bold cursor-pointer"
        >
          Start questions again
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#0F1F2E] leading-tight">
          {LIVE_CALL_COPY.title}
        </h1>
        <div className="rounded-[16px] bg-white border-2 border-[#0B6E69] px-4 py-3.5 flex items-start gap-3 text-[#0F1F2E]">
          <ShieldIcon className="w-6 h-6 text-[#0B6E69] shrink-0 mt-0.5" />
          <p className="font-bold leading-snug">{LIVE_CALL_COPY.reassurance}</p>
        </div>
      </div>

      {/* Live risk meter */}
      <RiskMeter score={riskScore} compact />

      {/* Big "What should I say?" Call Coach */}
      <CallCoachPanel />

      {!allQuestionsDone && !showFollowUpForm ? (
        <div className="rounded-[16px] border-2 border-[#C5D0D8] bg-white p-5 sm:p-6 space-y-6">
          <div className="flex items-center justify-between gap-2 text-[#0F1F2E] font-bold">
            <span className="tabular-nums">
              Question {stepIndex + 1} of {totalQuestions}
            </span>
            <div className="flex gap-1.5" aria-hidden="true">
              {LIVE_CALL_QUESTIONS.map((q, idx) => (
                <span
                  key={q.id}
                  className={`h-2.5 w-6 rounded-full ${
                    idx < stepIndex
                      ? "bg-[#0B6E69]"
                      : idx === stepIndex
                        ? "bg-[#0F1F2E]"
                        : "bg-[#C5D0D8]"
                  }`}
                />
              ))}
            </div>
          </div>

          <h2 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0F1F2E] leading-snug">
            {LIVE_CALL_QUESTIONS[stepIndex].question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleAnswer(true)}
              className="min-h-[68px] px-6 py-4 rounded-[14px] bg-[#C0261C] hover:bg-[#991B1B] text-white text-[1.25rem] font-bold flex items-center justify-center gap-3 cursor-pointer transition-colors"
            >
              <CheckIcon className="w-7 h-7 shrink-0" />
              <span>Yes</span>
            </button>

            <button
              type="button"
              onClick={() => handleAnswer(false)}
              className="min-h-[68px] px-6 py-4 rounded-[14px] bg-[#084B48] hover:bg-[#0B6E69] text-white text-[1.25rem] font-bold flex items-center justify-center gap-3 cursor-pointer transition-colors"
            >
              <XIcon className="w-7 h-7 shrink-0" />
              <span>No</span>
            </button>
          </div>

          {stepIndex > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#C5D0D8]">
              <button
                type="button"
                onClick={handleBackQuestion}
                className="min-h-[52px] px-4 py-2 rounded-[14px] bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-[#C5D0D8] font-bold cursor-pointer"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[52px] px-4 py-2 rounded-[14px] bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-[#C5D0D8] font-bold cursor-pointer"
              >
                Start over
              </button>
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSubmitFollowUp}
          className="rounded-[16px] border-2 border-[#C5D0D8] bg-white p-5 sm:p-6 space-y-4"
        >
          {isHighRiskAlert && (
            <div className="rounded-[14px] bg-[#FEF2F2] border-2 border-[#C0261C] p-4 text-[#0F1F2E] font-bold space-y-2">
              <p>
                {LIVE_CALL_COPY.alertTitle} {LIVE_CALL_COPY.alertSubtitle}
              </p>
              <a
                href={`tel:${HELPLINE_NUMBER}`}
                className="inline-flex items-center justify-center min-h-[52px] px-5 py-2.5 rounded-[14px] bg-[#C0261C] text-white font-bold gap-2"
              >
                <PhoneIcon className="w-5 h-5 shrink-0" />
                <span>{LIVE_CALL_COPY.call1930Label}</span>
              </a>
            </div>
          )}

          <label
            htmlFor="live-call-details"
            className="block font-bold text-[#0F1F2E]"
          >
            {LIVE_CALL_COPY.followUpLabel}
          </label>
          <textarea
            id="live-call-details"
            rows={4}
            value={callNotes}
            onChange={(e) => setCallNotes(e.target.value)}
            placeholder={LIVE_CALL_COPY.followUpPlaceholder}
            className="w-full rounded-[14px] border-2 border-[#C5D0D8] focus:border-[#0B6E69] bg-[#F4F7F9] p-4 text-[#0F1F2E] leading-relaxed"
          />

          <div aria-live="polite">
            {isAnalyzing && (
              <div className="rounded-[14px] border-2 border-[#0B6E69] bg-[#F4F7F9] p-4 text-[#084B48] font-bold">
                Checking. Please do not send any money while we check.
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={isAnalyzing}
              className="flex-1 min-h-[56px] px-5 py-3 rounded-[14px] bg-[#0B6E69] hover:bg-[#084B48] disabled:bg-[#C5D0D8] text-white font-bold cursor-pointer transition-colors"
            >
              Check this call now
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[56px] px-5 py-3 rounded-[14px] bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-[#0F1F2E] font-bold cursor-pointer transition-colors"
            >
              Start over
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
