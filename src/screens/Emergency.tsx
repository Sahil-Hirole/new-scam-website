import { useState } from "react";
import type { FormEvent } from "react";
import { ExternalLink } from "lucide-react";
import {
  CheckIcon,
  CopyIcon,
  PhoneIcon,
  WarningTriangleIcon,
} from "../components/Icons";
import { EMERGENCY_COPY, HELPLINE_NUMBER } from "../constants";
import { generateComplaintSummary } from "../lib/gemini";
import { maskSensitiveData } from "../lib/rules";
import type { ComplaintAnswers } from "../types";

const RECOVERY_CHECKLIST = [
  "Called 1930 to freeze the money",
  "Called my bank using the number on the back of my card",
  "Saved screenshots of chats, payment receipts, and caller numbers",
  "Reported at cybercrime.gov.in",
  "Changed banking password and UPI PIN",
];

export function Emergency() {
  const [answers, setAnswers] = useState<ComplaintAnswers>({
    whatHappened: "",
    whenHappened: "",
    amountSent: "",
    howContacted: "",
    transactionId: "",
  });

  const [checkedItems, setCheckedItems] = useState<number[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [complaintSummary, setComplaintSummary] = useState<string | null>(null);
  const [summarySource, setSummarySource] = useState<"gemini" | "rules" | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const allAnswered =
    answers.whatHappened.trim().length > 0 &&
    answers.whenHappened.trim().length > 0 &&
    answers.amountSent.trim().length > 0 &&
    answers.howContacted.trim().length > 0 &&
    answers.transactionId.trim().length > 0;

  const hasSensitiveInput = Object.values(answers).some(
    (val) => maskSensitiveData(val).didMask
  );

  function toggleChecklistItem(index: number) {
    setCheckedItems((prev) =>
      prev.includes(index)
        ? prev.filter((item) => item !== index)
        : [...prev, index]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!allAnswered || isGenerating) return;

    setIsGenerating(true);
    setCopied(false);
    const { summary, source } = await generateComplaintSummary(answers);
    setComplaintSummary(summary);
    setSummarySource(source);
    setIsGenerating(false);
  }

  async function handleCopySummary() {
    if (!complaintSummary) return;
    try {
      await navigator.clipboard.writeText(complaintSummary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
    } catch {
      setCopied(true);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-[#FCA5A5] bg-[#FEF2F2] text-[#0F1F2E] p-5 sm:p-6 space-y-2">
        <div className="flex items-start gap-3">
          <WarningTriangleIcon className="w-8 h-8 text-[#C0261C] shrink-0 mt-0.5" />
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight">
            {EMERGENCY_COPY.title}
          </h1>
        </div>
        <p className="text-[#0F1F2E]">
          Stay calm. Do not blame yourself. Follow these steps one by one.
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

      {/* Act now: 5 numbered steps */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
          {EMERGENCY_COPY.sectionTitle}
        </h2>
        <ol className="space-y-4">
          {EMERGENCY_COPY.steps.map((step, index) => (
            <li
              key={index}
              className="flex items-start gap-3 text-[#0F1F2E] leading-relaxed"
            >
              <span className="shrink-0 w-9 h-9 rounded-full bg-[#C0261C] text-white font-bold flex items-center justify-center tabular-nums">
                {index + 1}
              </span>
              <span className="pt-1">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Interactive Recovery Checklist */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            Track your emergency steps
          </h2>
          <span className="font-bold text-[#0B4F9E] tabular-nums">
            {checkedItems.length} of {RECOVERY_CHECKLIST.length} done
          </span>
        </div>

        <div className="space-y-2.5">
          {RECOVERY_CHECKLIST.map((item, idx) => {
            const done = checkedItems.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleChecklistItem(idx)}
                aria-pressed={done}
                className={`w-full min-h-[54px] p-3.5 rounded-xl border-2 text-left flex items-center gap-3 cursor-pointer transition-colors ${
                  done
                    ? "bg-[#F0FDF4] border-[#1B6E3C] text-[#0F1F2E]"
                    : "bg-[#F8FAFC] border-[#D8E1EA] text-[#0F1F2E] hover:border-[#94A3B8]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 ${
                    done
                      ? "bg-[#1B6E3C] border-[#1B6E3C] text-white"
                      : "bg-white border-[#94A3B8]"
                  }`}
                >
                  {done && <CheckIcon className="w-4 h-4" />}
                </span>
                <span className={done ? "font-bold line-through opacity-80" : "font-bold"}>
                  {item}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Official Government Reporting Links */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
          Official places to report fraud in India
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
                  className="min-h-[48px] px-3 py-1.5 rounded-xl bg-[#F4F7F9] hover:bg-[#E2E8F0] text-[#0F1F2E] border border-[#D8E1EA] text-[0.85rem] font-bold cursor-pointer"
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
              {copied ? (
                <CheckIcon className="w-5 h-5 shrink-0" />
              ) : (
                <CopyIcon className="w-5 h-5 shrink-0" />
              )}
              <span>{copied ? "Complaint copied" : "Copy complaint"}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
