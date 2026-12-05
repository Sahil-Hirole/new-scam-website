import { useState } from "react";
import type { FormEvent } from "react";
import { Trash2 } from "lucide-react";
import {
  CheckIcon,
  CopyIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "../components/Icons";
import {
  FAMILY_ALERT_COPY,
  FAMILY_COPY,
  FIVE_SAFETY_RULES,
} from "../constants";
import { maskSensitiveData } from "../lib/rules";
import {
  loadTrustedPeople,
  MAX_TRUSTED_PEOPLE,
  sanitizeTelHref,
  saveTrustedPeople,
} from "../lib/trustedContact";
import type { TrustedPerson } from "../types";

function makeEmptySlot(index: number): TrustedPerson {
  return {
    id: `trusted-${index + 1}`,
    name: "",
    phone: "",
    relationship: "",
  };
}

function toTwoSlots(saved: TrustedPerson[]): [TrustedPerson, TrustedPerson] {
  return [
    saved[0] ?? makeEmptySlot(0),
    saved[1] ?? makeEmptySlot(1),
  ];
}

export function Family() {
  const [copied, setCopied] = useState(false);
  const [slots, setSlots] = useState<[TrustedPerson, TrustedPerson]>(() =>
    toTwoSlots(loadTrustedPeople())
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    FAMILY_COPY.whatsappShareMessage
  )}`;

  const hasSensitiveInput = slots.some(
    (p) =>
      maskSensitiveData(p.name).didMask ||
      maskSensitiveData(p.relationship).didMask
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(FAMILY_COPY.whatsappShareMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
    } catch {
      setCopied(true);
    }
  }

  function updateSlot(
    index: 0 | 1,
    field: "name" | "phone" | "relationship",
    value: string
  ) {
    setSlots((prev) => {
      const next: [TrustedPerson, TrustedPerson] = [{ ...prev[0] }, { ...prev[1] }];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function handleClearSlot(index: 0 | 1) {
    setSlots((prev) => {
      const next: [TrustedPerson, TrustedPerson] = [{ ...prev[0] }, { ...prev[1] }];
      next[index] = makeEmptySlot(index);
      const persisted = saveTrustedPeople(next);
      return toTwoSlots(persisted);
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 4000);
  }

  function handleSaveTrusted(e: FormEvent) {
    e.preventDefault();
    const saved = saveTrustedPeople(slots);
    setSlots(toTwoSlots(saved));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 4000);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#0F1F2E]">
        {FAMILY_COPY.title}
      </h1>

      {/* Up to 2 trusted people saved locally */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            Call someone you trust (up to {MAX_TRUSTED_PEOPLE} people)
          </h2>
          <p className="text-[#334155]">
            Before sending money, call this person. We save these details only
            on your phone and never read your phone’s contacts or send messages
            automatically.
          </p>
        </div>

        <form onSubmit={handleSaveTrusted} className="space-y-5">
          {([0, 1] as const).map((idx) => {
            const person = slots[idx];
            const telHref = sanitizeTelHref(person.phone);
            const hasValues = Boolean(
              person.name.trim() ||
                person.phone.trim() ||
                person.relationship.trim()
            );

            return (
              <div
                key={person.id}
                className="rounded-2xl border border-[#D8E1EA] bg-[#F8FAFC] p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[20px] font-bold text-[#0F1F2E]">
                    Trusted person {idx + 1}
                  </h3>
                  {hasValues && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(idx)}
                      className="min-h-[52px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#FEF2F2] text-[#C0261C] border border-[#FCA5A5] font-bold text-[0.9rem] flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`trusted-name-${idx}`}
                      className="block font-bold text-[#0F1F2E]"
                    >
                      Name
                    </label>
                    <input
                      id={`trusted-name-${idx}`}
                      type="text"
                      value={person.name}
                      onChange={(e) => updateSlot(idx, "name", e.target.value)}
                      placeholder="Example: Meera"
                      className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-white px-4 py-2.5 text-[#0F1F2E]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`trusted-phone-${idx}`}
                      className="block font-bold text-[#0F1F2E]"
                    >
                      Phone number
                    </label>
                    <input
                      id={`trusted-phone-${idx}`}
                      type="tel"
                      value={person.phone}
                      onChange={(e) => updateSlot(idx, "phone", e.target.value)}
                      placeholder="Example: +91 98..."
                      className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-white px-4 py-2.5 text-[#0F1F2E]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`trusted-relation-${idx}`}
                      className="block font-bold text-[#0F1F2E]"
                    >
                      Relationship
                    </label>
                    <input
                      id={`trusted-relation-${idx}`}
                      type="text"
                      value={person.relationship}
                      onChange={(e) =>
                        updateSlot(idx, "relationship", e.target.value)
                      }
                      placeholder="Example: Daughter, Son, Friend"
                      className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-white px-4 py-2.5 text-[#0F1F2E]"
                    />
                  </div>
                </div>

                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex min-h-[52px] px-5 py-2.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold items-center justify-center gap-2 transition-colors"
                  >
                    <PhoneIcon className="w-5 h-5 shrink-0" />
                    <span>
                      Test call {person.name.trim() || `Person ${idx + 1}`}
                    </span>
                  </a>
                )}
              </div>
            );
          })}

          {hasSensitiveInput && (
            <p
              role="status"
              className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#0F1F2E] font-bold"
            >
              Never enter OTP, PIN, card, or Aadhaar numbers here.
            </p>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[54px] px-6 py-3 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold cursor-pointer transition-colors"
          >
            Save trusted people on this phone
          </button>

          {savedNotice && (
            <p className="font-bold text-[#1B6E3C]" role="status">
              Saved on this phone.
            </p>
          )}
        </form>
      </section>

      {/* Family safe word tip (not stored) */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
          {FAMILY_ALERT_COPY.safeWordTitle}
        </h2>
        <p className="text-[#0F1F2E] leading-relaxed">
          {FAMILY_COPY.safeWordBody}
        </p>
        <p className="font-bold text-[#0F1F2E] leading-relaxed">
          {FAMILY_ALERT_COPY.safeWordTip}
        </p>
      </section>

      {/* Share this app */}
      <section className="rounded-2xl border border-[#0B6E69] bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
          {FAMILY_COPY.shareTitle}
        </h2>
        <p className="rounded-xl bg-[#F4F7F9] border border-[#D8E1EA] p-4 text-[#0F1F2E] leading-relaxed">
          {FAMILY_COPY.whatsappShareMessage}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[56px] px-5 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold flex items-center justify-center text-center transition-colors"
          >
            {FAMILY_COPY.shareButton}
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[56px] px-5 py-3 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
          >
            {copied ? (
              <CheckIcon className="w-5 h-5 text-[#1B6E3C] shrink-0" />
            ) : (
              <CopyIcon className="w-5 h-5 shrink-0" />
            )}
            <span>{copied ? "Message copied" : "Copy message"}</span>
          </button>
        </div>
      </section>

      {/* Five rules */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon className="w-7 h-7 text-[#0B6E4F] shrink-0" />
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            {FAMILY_COPY.fiveRulesTitle}
          </h2>
        </div>
        <ol className="space-y-3 list-decimal pl-6 text-[#0F1F2E]">
          {FIVE_SAFETY_RULES.map((rule, index) => (
            <li key={index} className="leading-relaxed">
              {rule}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
