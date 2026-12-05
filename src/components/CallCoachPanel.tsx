import { useEffect, useState } from "react";
import { CALL_COACH_COPY } from "../constants";
import {
  isSpeechSynthesisSupported,
  speakIndianEnglish,
  stopSpeaking,
} from "../lib/speech";
import { MessageSquareIcon, SpeakerIcon, StopSquareIcon } from "./Icons";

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
      ? "w-full min-h-[56px] px-5 py-3 rounded-[14px] bg-white border-[1.5px] border-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
      : "fs-btn-primary w-full px-5 py-3 flex items-center justify-center gap-2.5 cursor-pointer";

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={buttonClass}
        style={variant === "on-red" ? { color: "var(--ink)" } : undefined}
      >
        <MessageSquareIcon className="w-5 h-5 shrink-0" />
        <span>{CALL_COACH_COPY.buttonLabel}</span>
      </button>

      {isOpen && (
        <div
          aria-live="polite"
          className="fs-card space-y-4"
          style={{ color: "var(--ink)" }}
        >
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {CALL_COACH_COPY.title}
          </h3>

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

          <ol className="space-y-3">
            {CALL_COACH_COPY.lines.map((line, index) => {
              const isSpeakingThis = speakingIndex === index;
              return (
                <li
                  key={index}
                  className="rounded-[14px] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    borderColor: "var(--line)",
                    backgroundColor: "var(--page)",
                  }}
                >
                  <span
                    className="font-bold leading-snug"
                    style={{ color: "var(--ink)" }}
                  >
                    <span
                      className="tabular-nums mr-2"
                      style={{ color: "var(--navy)" }}
                    >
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
                      className="fs-btn-primary px-4 py-2 min-h-[52px] flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <StopSquareIcon className="w-4 h-4 shrink-0" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSpeakLine(index, line)}
                      className="fs-btn-secondary px-4 py-2 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <SpeakerIcon className="w-5 h-5 shrink-0" />
                      <span>Read aloud</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>

          <p
            className="rounded-[14px] border p-4 font-bold text-center"
            style={{
              backgroundColor: "var(--red-tint)",
              borderColor: "var(--red-line)",
              color: "var(--red)",
            }}
          >
            {CALL_COACH_COPY.closingLine}
          </p>
        </div>
      )}
    </div>
  );
}
