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
    return (
      <ShieldXIcon
        className="w-6 h-6 shrink-0"
        style={{ color: "var(--red)" }}
      />
    );
  }
  if (verdict === "SUSPICIOUS") {
    return (
      <WarningTriangleIcon
        className="w-6 h-6 shrink-0"
        style={{ color: "var(--amber)" }}
      />
    );
  }
  return (
    <ShieldCheckIcon
      className="w-6 h-6 shrink-0"
      style={{ color: "var(--green)" }}
    />
  );
}

function getBadgeInlineStyle(verdict: Verdict) {
  if (verdict === "SCAM") {
    return {
      backgroundColor: "var(--red-tint)",
      borderColor: "var(--red-line)",
      color: "var(--red)",
    };
  }
  if (verdict === "SUSPICIOUS") {
    return {
      backgroundColor: "var(--amber-tint)",
      borderColor: "var(--amber-line)",
      color: "var(--amber)",
    };
  }
  return {
    backgroundColor: "var(--green-tint)",
    borderColor: "var(--green)",
    color: "var(--green)",
  };
}

export function History({ items, onClearHistory }: HistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          className="text-[34px] sm:text-[42px] font-extrabold tracking-tight leading-tight"
          style={{ color: "var(--ink)" }}
        >
          My past checks
        </h1>

        {items.length > 0 && !confirmingClear && (
          <button
            type="button"
            onClick={() => setConfirmingClear(true)}
            className="min-h-[52px] px-4 py-2.5 rounded-[14px] bg-white border-[1.5px] font-bold cursor-pointer transition-colors"
            style={{
              color: "var(--red)",
              borderColor: "var(--red-line)",
            }}
          >
            Clear history
          </button>
        )}
      </div>

      {confirmingClear && (
        <div
          role="alertdialog"
          aria-labelledby="clear-history-title"
          className="rounded-[20px] border-2 p-5 space-y-4"
          style={{
            borderColor: "var(--red-line)",
            backgroundColor: "var(--red-tint)",
          }}
        >
          <p
            id="clear-history-title"
            className="font-bold"
            style={{ color: "var(--ink)" }}
          >
            Delete all past checks from this phone?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setConfirmingClear(false);
              }}
              className="fs-btn-danger px-5 py-3 cursor-pointer"
            >
              Yes, delete all
            </button>
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="fs-btn-secondary px-5 py-3 cursor-pointer"
            >
              Keep checks
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="fs-card p-8 text-center space-y-2">
          <p className="font-bold" style={{ color: "var(--ink)" }}>
            No past checks yet.
          </p>
          <p style={{ color: "var(--ink-2)" }}>
            When you check a message, it will be saved here on your phone.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const meta = VERDICT_META[item.verdict];
            return (
              <li key={item.id} className="fs-card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-2 rounded-[12px] px-3.5 py-1.5 border font-bold ${meta.tintBg} ${meta.borderColor} ${meta.accentText}`}
                    style={getBadgeInlineStyle(item.verdict)}
                  >
                    <HistoryVerdictIcon verdict={item.verdict} />
                    <span>{meta.label}</span>
                  </span>
                  <span
                    className="font-mono font-bold tabular-nums"
                    style={{ color: "var(--ink)" }}
                  >
                    {item.risk_score} / 100
                  </span>
                </div>

                <p className="font-bold" style={{ color: "var(--ink)" }}>
                  {item.scam_type}
                </p>

                <p className="text-[0.9rem]" style={{ color: "var(--ink-2)" }}>
                  {formatDateTime(item.date)}
                </p>

                <p
                  className="rounded-[14px] border p-4 leading-relaxed break-words"
                  style={{
                    backgroundColor: "var(--page)",
                    borderColor: "var(--line)",
                    color: "var(--ink)",
                  }}
                >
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
