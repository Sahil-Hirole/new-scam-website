import {
  FOOTER_TEXT_PREFIX,
  FOOTER_TEXT_SUFFIX,
  HELPLINE_NUMBER,
} from "../constants";
import type { Screen } from "../types";

interface FooterProps {
  onNavigate?: (screen: Screen) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer
      className="border-t bg-white mt-auto"
      style={{
        borderTopColor: "var(--line)",
        backgroundColor: "var(--surface)",
      }}
    >
      <div className="max-w-[1120px] mx-auto px-4 py-6 space-y-4">
        <p
          className="text-[0.88rem] leading-relaxed"
          style={{ color: "var(--ink-2)" }}
        >
          <span className="font-bold" style={{ color: "var(--ink)" }}>
            About Scam Check:
          </span>{" "}
          Scam Check checks what you share against known scam signs and AI
          safety rules at the same time. Your messages stay on your phone,
          except for the check itself. We never use accounts, logins, or
          tracking.
        </p>

        {onNavigate && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.88rem]">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--navy)" }}
            >
              Check a call or message
            </button>
            <button
              type="button"
              onClick={() => onNavigate("live")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--navy)" }}
            >
              I’m on a call right now
            </button>
            <button
              type="button"
              onClick={() => onNavigate("emergency")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--red)" }}
            >
              I shared OTP or sent money
            </button>
            <button
              type="button"
              onClick={() => onNavigate("real-company")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--navy)" }}
            >
              Call the real company
            </button>
            <button
              type="button"
              onClick={() => onNavigate("evidence")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--navy)" }}
            >
              Save scam details
            </button>
            <button
              type="button"
              onClick={() => onNavigate("learn")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--navy)" }}
            >
              Learn common scams
            </button>
            <button
              type="button"
              onClick={() => onNavigate("family")}
              className="min-h-[52px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--navy)" }}
            >
              Trusted people
            </button>
          </div>
        )}

        <div
          className="pt-3 border-t text-[0.9rem]"
          style={{ borderTopColor: "var(--line)", color: "var(--ink-2)" }}
        >
          <p className="leading-relaxed">
            {FOOTER_TEXT_PREFIX}
            <a
              href={`tel:${HELPLINE_NUMBER}`}
              className="inline-flex items-center justify-center min-h-[52px] px-1.5 font-bold underline underline-offset-4"
              style={{ color: "var(--green)" }}
            >
              {HELPLINE_NUMBER}
            </a>
            {FOOTER_TEXT_SUFFIX}
          </p>
        </div>
      </div>
    </footer>
  );
}
