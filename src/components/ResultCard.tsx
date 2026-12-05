import { useEffect, useState } from "react";
import {
  CHECK_SCREEN_COPY,
  FAMILY_ALERT_COPY,
  FIVE_SAFETY_RULES,
  HELPLINE_NUMBER,
  RESULT_COPY,
  TACTIC_DEFINITIONS,
  TACTIC_ORDER,
} from "../constants";
import {
  isSpeechSynthesisSupported,
  speakIndianEnglish,
  stopSpeaking,
} from "../lib/speech";
import type { CheckResult, Tactic, TacticMatch, Verdict } from "../types";
import {
  ArrowLeftIcon,
  CheckIcon,
  ClipboardListIcon,
  CopyIcon,
  ExternalLinkIcon,
  MessageSquareIcon,
  PhoneIcon,
  ShareIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  SpeakerIcon,
  StopSquareIcon,
} from "./Icons";
import { RiskMeter } from "./RiskMeter";
import { TrustedPeopleCard } from "./TrustedPeopleCard";

interface ResultCardProps {
  result: CheckResult;
  originalText: string;
  checkedLink?: string;
  checkedImageName?: string;
  didMaskSensitive?: boolean;
  onCheckAnother: () => void;
  onOpenRecovery?: () => void;
  onManageTrusted?: () => void;
}

interface TextSegment {
  text: string;
  tactic?: Tactic;
}

function splitHighlightedSegments(
  text: string,
  tactics: TacticMatch[]
): TextSegment[] {
  if (!text || tactics.length === 0) {
    return [{ text }];
  }

  const sortedTactics = [...tactics]
    .filter((t) => t.phrase.trim().length >= 3)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  interface Span {
    start: number;
    end: number;
    tactic: Tactic;
  }

  const spans: Span[] = [];
  const lower = text.toLowerCase();

  for (const item of sortedTactics) {
    const target = item.phrase.trim().toLowerCase();
    let searchFrom = 0;
    while (searchFrom < lower.length) {
      const idx = lower.indexOf(target, searchFrom);
      if (idx === -1) break;
      const end = idx + target.length;
      const overlaps = spans.some(
        (s) => !(end <= s.start || idx >= s.end)
      );
      if (!overlaps) {
        spans.push({ start: idx, end, tactic: item.tactic });
        break;
      }
      searchFrom = idx + 1;
    }
  }

  if (spans.length === 0) {
    return [{ text }];
  }

  spans.sort((a, b) => a.start - b.start);
  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const span of spans) {
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start) });
    }
    segments.push({
      text: text.slice(span.start, span.end),
      tactic: span.tactic,
    });
    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

const BANNER_STYLE: Record<
  Verdict,
  {
    title: string;
    cardBg: string;
    cardBorder: string;
    badgeBg: string;
    titleColor: string;
    bgHex: string;
    borderHex: string;
    accentHex: string;
  }
> = {
  SCAM: {
    title: "SCAM",
    cardBg: "bg-[#FDECEC]",
    cardBorder: "border-[#F5A3A0]",
    badgeBg: "bg-[#E20009]",
    titleColor: "text-[#E20009]",
    bgHex: "var(--red-tint)",
    borderHex: "var(--red-line)",
    accentHex: "var(--red)",
  },
  SUSPICIOUS: {
    title: "SUSPICIOUS",
    cardBg: "bg-[#FFF4D6]",
    cardBorder: "border-[#F59E0B]",
    badgeBg: "bg-[#B45309]",
    titleColor: "text-[#B45309]",
    bgHex: "var(--amber-tint)",
    borderHex: "var(--amber-line)",
    accentHex: "var(--amber)",
  },
  LOOKS_SAFE: {
    title: "NO SCAM SIGNS",
    cardBg: "bg-[#E3F5EC]",
    cardBorder: "border-[#006D4A]",
    badgeBg: "bg-[#006D4A]",
    titleColor: "text-[#006D4A]",
    bgHex: "var(--green-tint)",
    borderHex: "var(--green)",
    accentHex: "var(--green)",
  },
};

function VerdictSquareIcon({ verdict }: { verdict: Verdict }) {
  if (verdict === "LOOKS_SAFE") {
    return <ShieldCheckIcon className="w-9 h-9 text-white" />;
  }
  return <ShieldExclamationIcon className="w-9 h-9 text-white" />;
}

export function ResultCard({
  result,
  originalText,
  checkedLink,
  checkedImageName,
  didMaskSensitive,
  onCheckAnother,
  onOpenRecovery,
  onManageTrusted,
}: ResultCardProps) {
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const style = BANNER_STYLE[result.verdict];
  const showCall1930 =
    result.verdict === "SCAM" ||
    result.verdict === "SUSPICIOUS" ||
    result.already_paid_or_shared;

  const segments = splitHighlightedSegments(originalText, result.tactics);
  const urgentFamilyMessage = FAMILY_ALERT_COPY.message;

  async function copyFamilyMessage() {
    try {
      await navigator.clipboard.writeText(urgentFamilyMessage);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 4000);
    } catch {
      setCopiedNotice(true);
    }
  }

  async function handleShareFamilyMessage() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Urgent Scam Alert",
          text: urgentFamilyMessage,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    await copyFamilyMessage();
  }

  function handleReadAloud() {
    if (!isSpeechSynthesisSupported()) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please read the steps below."
      );
      return;
    }

    setSpeechNotice(null);
    const spokenVerdict =
      result.verdict === "SCAM"
        ? "This is a scam."
        : result.verdict === "SUSPICIOUS"
          ? "Suspicious."
          : "No scam signs.";
    const stepsText = result.do_now
      .map((step, i) => `Step ${i + 1}. ${step}`)
      .join(" ");
    const fullSpeech = `${spokenVerdict} ${result.headline} What to do right now. ${stepsText}`;

    const ok = speakIndianEnglish(
      fullSpeech,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false),
      () => {
        setIsSpeaking(false);
        setSpeechNotice(
          "Could not play voice on this phone. Please read the steps below."
        );
      }
    );

    if (!ok) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please read the steps below."
      );
    }
  }

  function handleStopReading() {
    stopSpeaking();
    setIsSpeaking(false);
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    urgentFamilyMessage
  )}`;
  const smsHref = `sms:?body=${encodeURIComponent(urgentFamilyMessage)}`;

  return (
    <section aria-live="polite" className="space-y-6 sm:space-y-8 animate-result-fade">
      {/* Top row: outlined Check another (left) + outlined Read result aloud (right) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCheckAnother}
          className="fs-btn-secondary px-4 py-2.5 flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeftIcon className="w-5 h-5 shrink-0" />
          <span>Check another</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReadAloud}
            className="fs-btn-secondary px-4 py-2.5 flex items-center gap-2 cursor-pointer"
          >
            <SpeakerIcon className="w-5 h-5 shrink-0" />
            <span>Read result aloud</span>
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={handleStopReading}
              className="fs-btn-primary px-4 py-2.5 min-h-[52px] flex items-center gap-2 cursor-pointer"
            >
              <StopSquareIcon className="w-4 h-4 shrink-0" />
              <span>{RESULT_COPY.stopReading}</span>
            </button>
          )}
        </div>
      </div>

      {speechNotice && (
        <p className="fs-card py-4 text-[#0B1220]">{speechNotice}</p>
      )}

      {result.source === "rules" && (
        <div className="fs-card py-4 font-bold text-[#0B1220]">
          {CHECK_SCREEN_COPY.offlineFallbackNote}
        </div>
      )}

      {didMaskSensitive && (
        <div className="fs-warning-banner px-5 py-4 font-bold">
          {CHECK_SCREEN_COPY.sensitiveMaskedNotice}
        </div>
      )}

      {/* Verdict Card: 72px solid shield tile + tinted background + 2px colored border */}
      <div
        className={`rounded-[20px] border-2 ${style.cardBorder} ${style.cardBg} p-6 flex items-start gap-4 sm:gap-5`}
        style={{
          backgroundColor: style.bgHex,
          borderColor: style.borderHex,
          boxShadow: "0 6px 24px rgba(27, 47, 138, 0.06)",
        }}
      >
        <span
          className={`w-[72px] h-[72px] rounded-[16px] ${style.badgeBg} flex items-center justify-center shrink-0`}
          style={{ backgroundColor: style.accentHex }}
        >
          <VerdictSquareIcon verdict={result.verdict} />
        </span>
        <div className="space-y-1 min-w-0">
          <h2
            className={`text-[30px] sm:text-[36px] font-extrabold leading-tight tracking-tight ${style.titleColor}`}
            style={{ color: style.accentHex }}
          >
            {style.title}
          </h2>
          <p className="font-bold" style={{ color: "var(--ink)" }}>
            {result.scam_type}
          </p>
          <p className="leading-relaxed" style={{ color: "var(--ink)" }}>
            {result.headline}
          </p>
        </div>
      </div>

      {/* Direct Fraud Recovery Tracker launch on SCAM results */}
      {(result.verdict === "SCAM" || result.already_paid_or_shared) &&
        onOpenRecovery && (
          <div
            className="rounded-[20px] border-2 p-6 space-y-3"
            style={{
              backgroundColor: "var(--red-tint)",
              borderColor: "var(--red-line)",
            }}
          >
            <p className="font-bold" style={{ color: "var(--ink)" }}>
              Already shared an OTP, clicked a link, or sent money?
            </p>
            <button
              type="button"
              onClick={onOpenRecovery}
              className="fs-btn-danger w-full min-h-[56px] px-5 py-3 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <ClipboardListIcon className="w-5 h-5 shrink-0" />
              <span>Open Fraud Recovery Tracker</span>
            </button>
          </div>
        )}

      {/* Risk Level Card */}
      <RiskMeter score={result.risk_score} verdict={result.verdict} />

      {/* 2-Column Breakdown: Why we think so | What to do right now */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="fs-card space-y-4">
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            Why we think so
          </h3>
          <ul className="space-y-3">
            {(result.why.length > 0
              ? result.why.slice(0, 3)
              : ["Checked against known scam signs."]
            ).map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 leading-relaxed"
                style={{ color: "var(--ink)" }}
              >
                <span
                  aria-hidden="true"
                  className="shrink-0 w-2.5 h-2.5 rounded-full mt-2.5"
                  style={{ backgroundColor: "var(--navy)" }}
                />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fs-card space-y-4">
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            What to do right now
          </h3>
          <ol className="space-y-3">
            {result.do_now.slice(0, 4).map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-3 leading-relaxed"
                style={{ color: "var(--ink)" }}
              >
                <span
                  className="shrink-0 w-7 h-7 rounded-full text-white text-[0.82rem] font-bold flex items-center justify-center tabular-nums mt-0.5"
                  style={{ backgroundColor: "var(--navy)" }}
                >
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Highlighted Original Text & Tactic Legend */}
      {(originalText.trim() || checkedLink || checkedImageName) && (
        <div className="fs-card space-y-4">
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {RESULT_COPY.whatYouShared}
          </h3>

          {originalText.trim() && (
            <div
              className="rounded-[14px] border p-4 leading-relaxed break-words"
              style={{
                backgroundColor: "var(--page)",
                borderColor: "var(--line)",
                color: "var(--ink)",
              }}
            >
              {segments.map((seg, i) =>
                seg.tactic ? (
                  <mark
                    key={i}
                    className="inline rounded px-1.5 py-0.5 border font-bold"
                    style={{
                      backgroundColor: "var(--yellow-banner)",
                      color: "var(--yellow-ink)",
                      borderColor: "var(--yellow-line)",
                    }}
                  >
                    {seg.text}{" "}
                    <span className="text-[0.75rem] font-bold underline decoration-1">
                      [{seg.tactic}]
                    </span>
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </div>
          )}

          {checkedLink && (
            <p className="break-all" style={{ color: "var(--ink)" }}>
              <span className="font-bold">Link checked as text:</span>{" "}
              {checkedLink}
            </p>
          )}

          {checkedImageName && (
            <p style={{ color: "var(--ink)" }}>
              <span className="font-bold">Screenshot checked:</span>{" "}
              {checkedImageName}
            </p>
          )}

          <div
            className="pt-3 border-t space-y-3"
            style={{ borderTopColor: "var(--line)" }}
          >
            <p className="font-bold text-[0.95rem]" style={{ color: "var(--ink)" }}>
              Tricks scammers use:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[0.85rem]">
              {TACTIC_ORDER.map((tactic) => (
                <div
                  key={tactic}
                  className="rounded-[14px] border p-3.5"
                  style={{
                    borderColor: "var(--line)",
                    backgroundColor: "var(--page)",
                  }}
                >
                  <p className="font-bold mb-0.5" style={{ color: "var(--ink)" }}>
                    <span
                      className="inline-block px-1.5 rounded border"
                      style={{
                        backgroundColor: "var(--yellow-banner)",
                        color: "var(--yellow-ink)",
                        borderColor: "var(--yellow-line)",
                      }}
                    >
                      {tactic}
                    </span>
                  </p>
                  <p className="leading-snug" style={{ color: "var(--ink-2)" }}>
                    {TACTIC_DEFINITIONS[tactic]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Call someone you trust */}
      <TrustedPeopleCard onManageTrusted={onManageTrusted} />

      {/* Action row + Send family alert */}
      <div className="fs-card space-y-5">
        {showCall1930 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={`tel:${HELPLINE_NUMBER}`}
              className="fs-btn-call px-5 py-3 flex items-center justify-center gap-2.5"
            >
              <PhoneIcon className="w-5 h-5 shrink-0" />
              <span>Call 1930 now</span>
            </a>

            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="fs-btn-secondary px-5 py-3 min-h-[56px] flex items-center justify-center gap-2"
            >
              <span>Report online at cybercrime.gov.in</span>
              <ExternalLinkIcon className="w-4 h-4 shrink-0" />
            </a>
          </div>
        )}

        <div className="space-y-3">
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {FAMILY_ALERT_COPY.title}
          </h3>
          <p
            className="rounded-[14px] border p-4 leading-relaxed"
            style={{
              backgroundColor: "var(--red-tint)",
              borderColor: "var(--red-line)",
              color: "var(--ink)",
            }}
          >
            {urgentFamilyMessage}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="fs-btn-call min-h-[52px] px-4 py-3 flex items-center justify-center gap-2"
            >
              <ShareIcon className="w-5 h-5 shrink-0" />
              <span>{RESULT_COPY.sendWhatsApp}</span>
            </a>

            <a
              href={smsHref}
              className="fs-btn-secondary px-4 py-3 flex items-center justify-center gap-2"
            >
              <MessageSquareIcon className="w-5 h-5 shrink-0" />
              <span>{RESULT_COPY.sendSms}</span>
            </a>

            <button
              type="button"
              onClick={copyFamilyMessage}
              className="fs-btn-secondary px-4 py-3 flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedNotice ? (
                <CheckIcon
                  className="w-5 h-5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
              ) : (
                <CopyIcon className="w-5 h-5 shrink-0" />
              )}
              <span>{RESULT_COPY.copy}</span>
            </button>

            <button
              type="button"
              onClick={handleShareFamilyMessage}
              className="fs-btn-secondary px-4 py-3 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShareIcon className="w-5 h-5 shrink-0" />
              <span>{RESULT_COPY.share}</span>
            </button>
          </div>

          {copiedNotice && (
            <p
              className="font-bold"
              style={{ color: "var(--green)" }}
              role="status"
            >
              {RESULT_COPY.familyCopied}
            </p>
          )}
        </div>

        {/* Family safe word tip card */}
        <div
          className="rounded-[14px] border p-4 space-y-1"
          style={{
            borderColor: "var(--line)",
            backgroundColor: "var(--page)",
          }}
        >
          <p className="font-bold" style={{ color: "var(--ink)" }}>
            {FAMILY_ALERT_COPY.safeWordTitle}
          </p>
          <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
            {FAMILY_ALERT_COPY.safeWordTip}
          </p>
        </div>

        <div className="space-y-1 pt-1 text-[0.85rem]" style={{ color: "var(--ink-2)" }}>
          <p>
            If you already sent money, call 1930 immediately. Fast reporting can
            help freeze the money.
          </p>
          <p>Scam Check is a guide, not a legal or police service.</p>
        </div>
      </div>

      {/* 5 rules card */}
      <div className="fs-card space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon
            className="w-6 h-6 shrink-0"
            style={{ color: "var(--green)" }}
          />
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {RESULT_COPY.fiveRulesTitle}
          </h3>
        </div>
        <ol className="space-y-2 list-decimal pl-6" style={{ color: "var(--ink)" }}>
          {FIVE_SAFETY_RULES.map((rule, index) => (
            <li key={index} className="leading-relaxed">
              {rule}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
