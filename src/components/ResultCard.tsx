import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import {
  CHECK_SCREEN_COPY,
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
import { loadTrustedContact, sanitizeTelHref } from "../lib/trustedContact";
import type { CheckResult, Tactic, TacticMatch, Verdict } from "../types";
import {
  CheckIcon,
  CopyIcon,
  PhoneIcon,
  ShareIcon,
  ShieldCheckIcon,
  ShieldXIcon,
  SpeakerIcon,
  StopSquareIcon,
  WarningTriangleIcon,
} from "./Icons";
import { RiskMeter } from "./RiskMeter";

interface ResultCardProps {
  result: CheckResult;
  originalText: string;
  checkedLink?: string;
  checkedImageName?: string;
  didMaskSensitive?: boolean;
  onCheckAnother: () => void;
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
  }
> = {
  SCAM: {
    title: "THIS IS A SCAM",
    cardBg: "bg-[#FEF2F2]",
    cardBorder: "border-[#FCA5A5]",
    badgeBg: "bg-[#DC2626]",
    titleColor: "text-[#0F1F2E]",
  },
  SUSPICIOUS: {
    title: "SUSPICIOUS — BE CAREFUL",
    cardBg: "bg-[#FFFBEB]",
    cardBorder: "border-[#FCD34D]",
    badgeBg: "bg-[#D97706]",
    titleColor: "text-[#0F1F2E]",
  },
  LOOKS_SAFE: {
    title: "NO SCAM SIGNS",
    cardBg: "bg-[#F0FDF4]",
    cardBorder: "border-[#86EFAC]",
    badgeBg: "bg-[#16A34A]",
    titleColor: "text-[#0F1F2E]",
  },
};

function VerdictSquareIcon({ verdict }: { verdict: Verdict }) {
  if (verdict === "SCAM") {
    return <ShieldXIcon className="w-8 h-8 text-white" />;
  }
  if (verdict === "SUSPICIOUS") {
    return <WarningTriangleIcon className="w-8 h-8 text-white" />;
  }
  return <ShieldCheckIcon className="w-8 h-8 text-white" />;
}

export function ResultCard({
  result,
  originalText,
  checkedLink,
  checkedImageName,
  didMaskSensitive,
  onCheckAnother,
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

  async function copyFamilyMessage() {
    try {
      await navigator.clipboard.writeText(result.family_message);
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
          title: "Scam Check Warning",
          text: result.family_message,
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
    result.family_message
  )}`;

  return (
    <section aria-live="polite" className="space-y-5 animate-result-fade">
      {/* Top action bar: Check another + Read result aloud */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCheckAnother}
          className="min-h-[52px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border border-[#D8E1EA] font-bold flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Check another</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReadAloud}
            className="min-h-[52px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border border-[#D8E1EA] font-bold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <SpeakerIcon className="w-5 h-5 shrink-0" />
            <span>Read result aloud</span>
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={handleStopReading}
              className="min-h-[52px] px-4 py-2.5 rounded-xl bg-[#0B2545] text-white font-bold flex items-center gap-2 cursor-pointer"
            >
              <StopSquareIcon className="w-4 h-4 shrink-0" />
              <span>{RESULT_COPY.stopReading}</span>
            </button>
          )}
        </div>
      </div>

      {speechNotice && (
        <p className="rounded-xl border border-[#D8E1EA] bg-white px-4 py-3 text-[#0F1F2E]">
          {speechNotice}
        </p>
      )}

      {result.source === "rules" && (
        <div className="rounded-xl border border-[#D8E1EA] bg-white px-4 py-3 text-[#0F1F2E] font-bold">
          {CHECK_SCREEN_COPY.offlineFallbackNote}
        </div>
      )}

      {didMaskSensitive && (
        <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#0F1F2E] font-bold">
          {CHECK_SCREEN_COPY.sensitiveMaskedNotice}
        </div>
      )}

      {/* Verdict Banner */}
      <div
        className={`rounded-2xl border-2 ${style.cardBorder} ${style.cardBg} p-5 sm:p-6 flex items-start gap-4`}
      >
        <span
          className={`w-14 h-14 rounded-2xl ${style.badgeBg} flex items-center justify-center shrink-0`}
        >
          <VerdictSquareIcon verdict={result.verdict} />
        </span>
        <div className="space-y-1 min-w-0">
          <h2
            className={`text-[30px] sm:text-[36px] font-bold leading-tight tracking-tight ${style.titleColor}`}
          >
            {style.title}
          </h2>
          <p className="font-bold text-[#0F1F2E]">{result.scam_type}</p>
          <p className="text-[#0F1F2E] leading-relaxed">{result.headline}</p>
        </div>
      </div>

      {/* Risk Level Card */}
      <RiskMeter score={result.risk_score} />

      {/* 2-Column Breakdown: Why we think so | What to do right now */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-4">
          <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
            Why we think so
          </h3>
          <ul className="space-y-3 list-disc pl-5 text-[#0F1F2E]">
            {(result.why.length > 0
              ? result.why.slice(0, 3)
              : ["Checked against known scam signs."]
            ).map((reason, idx) => (
              <li key={idx} className="leading-relaxed">
                {reason}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-4">
          <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
            What to do right now
          </h3>
          <ol className="space-y-3">
            {result.do_now.slice(0, 4).map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-3 text-[#0F1F2E] leading-relaxed"
              >
                <span className="shrink-0 w-7 h-7 rounded-full bg-[#0B4F9E] text-white text-[0.85rem] font-bold flex items-center justify-center tabular-nums mt-0.5">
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
        <div className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-4">
          <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
            {RESULT_COPY.whatYouShared}
          </h3>

          {originalText.trim() && (
            <div className="rounded-xl bg-[#F8FAFC] border border-[#D8E1EA] p-4 leading-relaxed text-[#0F1F2E] break-words">
              {segments.map((seg, i) =>
                seg.tactic ? (
                  <mark
                    key={i}
                    className="inline rounded px-1.5 py-0.5 bg-[#FEF08A] text-[#0F1F2E] border border-[#CA8A04] font-bold"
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
            <p className="text-[#0F1F2E] break-all">
              <span className="font-bold">Link checked as text:</span>{" "}
              {checkedLink}
            </p>
          )}

          {checkedImageName && (
            <p className="text-[#0F1F2E]">
              <span className="font-bold">Screenshot checked:</span>{" "}
              {checkedImageName}
            </p>
          )}

          <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
            <p className="font-bold text-[#0F1F2E] text-[0.95rem]">
              Tricks scammers use:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-[0.85rem]">
              {TACTIC_ORDER.map((tactic) => (
                <div
                  key={tactic}
                  className="rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] p-3"
                >
                  <p className="font-bold text-[#0F1F2E] mb-0.5">
                    <span className="inline-block bg-[#FEF08A] px-1.5 rounded border border-[#CA8A04]">
                      {tactic}
                    </span>
                  </p>
                  <p className="text-[#334155] leading-snug">
                    {TACTIC_DEFINITIONS[tactic]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Action & Family Warning Card */}
      <div className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-4">
        {showCall1930 && (() => {
          const trusted = loadTrustedContact();
          const trustedTel = sanitizeTelHref(trusted.phone);
          return (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={`tel:${HELPLINE_NUMBER}`}
                  className="min-h-[56px] px-5 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold flex items-center justify-center gap-2.5 transition-colors"
                >
                  <PhoneIcon className="w-5 h-5 shrink-0" />
                  <span>Call 1930 now</span>
                </a>

                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[56px] px-5 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Report online at cybercrime.gov.in</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>

              {trustedTel && (
                <a
                  href={trustedTel}
                  className="w-full min-h-[56px] px-5 py-3 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold flex items-center justify-center gap-2.5 transition-colors"
                >
                  <PhoneIcon className="w-5 h-5 shrink-0" />
                  <span>
                    Call {trusted.name.trim() || "your trusted person"} now
                  </span>
                </a>
              )}
            </div>
          );
        })()}

        <div className="space-y-3 pt-1">
          <p className="font-bold text-[#0F1F2E]">
            {RESULT_COPY.warnYourFamily}
          </p>
          <p className="rounded-xl bg-[#F8FAFC] border border-[#D8E1EA] p-4 text-[#0F1F2E] leading-relaxed">
            {result.family_message}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[54px] px-4 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <ShareIcon className="w-5 h-5 shrink-0" />
              <span>Send warning to family</span>
            </a>

            <button
              type="button"
              onClick={copyFamilyMessage}
              className="min-h-[54px] px-4 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {copiedNotice ? (
                <CheckIcon className="w-5 h-5 text-[#1B6E3C] shrink-0" />
              ) : (
                <CopyIcon className="w-5 h-5 shrink-0" />
              )}
              <span>Copy message</span>
            </button>

            <button
              type="button"
              onClick={handleShareFamilyMessage}
              className="min-h-[54px] px-4 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ShareIcon className="w-5 h-5 shrink-0" />
              <span>{RESULT_COPY.share}</span>
            </button>
          </div>

          {copiedNotice && (
            <p className="font-bold text-[#1B6E3C]" role="status">
              {RESULT_COPY.familyCopied}
            </p>
          )}
        </div>

        <p className="text-[0.85rem] text-[#334155]">
          If you already sent money, call 1930 immediately. Fast reporting can
          help freeze the money.
        </p>
      </div>

      {/* 5 rules card */}
      <div className="rounded-2xl border border-[#D8E1EA] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon className="w-6 h-6 text-[#0B6E4F] shrink-0" />
          <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
            {RESULT_COPY.fiveRulesTitle}
          </h3>
        </div>
        <ol className="space-y-2 list-decimal pl-6 text-[#0F1F2E]">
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
