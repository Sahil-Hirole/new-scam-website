import { useState } from "react";
import {
  ShieldCheckIcon,
  ShieldXIcon,
  WarningTriangleIcon,
} from "../components/Icons";
import { VERDICT_META } from "../constants";
import type { HistoryItem, Verdict } from "../types";

interface HistoryProps {
  items: HistoryItem[];
  onClearHistory: () => void;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function HistoryVerdictIcon({ verdict }: { verdict: Verdict }) {
  if (verdict === "SCAM") {
    return <ShieldXIcon className="w-6 h-6 text-[#C0261C] shrink-0" />;
  }
  if (verdict === "SUSPICIOUS") {
    return <WarningTriangleIcon className="w-6 h-6 text-[#A65A00] shrink-0" />;
  }
  return <ShieldCheckIcon className="w-6 h-6 text-[#1B6E3C] shrink-0" />;
}

export function History({ items, onClearHistory }: HistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#0F1F2E]">
          My past checks
        </h1>

        {items.length > 0 && !confirmingClear && (
          <button
            type="button"
            onClick={() => setConfirmingClear(true)}
            className="min-h-[52px] px-4 py-2.5 rounded-[14px] bg-white hover:bg-[#FEF2F2] text-[#C0261C] border-2 border-[#C0261C] font-bold cursor-pointer transition-colors"
          >
            Clear history
          </button>
        )}
      </div>

      {confirmingClear && (
        <div
          role="alertdialog"
          aria-labelledby="clear-history-title"
          className="rounded-[16px] border-2 border-[#C0261C] bg-[#FEF2F2] p-5 space-y-4"
        >
          <p id="clear-history-title" className="font-bold text-[#0F1F2E]">
            Delete all past checks from this phone?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setConfirmingClear(false);
              }}
              className="min-h-[54px] px-5 py-3 rounded-[14px] bg-[#C0261C] hover:bg-[#991B1B] text-white font-bold cursor-pointer"
            >
              Yes, delete all
            </button>
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="min-h-[54px] px-5 py-3 rounded-[14px] bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-[#0F1F2E] font-bold cursor-pointer"
            >
              Keep checks
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-[16px] border-2 border-[#C5D0D8] bg-white p-8 text-center space-y-2">
          <p className="font-bold text-[#0F1F2E]">No past checks yet.</p>
          <p className="text-[#0F1F2E]">
            When you check a message, it will be saved here on your phone.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const meta = VERDICT_META[item.verdict];
            return (
              <li
                key={item.id}
                className="rounded-[16px] border-2 border-[#C5D0D8] bg-white p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-2 rounded-[10px] px-3 py-1 border-2 font-bold ${meta.tintBg} ${meta.borderColor} ${meta.accentText}`}
                  >
                    <HistoryVerdictIcon verdict={item.verdict} />
                    <span>{meta.label}</span>
                  </span>
                  <span className="font-bold tabular-nums text-[#0F1F2E]">
                    {item.risk_score}/100
                  </span>
                </div>

                <p className="font-bold text-[#0F1F2E]">{item.scam_type}</p>

                <p className="text-[0.9rem] text-[#0F1F2E]">
                  {formatDateTime(item.date)}
                </p>

                <p className="rounded-[14px] bg-[#F4F7F9] border-2 border-[#C5D0D8] p-3.5 text-[#0F1F2E] leading-relaxed break-words">
                  {item.text}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
