import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { CALL_COACH_COPY } from "../constants";
import {
  isSpeechSynthesisSupported,
  speakIndianEnglish,
  stopSpeaking,
} from "../lib/speech";
import { SpeakerIcon, StopSquareIcon } from "./Icons";

interface CallCoachPanelProps {
  variant?: "default" | "on-red";
  defaultOpen?: boolean;
}

export function CallCoachPanel({
  variant = "default",
  defaultOpen = false,
}: CallCoachPanelProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  function handleSpeakLine(index: number, line: string) {
    if (!isSpeechSynthesisSupported()) {
      setSpeechNotice(
        "Read aloud is not available on this phone. Please read the line on screen."
      );
      return;
    }

    setSpeechNotice(null);
    const ok = speakIndianEnglish(
      line,
      () => setSpeakingIndex(index),
      () => setSpeakingIndex(null),
      () => {
        setSpeakingIndex(null);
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

  const buttonClass =
    variant === "on-red"
      ? "w-full min-h-[58px] px-5 py-3.5 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
      : "w-full min-h-[58px] px-5 py-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133866] text-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors";

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={buttonClass}
      >
        <MessageCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
        <span>{CALL_COACH_COPY.buttonLabel}</span>
      </button>

      {isOpen && (
        <div
          aria-live="polite"
          className="rounded-2xl border-2 border-[#0F1F2E] bg-white text-[#0F1F2E] p-5 space-y-4"
        >
          <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
            {CALL_COACH_COPY.title}
          </h3>

          {speechNotice && (
            <p
              role="status"
              className="rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] px-4 py-3 text-[#0F1F2E]"
            >
              {speechNotice}
            </p>
          )}

          <ol className="space-y-3">
            {CALL_COACH_COPY.lines.map((line, index) => {
              const isSpeakingThis = speakingIndex === index;
              return (
                <li
                  key={index}
                  className="rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <span className="font-bold text-[#0F1F2E] leading-snug">
                    <span className="tabular-nums mr-2 text-[#0B4F9E]">
                      {index + 1}.
                    </span>
                    “{line}”
                  </span>

                  {isSpeakingThis ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setSpeakingIndex(null);
                      }}
                      className="min-h-[52px] px-4 py-2 rounded-xl bg-[#0B2545] text-white font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <StopSquareIcon className="w-4 h-4 shrink-0" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSpeakLine(index, line)}
                      className="min-h-[52px] px-4 py-2 rounded-xl bg-white hover:bg-[#EFF6FF] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
                    >
                      <SpeakerIcon className="w-5 h-5 shrink-0" />
                      <span>Read aloud</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>

          <p className="rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] p-4 font-bold text-[#C0261C] text-center">
            {CALL_COACH_COPY.closingLine}
          </p>
        </div>
      )}
    </div>
  );
}
