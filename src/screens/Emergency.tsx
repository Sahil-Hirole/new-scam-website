import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ExternalLink, FileText, RotateCcw } from "lucide-react";
import {
  CheckIcon,
  CopyIcon,
  PhoneIcon,
  SpeakerIcon,
  StopSquareIcon,
  WarningTriangleIcon,
} from "../components/Icons";
import { TrustedPeopleCard } from "../components/TrustedPeopleCard";
import {
  EMERGENCY_COPY,
  HELPLINE_NUMBER,
  RECOVERY_TRACKER_STEPS,
  RECOVERY_TRACKER_STORAGE_KEY,
} from "../constants";
import { generateComplaintSummary } from "../lib/gemini";
import { maskSensitiveData } from "../lib/rules";
import {
  isSpeechSynthesisSupported,
  speakIndianEnglish,
  stopSpeaking,
} from "../lib/speech";
import type { ComplaintAnswers } from "../types";

interface EmergencyProps {
  onOpenEvidence?: () => void;
  onManageTrusted?: () => void;
}

function loadCompletedStepIds(): string[] {
  try {
    const raw = window.localStorage.getItem(RECOVERY_TRACKER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set(RECOVERY_TRACKER_STEPS.map((s) => s.id));
    return parsed.filter(
      (id): id is string => typeof id === "string" && validIds.has(id)
    );
  } catch {
    return [];
  }
}

function saveCompletedStepIds(ids: string[]): void {
  try {
    window.localStorage.setItem(
      RECOVERY_TRACKER_STORAGE_KEY,
      JSON.stringify(ids)
    );
  } catch {
    // App works even if localStorage is unavailable
  }
}

export function Emergency({ onOpenEvidence, onManageTrusted }: EmergencyProps) {
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    loadCompletedStepIds()
  );
  const [confirmStartOver, setConfirmStartOver] = useState(false);
  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);
  const [speakingStepId, setSpeakingStepId] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const [answers, setAnswers] = useState<ComplaintAnswers>({
    whatHappened: "",
    whenHappened: "",
    amountSent: "",
    howContacted: "",
    transactionId: "",
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [complaintSummary, setComplaintSummary] = useState<string | null>(null);
  const [summarySource, setSummarySource] = useState<"gemini" | "rules" | null>(
    null
  );
  const [copiedComplaint, setCopiedComplaint] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const totalSteps = RECOVERY_TRACKER_STEPS.length;
  const doneCount = completedIds.length;
  const progressPct = Math.round((doneCount / totalSteps) * 100);

  const allAnswered =
    answers.whatHappened.trim().length > 0 &&
    answers.whenHappened.trim().length > 0 &&
    answers.amountSent.trim().length > 0 &&
    answers.howContacted.trim().length > 0 &&
    answers.transactionId.trim().length > 0;

  const hasSensitiveInput = Object.values(answers).some(
    (val) => maskSensitiveData(val).didMask
  );

  function toggleStep(id: string) {
    setCompletedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      saveCompletedStepIds(next);
      return next;
    });
  }

  function handleResetTracker() {
    setCompletedIds([]);
    saveCompletedStepIds([]);
    setConfirmStartOver(false);
  }

  async function handleCopyScript(stepId: string, script: string) {
    try {
      await navigator.clipboard.writeText(script);
      setCopiedScriptId(stepId);
      window.setTimeout(() => setCopiedScriptId(null), 3500);
    } catch {
      setCopiedScriptId(stepId);
    }
  }

  function handleReadScript(stepId: string, script: string) {
    if (!isSpeechSynthesisSupported()) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please read the line on screen."
      );
      return;
    }

    setSpeechNotice(null);
    const ok = speakIndianEnglish(
      script,
      () => setSpeakingStepId(stepId),
      () => setSpeakingStepId(null),
      () => {
        setSpeakingStepId(null);
        setSpeechNotice(
          "Could not play voice on this phone. Please read the line on screen."
        );
      }
    );
    if (!ok) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please read the line on screen."
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!allAnswered || isGenerating) return;

    setIsGenerating(true);
    setCopiedComplaint(false);
    const { summary, source } = await generateComplaintSummary(answers);
    setComplaintSummary(summary);
    setSummarySource(source);
    setIsGenerating(false);
  }

  async function handleCopySummary() {
    if (!complaintSummary) return;
    try {
      await navigator.clipboard.writeText(complaintSummary);
      setCopiedComplaint(true);
      window.setTimeout(() => setCopiedComplaint(false), 4000);
    } catch {
      setCopiedComplaint(true);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Top Calm Note */}
      <div className="rounded-2xl border-2 border-[#FCA5A5] bg-[#FEF2F2] text-[#0F1F2E] p-5 sm:p-6 space-y-2.5">
        <div className="flex items-start gap-3">
          <WarningTriangleIcon className="w-8 h-8 text-[#C0261C] shrink-0 mt-0.5" />
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight">
            {EMERGENCY_COPY.title}
          </h1>
        </div>
        <p className="font-bold text-[#0F1F2E] leading-relaxed">
          {EMERGENCY_COPY.topNote}
        </p>
      </div>

      {/* Large immediate Call 1930 now + Official Portals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href={`tel:${HELPLINE_NUMBER}`}
          className="min-h-[64px] px-6 py-4 rounded-xl bg-[#C0261C] hover:bg-[#991B1B] text-white text-[1.2rem] font-bold flex items-center justify-center gap-3 transition-colors"
        >
          <PhoneIcon className="w-7 h-7 shrink-0" />
          <span>{EMERGENCY_COPY.callNowLabel}</span>
        </a>

        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[64px] px-5 py-4 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border-2 border-[#0F1F2E] font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <span>Open cybercrime.gov.in</span>
          <ExternalLink className="w-5 h-5 shrink-0" aria-hidden="true" />
        </a>
      </div>

      {/* Warning against fake Google helpline numbers */}
      <div className="rounded-xl bg-[#FEF9E7] border border-[#F3D078] px-4 py-3.5 text-[#5C3D00] font-bold">
        Never search Google for a bank customer care number. Scammers post fake
        helpline numbers in search results. Use only the number printed on the
        back of your bank card.
      </div>

      {/* Call someone you trust */}
      <TrustedPeopleCard onManageTrusted={onManageTrusted} />

      {/* 7-Step Fraud Recovery Tracker */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[#0F1F2E]">
              {EMERGENCY_COPY.sectionTitle}
            </h2>
            <p className="text-[#334155]">
              Follow one step at a time. Your progress stays saved on this
              phone.
            </p>
          </div>

          {doneCount > 0 && !confirmStartOver && (
            <button
              type="button"
              onClick={() => setConfirmStartOver(true)}
              className="min-h-[52px] px-4 py-2 rounded-xl bg-white hover:bg-[#FEF2F2] text-[#C0261C] border border-[#C0261C] font-bold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Start over</span>
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 font-bold text-[#0F1F2E]">
            <span>Your recovery progress</span>
            <span className="tabular-nums text-[#0B4F9E]">
              {doneCount} of {totalSteps} done
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalSteps}
            aria-valuenow={doneCount}
            aria-label={`${doneCount} of ${totalSteps} recovery steps done`}
            className="w-full h-4 rounded-full bg-[#E2E8F0] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[#0B6E4F] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {confirmStartOver && (
          <div
            role="alertdialog"
            aria-labelledby="reset-tracker-title"
            className="rounded-2xl border-2 border-[#C0261C] bg-[#FEF2F2] p-5 space-y-4"
          >
            <p id="reset-tracker-title" className="font-bold text-[#0F1F2E]">
              Uncheck all {totalSteps} recovery steps and start over?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleResetTracker}
                className="min-h-[54px] px-5 py-3 rounded-xl bg-[#C0261C] hover:bg-[#991B1B] text-white font-bold cursor-pointer"
              >
                Yes, start over
              </button>
              <button
                type="button"
                onClick={() => setConfirmStartOver(false)}
                className="min-h-[54px] px-5 py-3 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-[#0F1F2E] font-bold cursor-pointer"
              >
                Keep my progress
              </button>
            </div>
          </div>
        )}

        {speechNotice && (
          <p
            role="status"
            className="rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] px-4 py-3 text-[#0F1F2E]"
          >
            {speechNotice}
          </p>
        )}

        <ol className="space-y-4">
          {RECOVERY_TRACKER_STEPS.map((step) => {
            const isDone = completedIds.includes(step.id);
            const isSpeakingThis = speakingStepId === step.id;
            const isCopiedThis = copiedScriptId === step.id;

            return (
              <li
                key={step.id}
                className={`rounded-2xl border-2 p-4 sm:p-5 space-y-4 transition-colors ${
                  isDone
                    ? "bg-[#F0FDF4] border-[#1B6E3C]"
                    : "bg-[#F8FAFC] border-[#D8E1EA]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`shrink-0 w-9 h-9 rounded-full font-bold flex items-center justify-center tabular-nums mt-0.5 ${
                        isDone
                          ? "bg-[#1B6E3C] text-white"
                          : "bg-[#0B2545] text-white"
                      }`}
                    >
                      {step.number}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-[20px] sm:text-[22px] font-bold text-[#0F1F2E] leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[#0F1F2E] leading-relaxed">
                        {step.explanation}
                      </p>
                    </div>
                  </div>
                </div>

                {/* What to say box with Copy and Read aloud */}
                {step.script && (
                  <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-3">
                    <p className="text-[0.85rem] font-bold text-[#0B4F9E] uppercase tracking-wide">
                      What to say
                    </p>
                    <p className="text-[#0F1F2E] font-bold leading-relaxed">
                      “{step.script}”
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleCopyScript(step.id, step.script!)}
                        className="min-h-[52px] px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        {isCopiedThis ? (
                          <CheckIcon className="w-5 h-5 text-[#1B6E3C] shrink-0" />
                        ) : (
                          <CopyIcon className="w-5 h-5 shrink-0" />
                        )}
                        <span>{isCopiedThis ? "Copied" : "Copy"}</span>
                      </button>

                      {isSpeakingThis ? (
                        <button
                          type="button"
                          onClick={() => {
                            stopSpeaking();
                            setSpeakingStepId(null);
                          }}
                          className="min-h-[52px] px-4 py-2 rounded-xl bg-[#0B2545] text-white font-bold flex items-center gap-2 cursor-pointer"
                        >
                          <StopSquareIcon className="w-4 h-4 shrink-0" />
                          <span>Stop reading</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleReadScript(step.id, step.script!)
                          }
                          className="min-h-[52px] px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <SpeakerIcon className="w-5 h-5 shrink-0" />
                          <span>Read aloud</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Action buttons + Mark as done */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-3">
                    {step.telNumber && (
                      <a
                        href={`tel:${step.telNumber}`}
                        className="min-h-[52px] px-5 py-2.5 rounded-xl bg-[#C0261C] hover:bg-[#991B1B] text-white font-bold flex items-center gap-2 transition-colors"
                      >
                        <PhoneIcon className="w-5 h-5 shrink-0" />
                        <span>Call {step.telNumber}</span>
                      </a>
                    )}

                    {step.portalUrl && (
                      <a
                        href={step.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[52px] px-5 py-2.5 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold flex items-center gap-2 transition-colors"
                      >
                        <span>{step.portalLabel ?? "Open portal"}</span>
                        <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </a>
                    )}

                    {step.opensEvidence && onOpenEvidence && (
                      <button
                        type="button"
                        onClick={onOpenEvidence}
                        className="min-h-[52px] px-5 py-2.5 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>Open Save scam details</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStep(step.id)}
                    aria-pressed={isDone}
                    className={`min-h-[54px] px-5 py-2.5 rounded-xl border-2 font-bold flex items-center gap-2.5 cursor-pointer transition-colors ${
                      isDone
                        ? "bg-[#1B6E3C] border-[#1B6E3C] text-white"
                        : "bg-white border-[#0F1F2E] text-[#0F1F2E] hover:bg-[#F4F7F9]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 ${
                        isDone
                          ? "bg-white border-white text-[#1B6E3C]"
                          : "bg-white border-[#0F1F2E]"
                      }`}
                    >
                      {isDone && <CheckIcon className="w-4 h-4" />}
                    </span>
                    <span>{isDone ? "Done" : "Mark as done"}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Official Government Reporting Links */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
          Other helpful official links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="https://sancharsaathi.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[56px] p-4 rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F1F2E] flex items-center justify-between gap-2 transition-colors"
          >
            <div>
              <p className="font-bold">Sanchar Saathi (Chakshu)</p>
              <p className="text-[0.85rem] text-[#334155]">
                Report fraud calls, SMS, and WhatsApp numbers
              </p>
            </div>
            <ExternalLink className="w-5 h-5 shrink-0 text-[#0B4F9E]" aria-hidden="true" />
          </a>

          <a
            href="tel:112"
            className="min-h-[56px] p-4 rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F1F2E] flex items-center justify-between gap-2 transition-colors"
          >
            <div>
              <p className="font-bold">Call 112 (Emergency)</p>
              <p className="text-[0.85rem] text-[#334155]">
                If someone is threatening you or at your door
              </p>
            </div>
            <PhoneIcon className="w-5 h-5 shrink-0 text-[#C0261C]" />
          </a>
        </div>
      </section>

      {/* Complaint helper */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            {EMERGENCY_COPY.helperTitle}
          </h2>
          <p className="text-[#334155] leading-relaxed">
            {EMERGENCY_COPY.helperIntro}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {EMERGENCY_COPY.questions.map((q) => (
            <div key={q.key} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`complaint-${q.key}`}
                  className="font-bold text-[#0F1F2E]"
                >
                  {q.label}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.key]: "I do not know",
                    }))
                  }
                  className="min-h-[52px] px-3 py-1.5 rounded-xl bg-[#F4F7F9] hover:bg-[#E2E8F0] text-[#0F1F2E] border border-[#D8E1EA] text-[0.85rem] font-bold cursor-pointer"
                >
                  Write “I do not know”
                </button>
              </div>
              <input
                id={`complaint-${q.key}`}
                type="text"
                value={answers[q.key]}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                }
                placeholder={q.placeholder}
                className="w-full min-h-[54px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-3 text-[#0F1F2E]"
              />
            </div>
          ))}

          {hasSensitiveInput && (
            <div
              role="status"
              className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#0F1F2E] font-bold"
            >
              We hid possible OTP, card or Aadhaar details. Never share those in
              a complaint note.
            </div>
          )}

          <div aria-live="polite">
            {isGenerating && (
              <div className="rounded-xl border border-[#0B4F9E] bg-[#EFF6FF] p-4 text-[#0B2545] font-bold">
                Writing your complaint note...
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!allAnswered || isGenerating}
            className="w-full min-h-[58px] px-6 py-3.5 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] disabled:bg-[#CBD5E1] disabled:text-[#475569] disabled:cursor-not-allowed text-white font-bold cursor-pointer transition-colors"
          >
            {EMERGENCY_COPY.makeComplaintButton}
          </button>
        </form>

        {complaintSummary && (
          <div
            aria-live="polite"
            className="rounded-2xl border-2 border-[#0B6E4F] bg-[#F0FDF4] p-5 space-y-4 animate-result-fade"
          >
            <div className="space-y-1">
              <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
                Your ready-to-copy complaint
              </h3>
              {summarySource === "rules" && (
                <p className="text-[0.9rem] text-[#334155]">
                  Created offline on your phone.
                </p>
              )}
            </div>

            <pre className="whitespace-pre-wrap font-sans rounded-xl bg-white border border-[#D8E1EA] p-4 text-[#0F1F2E] leading-relaxed">
              {complaintSummary}
            </pre>

            <button
              type="button"
              onClick={handleCopySummary}
              className="w-full min-h-[54px] px-5 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
            >
              {copiedComplaint ? (
                <CheckIcon className="w-5 h-5 shrink-0" />
              ) : (
                <CopyIcon className="w-5 h-5 shrink-0" />
              )}
              <span>{copiedComplaint ? "Complaint copied" : "Copy complaint"}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
