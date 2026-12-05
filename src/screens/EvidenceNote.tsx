import { useState } from "react";
import { Download, Lock, Trash2 } from "lucide-react";
import {
  CheckIcon,
  CopyIcon,
  ShareIcon,
  WarningTriangleIcon,
} from "../components/Icons";
import {
  EVIDENCE_NOTE_COPY,
  EVIDENCE_NOTE_STORAGE_KEY,
} from "../constants";
import { maskSensitiveData } from "../lib/rules";
import type { EvidenceNote } from "../types";

const EMPTY_NOTE: EvidenceNote = {
  dateTime: "",
  callerNumber: "",
  messageOrLink: "",
  whatClaimed: "",
  amount: "",
  transactionId: "",
  bankOrUpiApp: "",
  whatIDid: "",
};

function sanitizeNoteFields(note: EvidenceNote): {
  cleaned: EvidenceNote;
  didMask: boolean;
} {
  let didMask = false;
  const cleanField = (val: string) => {
    const res = maskSensitiveData(val);
    if (res.didMask) didMask = true;
    return res.maskedText;
  };

  return {
    cleaned: {
      dateTime: cleanField(note.dateTime),
      callerNumber: cleanField(note.callerNumber),
      messageOrLink: cleanField(note.messageOrLink),
      whatClaimed: cleanField(note.whatClaimed),
      amount: cleanField(note.amount),
      transactionId: cleanField(note.transactionId),
      bankOrUpiApp: cleanField(note.bankOrUpiApp),
      whatIDid: cleanField(note.whatIDid),
      updatedAt: new Date().toISOString(),
    },
    didMask,
  };
}

function loadEvidenceNote(): EvidenceNote {
  try {
    const raw = window.localStorage.getItem(EVIDENCE_NOTE_STORAGE_KEY);
    if (!raw) return EMPTY_NOTE;
    const parsed = JSON.parse(raw) as Partial<EvidenceNote>;
    return {
      dateTime: typeof parsed.dateTime === "string" ? parsed.dateTime : "",
      callerNumber:
        typeof parsed.callerNumber === "string" ? parsed.callerNumber : "",
      messageOrLink:
        typeof parsed.messageOrLink === "string" ? parsed.messageOrLink : "",
      whatClaimed:
        typeof parsed.whatClaimed === "string" ? parsed.whatClaimed : "",
      amount: typeof parsed.amount === "string" ? parsed.amount : "",
      transactionId:
        typeof parsed.transactionId === "string" ? parsed.transactionId : "",
      bankOrUpiApp:
        typeof parsed.bankOrUpiApp === "string" ? parsed.bankOrUpiApp : "",
      whatIDid: typeof parsed.whatIDid === "string" ? parsed.whatIDid : "",
    };
  } catch {
    return EMPTY_NOTE;
  }
}

function formatEvidenceSummary(note: EvidenceNote): string {
  const safe = sanitizeNoteFields(note).cleaned;
  const lines = [
    "SCAM DETAILS SUMMARY",
    `Date and time: ${safe.dateTime.trim() || "Not written"}`,
    `Caller number: ${safe.callerNumber.trim() || "Not written"}`,
    `Message text or link: ${safe.messageOrLink.trim() || "Not written"}`,
    `What they claimed: ${safe.whatClaimed.trim() || "Not written"}`,
    `Amount: ${safe.amount.trim() || "Not written"}`,
    `Transaction ID: ${safe.transactionId.trim() || "Not written"}`,
    `Bank or UPI app: ${safe.bankOrUpiApp.trim() || "Not written"}`,
    `What I did: ${safe.whatIDid.trim() || "Not written"}`,
  ];
  return lines.join("\n");
}

export function EvidenceNoteScreen() {
  const [note, setNote] = useState<EvidenceNote>(() => loadEvidenceNote());
  const [didMaskAny, setDidMaskAny] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [downloadedNotice, setDownloadedNotice] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const hasAnyContent = Boolean(
    note.dateTime.trim() ||
      note.callerNumber.trim() ||
      note.messageOrLink.trim() ||
      note.whatClaimed.trim() ||
      note.amount.trim() ||
      note.transactionId.trim() ||
      note.bankOrUpiApp.trim() ||
      note.whatIDid.trim()
  );

  function updateField(field: keyof EvidenceNote, value: string) {
    setNote((prev) => {
      const updated = { ...prev, [field]: value };
      const { cleaned, didMask } = sanitizeNoteFields(updated);
      setDidMaskAny(didMask);
      try {
        window.localStorage.setItem(
          EVIDENCE_NOTE_STORAGE_KEY,
          JSON.stringify(cleaned)
        );
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  }

  function handleClearAll() {
    setNote(EMPTY_NOTE);
    setDidMaskAny(false);
    setConfirmClear(false);
    try {
      window.localStorage.removeItem(EVIDENCE_NOTE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  const summaryText = formatEvidenceSummary(note);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 4000);
    } catch {
      setCopiedNotice(true);
    }
  }

  function handleDownloadTxt() {
    const blob = new Blob([summaryText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "scam-details.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedNotice(true);
    window.setTimeout(() => setDownloadedNotice(false), 4000);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#0F1F2E]">
          {EVIDENCE_NOTE_COPY.title}
        </h1>
        <p className="text-[#334155] leading-relaxed">
          {EVIDENCE_NOTE_COPY.subtitle}
        </p>
      </div>

      {/* Prominent warning: never type OTP, card, Aadhaar, or PIN */}
      <div className="rounded-2xl border-2 border-[#C0261C] bg-[#FEF2F2] p-4 sm:p-5 flex items-start gap-3 text-[#0F1F2E]">
        <WarningTriangleIcon className="w-7 h-7 text-[#C0261C] shrink-0 mt-0.5" />
        <p className="font-bold leading-snug">{EVIDENCE_NOTE_COPY.warning}</p>
      </div>

      {didMaskAny && (
        <div
          role="status"
          className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#0F1F2E] font-bold"
        >
          {EVIDENCE_NOTE_COPY.maskedNotice}
        </div>
      )}

      <div className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ev-datetime"
              className="block font-bold text-[#0F1F2E]"
            >
              Date and time
            </label>
            <input
              id="ev-datetime"
              type="text"
              value={note.dateTime}
              onChange={(e) => updateField("dateTime", e.target.value)}
              placeholder="Example: Today at 11:30 AM"
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ev-caller"
              className="block font-bold text-[#0F1F2E]"
            >
              Caller number
            </label>
            <input
              id="ev-caller"
              type="text"
              value={note.callerNumber}
              onChange={(e) => updateField("callerNumber", e.target.value)}
              placeholder="Example: +91 98..."
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ev-message"
            className="block font-bold text-[#0F1F2E]"
          >
            Message text or link
          </label>
          <textarea
            id="ev-message"
            rows={3}
            value={note.messageOrLink}
            onChange={(e) => updateField("messageOrLink", e.target.value)}
            placeholder="Paste the SMS, WhatsApp message, or link text here"
            className="w-full rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] p-4 text-[#0F1F2E] leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ev-claimed"
              className="block font-bold text-[#0F1F2E]"
            >
              What they claimed
            </label>
            <input
              id="ev-claimed"
              type="text"
              value={note.whatClaimed}
              onChange={(e) => updateField("whatClaimed", e.target.value)}
              placeholder="Example: Fake CBI officer / KYC blocked"
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ev-amount"
              className="block font-bold text-[#0F1F2E]"
            >
              Amount
            </label>
            <input
              id="ev-amount"
              type="text"
              value={note.amount}
              onChange={(e) => updateField("amount", e.target.value)}
              placeholder="Example: Rs 15,000 (or Rs 0)"
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ev-txid" className="block font-bold text-[#0F1F2E]">
              Transaction ID
            </label>
            <input
              id="ev-txid"
              type="text"
              value={note.transactionId}
              onChange={(e) => updateField("transactionId", e.target.value)}
              placeholder="Example: UPI Ref 4321... (if any)"
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ev-bank" className="block font-bold text-[#0F1F2E]">
              Bank or UPI app
            </label>
            <input
              id="ev-bank"
              type="text"
              value={note.bankOrUpiApp}
              onChange={(e) => updateField("bankOrUpiApp", e.target.value)}
              placeholder="Example: SBI / PhonePe / GPay"
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ev-whatidid"
            className="block font-bold text-[#0F1F2E]"
          >
            What I did
          </label>
          <textarea
            id="ev-whatidid"
            rows={3}
            value={note.whatIDid}
            onChange={(e) => updateField("whatIDid", e.target.value)}
            placeholder="Example: Hung up, called 1930, asked bank to block card"
            className="w-full rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] p-4 text-[#0F1F2E] leading-relaxed"
          />
        </div>

        <div className="flex items-center gap-2 text-[0.9rem] text-[#334155]">
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{EVIDENCE_NOTE_COPY.localNotice}</span>
        </div>

        {/* Action buttons: Copy summary, Share on WhatsApp, Download as text file */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="min-h-[56px] px-4 py-3 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {copiedNotice ? (
              <CheckIcon className="w-5 h-5 shrink-0" />
            ) : (
              <CopyIcon className="w-5 h-5 shrink-0" />
            )}
            <span>{copiedNotice ? "Summary copied" : "Copy summary"}</span>
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[56px] px-4 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <ShareIcon className="w-5 h-5 shrink-0" />
            <span>Share on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="min-h-[56px] px-4 py-3 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border-2 border-[#0F1F2E] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {downloadedNotice ? "Downloaded" : "Download as a text file"}
            </span>
          </button>
        </div>

        {hasAnyContent && !confirmClear && (
          <div className="pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[52px] px-4 py-2 rounded-xl bg-white hover:bg-[#FEF2F2] text-[#C0261C] border border-[#FCA5A5] font-bold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Clear saved details</span>
            </button>
          </div>
        )}

        {confirmClear && (
          <div
            role="alertdialog"
            aria-labelledby="clear-evidence-title"
            className="rounded-xl border-2 border-[#C0261C] bg-[#FEF2F2] p-4 space-y-3"
          >
            <p id="clear-evidence-title" className="font-bold text-[#0F1F2E]">
              Delete these saved scam details from this phone?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[52px] px-4 py-2.5 rounded-xl bg-[#C0261C] text-white font-bold cursor-pointer"
              >
                Yes, clear details
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[52px] px-4 py-2.5 rounded-xl bg-white text-[#0F1F2E] border border-[#0F1F2E] font-bold cursor-pointer"
              >
                Keep details
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
