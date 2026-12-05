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
    <footer className="border-t border-[#D8E1EA] bg-white mt-auto">
      <div className="max-w-5xl mx-auto px-4 py-7 space-y-4">
        <div className="space-y-2">
          <h2 className="font-bold text-[#0F1F2E] text-[1rem]">
            About Scam Check &amp; How It Works
          </h2>
          <p className="text-[#334155] text-[0.9rem] leading-relaxed">
            Scam Check checks what you share against known scam signs and AI
            safety rules at the same time. Your messages stay on your phone,
            except for the check itself. We never use accounts, logins, or
            tracking.
          </p>
        </div>

        {onNavigate && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.9rem]">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="min-h-[52px] text-[#0B4F9E] font-bold hover:underline cursor-pointer"
            >
              Check a call or message
            </button>
            <button
              type="button"
              onClick={() => onNavigate("live")}
              className="min-h-[52px] text-[#0B4F9E] font-bold hover:underline cursor-pointer"
            >
              I’m on a call right now
            </button>
            <button
              type="button"
              onClick={() => onNavigate("emergency")}
              className="min-h-[52px] text-[#C0261C] font-bold hover:underline cursor-pointer"
            >
              I shared OTP or sent money
            </button>
            <button
              type="button"
              onClick={() => onNavigate("real-company")}
              className="min-h-[52px] text-[#0B4F9E] font-bold hover:underline cursor-pointer"
            >
              Call the real company
            </button>
            <button
              type="button"
              onClick={() => onNavigate("evidence")}
              className="min-h-[52px] text-[#0B4F9E] font-bold hover:underline cursor-pointer"
            >
              Save scam details
            </button>
            <button
              type="button"
              onClick={() => onNavigate("learn")}
              className="min-h-[52px] text-[#0B4F9E] font-bold hover:underline cursor-pointer"
            >
              Learn common scams
            </button>
            <button
              type="button"
              onClick={() => onNavigate("family")}
              className="min-h-[52px] text-[#0B4F9E] font-bold hover:underline cursor-pointer"
            >
              Trusted people
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[#E2E8F0] text-[#0F1F2E] text-[0.9rem]">
          <p className="leading-relaxed">
            {FOOTER_TEXT_PREFIX}
            <a
              href={`tel:${HELPLINE_NUMBER}`}
              className="inline-flex items-center justify-center min-h-[52px] px-1.5 font-bold text-[#C0261C] underline underline-offset-4 hover:text-[#991B1B]"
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
