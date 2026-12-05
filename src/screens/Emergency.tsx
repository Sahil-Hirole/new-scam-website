import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  CheckIcon,
  CircleAlertIcon,
  CopyIcon,
  ExternalLinkIcon,
  FileTextIcon,
  PhoneIcon,
  SpeakerIcon,
  SpinnerIcon,
  StopSquareIcon,
  UndoIcon,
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
    <div className="space-y-6 sm:space-y-8">
      {/* Header & Top Calm Note */}
      <div
        className="rounded-[20px] border-2 p-6 space-y-3"
        style={{
          backgroundColor: "var(--red-tint)",
          borderColor: "var(--red-line)",
          color: "var(--ink)",
          boxShadow: "0 6px 24px rgba(27, 47, 138, 0.06)",
        }}
      >
        <div className="flex items-start gap-3.5">
          <div
            className="shrink-0 w-12 h-12 rounded-[14px] text-white flex items-center justify-center"
            style={{ backgroundColor: "var(--red)" }}
          >
            <WarningTriangleIcon className="w-6 h-6" />
          </div>
          <h1 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight leading-tight">
            {EMERGENCY_COPY.title}
          </h1>
        </div>
        <p className="font-bold leading-relaxed" style={{ color: "var(--ink)" }}>
          {EMERGENCY_COPY.topNote}
        </p>
      </div>

      {/* Large immediate Call 1930 now + Official Portals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <a
          href={`tel:${HELPLINE_NUMBER}`}
          className="fs-btn-call min-h-[60px] px-6 py-4 text-[1.15rem] flex items-center justify-center gap-3"
        >
          <PhoneIcon className="w-6 h-6 shrink-0" />
          <span>{EMERGENCY_COPY.callNowLabel}</span>
        </a>

        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="fs-btn-secondary min-h-[60px] px-5 py-4 flex items-center justify-center gap-2"
        >
          <span>Open cybercrime.gov.in</span>
          <ExternalLinkIcon className="w-5 h-5 shrink-0" />
        </a>
      </div>

      {/* Warning against fake Google helpline numbers */}
      <div className="fs-warning-banner px-5 py-4 flex items-start gap-3">
        <CircleAlertIcon
          className="w-6 h-6 shrink-0 mt-0.5"
          style={{ color: "var(--yellow-ink)" }}
        />
        <p className="font-bold leading-snug">
          Never search Google for a bank customer care number. Scammers post
          fake helpline numbers in search results. Use only the number printed
          on the back of your bank card.
        </p>
      </div>

      {/* Call someone you trust */}
      <TrustedPeopleCard onManageTrusted={onManageTrusted} />

      {/* 7-Step Fraud Recovery Tracker */}
      <section className="fs-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2
              className="text-[24px] sm:text-[28px] font-extrabold tracking-tight"
              style={{ color: "var(--ink)" }}
            >
              {EMERGENCY_COPY.sectionTitle}
            </h2>
            <p style={{ color: "var(--ink-2)" }}>
              Follow one step at a time. Your progress stays saved on this
              phone.
            </p>
          </div>

          {doneCount > 0 && !confirmStartOver && (
            <button
              type="button"
              onClick={() => setConfirmStartOver(true)}
              className="min-h-[52px] px-4 py-2 rounded-[14px] bg-white border-[1.5px] font-bold flex items-center gap-2 cursor-pointer transition-colors"
              style={{
                color: "var(--red)",
                borderColor: "var(--red-line)",
              }}
            >
              <UndoIcon className="w-4 h-4 shrink-0" />
              <span>Start over</span>
            </button>
          )}
        </div>

        {/* Navy Progress Bar */}
        <div
          className="rounded-[16px] border p-4 space-y-2.5"
          style={{
            borderColor: "var(--line)",
            backgroundColor: "var(--page)",
          }}
        >
          <div
            className="flex items-center justify-between gap-2 font-bold"
            style={{ color: "var(--ink)" }}
          >
            <span>Your recovery progress</span>
            <span
              className="font-mono tabular-nums"
              style={{ color: "var(--navy)" }}
            >
              {doneCount} of {totalSteps} done
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalSteps}
            aria-valuenow={doneCount}
            aria-label={`${doneCount} of ${totalSteps} recovery steps done`}
            className="w-full h-3 rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--track)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: "var(--navy)",
              }}
            />
          </div>
        </div>

        {confirmStartOver && (
          <div
            role="alertdialog"
            aria-labelledby="reset-tracker-title"
            className="rounded-[16px] border-2 p-5 space-y-4"
            style={{
              borderColor: "var(--red-line)",
              backgroundColor: "var(--red-tint)",
            }}
          >
            <p
              id="reset-tracker-title"
              className="font-bold"
              style={{ color: "var(--ink)" }}
            >
              Uncheck all {totalSteps} recovery steps and start over?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleResetTracker}
                className="fs-btn-danger px-5 py-3 cursor-pointer"
              >
                Yes, start over
              </button>
              <button
                type="button"
                onClick={() => setConfirmStartOver(false)}
                className="fs-btn-secondary px-5 py-3 cursor-pointer"
              >
                Keep my progress
              </button>
            </div>
          </div>
        )}

        {speechNotice && (
          <p
            role="status"
            className="rounded-[14px] border px-4 py-3"
            style={{
              borderColor: "var(--line)",
              backgroundColor: "var(--page)",
              color: "var(--ink)",
            }}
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
                className="rounded-[20px] border p-5 sm:p-6 space-y-4 transition-colors"
                style={
                  isDone
                    ? {
                        backgroundColor: "var(--green-tint)",
                        borderColor: "var(--green)",
                      }
                    : {
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--line)",
                        boxShadow: "0 4px 16px rgba(27, 47, 138, 0.04)",
                      }
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className="shrink-0 w-9 h-9 rounded-full text-white font-bold flex items-center justify-center tabular-nums mt-0.5"
                      style={{
                        backgroundColor: isDone
                          ? "var(--green)"
                          : "var(--navy)",
                      }}
                    >
                      {step.number}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3
                        className="text-[20px] sm:text-[22px] font-extrabold leading-snug"
                        style={{ color: "var(--ink)" }}
                      >
                        {step.title}
                      </h3>
                      <p
                        className="leading-relaxed"
                        style={{ color: "var(--ink-2)" }}
                      >
                        {step.explanation}
                      </p>
                    </div>
                  </div>
                </div>

                {/* What to say box in --page with Copy and Read aloud */}
                {step.script && (
                  <div
                    className="rounded-[16px] border p-4 space-y-3"
                    style={{
                      borderColor: "var(--line)",
                      backgroundColor: "var(--page)",
                    }}
                  >
                    <p
                      className="text-[0.9rem] font-bold"
                      style={{ color: "var(--navy)" }}
                    >
                      What to say
                    </p>
                    <p
                      className="font-bold leading-relaxed"
                      style={{ color: "var(--ink)" }}
                    >
                      “{step.script}”
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleCopyScript(step.id, step.script!)}
                        className="fs-btn-secondary px-4 py-2 flex items-center gap-2 cursor-pointer"
                      >
                        {isCopiedThis ? (
                          <CheckIcon
                            className="w-5 h-5 shrink-0"
                            style={{ color: "var(--green)" }}
                          />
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
                          className="fs-btn-primary px-4 py-2 min-h-[52px] flex items-center gap-2 cursor-pointer"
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
                          className="fs-btn-secondary px-4 py-2 flex items-center gap-2 cursor-pointer"
                        >
                          <SpeakerIcon className="w-5 h-5 shrink-0" />
                          <span>Read aloud</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Action buttons + Big Rounded Checkbox ("Mark as done") */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-3">
                    {step.telNumber && (
                      <a
                        href={`tel:${step.telNumber}`}
                        className="fs-btn-call min-h-[52px] px-5 py-2.5 flex items-center gap-2"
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
                        className="fs-btn-primary min-h-[52px] px-5 py-2.5 flex items-center gap-2"
                      >
                        <span>{step.portalLabel ?? "Open portal"}</span>
                        <ExternalLinkIcon className="w-4 h-4 shrink-0" />
                      </a>
                    )}

                    {step.opensEvidence && onOpenEvidence && (
                      <button
                        type="button"
                        onClick={onOpenEvidence}
                        className="fs-btn-primary min-h-[52px] px-5 py-2.5 flex items-center gap-2 cursor-pointer"
                      >
                        <FileTextIcon className="w-5 h-5 shrink-0" />
                        <span>Open Save scam details</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStep(step.id)}
                    aria-pressed={isDone}
                    className="min-h-[52px] px-5 py-2.5 rounded-[14px] border-[1.5px] font-bold flex items-center gap-2.5 cursor-pointer transition-colors"
                    style={
                      isDone
                        ? {
                            backgroundColor: "var(--green)",
                            borderColor: "var(--green)",
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: "#FFFFFF",
                            borderColor: "#CBD5E1",
                            color: "var(--ink)",
                          }
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-[9px] border-2 flex items-center justify-center shrink-0"
                      style={
                        isDone
                          ? {
                              backgroundColor: "var(--green)",
                              borderColor: "#FFFFFF",
                              color: "#FFFFFF",
                            }
                          : {
                              backgroundColor: "#FFFFFF",
                              borderColor: "#CBD5E1",
                            }
                      }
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
      <section className="fs-card space-y-3">
        <h2
          className="text-[22px] font-extrabold tracking-tight"
          style={{ color: "var(--ink)" }}
        >
          Other helpful official links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="https://sancharsaathi.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="fs-card-interactive min-h-[56px] p-4 flex items-center justify-between gap-2"
            style={{ backgroundColor: "var(--page)", color: "var(--ink)" }}
          >
            <div>
              <p className="font-bold">Sanchar Saathi (Chakshu)</p>
              <p className="text-[0.85rem]" style={{ color: "var(--ink-2)" }}>
                Report fraud calls, SMS, and WhatsApp numbers
              </p>
            </div>
            <ExternalLinkIcon
              className="w-5 h-5 shrink-0"
              style={{ color: "var(--navy)" }}
            />
          </a>

          <a
            href="tel:112"
            className="fs-card-interactive min-h-[56px] p-4 flex items-center justify-between gap-2"
            style={{ backgroundColor: "var(--page)", color: "var(--ink)" }}
          >
            <div>
              <p className="font-bold">Call 112 (Emergency)</p>
              <p className="text-[0.85rem]" style={{ color: "var(--ink-2)" }}>
                If someone is threatening you or at your door
              </p>
            </div>
            <PhoneIcon
              className="w-5 h-5 shrink-0"
              style={{ color: "var(--red)" }}
            />
          </a>
        </div>
      </section>

      {/* Complaint helper */}
      <section className="fs-card space-y-5">
        <div className="space-y-2">
          <h2
            className="text-[24px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {EMERGENCY_COPY.helperTitle}
          </h2>
          <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
            {EMERGENCY_COPY.helperIntro}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {EMERGENCY_COPY.questions.map((q) => (
            <div key={q.key} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`complaint-${q.key}`}
                  className="font-bold"
                  style={{ color: "var(--ink)" }}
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
                  className="fs-btn-secondary px-3.5 py-2 text-[0.85rem] cursor-pointer"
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
                className="w-full min-h-[52px] rounded-[14px] border-[1.5px] px-4 py-3"
                style={{
                  backgroundColor: "var(--page)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </div>
          ))}

          {hasSensitiveInput && (
            <div role="status" className="fs-warning-banner px-4 py-3 font-bold">
              We hid possible OTP, card or Aadhaar details. Never share those in
              a complaint note.
            </div>
          )}

          <div aria-live="polite">
            {isGenerating && (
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
                <span>Writing your complaint note...</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!allAnswered || isGenerating}
            className="fs-btn-primary w-full px-6 py-3.5 cursor-pointer"
          >
            {EMERGENCY_COPY.makeComplaintButton}
          </button>
        </form>

        {complaintSummary && (
          <div
            aria-live="polite"
            className="rounded-[20px] border-2 p-5 space-y-4 animate-result-fade"
            style={{
              borderColor: "var(--green)",
              backgroundColor: "var(--green-tint)",
            }}
          >
            <div className="space-y-1">
              <h3
                className="text-[22px] font-extrabold tracking-tight"
                style={{ color: "var(--ink)" }}
              >
                Your ready-to-copy complaint
              </h3>
              {summarySource === "rules" && (
                <p className="text-[0.9rem]" style={{ color: "var(--ink-2)" }}>
                  Created offline on your phone.
                </p>
              )}
            </div>

            <pre
              className="whitespace-pre-wrap font-sans rounded-[14px] border p-4 leading-relaxed"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
                color: "var(--ink)",
              }}
            >
              {complaintSummary}
            </pre>

            <button
              type="button"
              onClick={handleCopySummary}
              className="fs-btn-call w-full min-h-[52px] px-5 py-3 flex items-center justify-center gap-2.5 cursor-pointer"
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
