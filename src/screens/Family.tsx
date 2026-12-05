import { useState } from "react";
import type { FormEvent } from "react";
import {
  CheckIcon,
  CopyIcon,
  PhoneIcon,
  ShieldCheckIcon,
  TrashIcon,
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
    <div className="space-y-6 sm:space-y-8">
      <h1
        className="text-[34px] sm:text-[42px] font-extrabold tracking-tight leading-tight"
        style={{ color: "var(--ink)" }}
      >
        {FAMILY_COPY.title}
      </h1>

      {/* Up to 2 trusted people saved locally */}
      <section className="fs-card space-y-5">
        <div className="space-y-1.5">
          <h2
            className="text-[24px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            Call someone you trust (up to {MAX_TRUSTED_PEOPLE} people)
          </h2>
          <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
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
                className="rounded-[16px] border p-4 sm:p-5 space-y-4"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--page)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    className="text-[20px] font-extrabold"
                    style={{ color: "var(--ink)" }}
                  >
                    Trusted person {idx + 1}
                  </h3>
                  {hasValues && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(idx)}
                      className="min-h-[52px] px-3.5 py-2 rounded-[14px] bg-white border-[1.5px] font-bold text-[0.9rem] flex items-center gap-1.5 cursor-pointer transition-colors"
                      style={{
                        color: "var(--red)",
                        borderColor: "var(--red-line)",
                      }}
                    >
                      <TrashIcon className="w-4 h-4 shrink-0" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`trusted-name-${idx}`}
                      className="block font-bold"
                      style={{ color: "var(--ink)" }}
                    >
                      Name
                    </label>
                    <input
                      id={`trusted-name-${idx}`}
                      type="text"
                      value={person.name}
                      onChange={(e) => updateSlot(idx, "name", e.target.value)}
                      placeholder="Example: Meera"
                      className="w-full min-h-[52px] rounded-[14px] border-[1.5px] bg-white px-4 py-2.5"
                      style={{
                        borderColor: "var(--line)",
                        color: "var(--ink)",
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`trusted-phone-${idx}`}
                      className="block font-bold"
                      style={{ color: "var(--ink)" }}
                    >
                      Phone number
                    </label>
                    <input
                      id={`trusted-phone-${idx}`}
                      type="tel"
                      value={person.phone}
                      onChange={(e) => updateSlot(idx, "phone", e.target.value)}
                      placeholder="Example: +91 98..."
                      className="w-full min-h-[52px] rounded-[14px] border-[1.5px] bg-white px-4 py-2.5"
                      style={{
                        borderColor: "var(--line)",
                        color: "var(--ink)",
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`trusted-relation-${idx}`}
                      className="block font-bold"
                      style={{ color: "var(--ink)" }}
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
                      className="w-full min-h-[52px] rounded-[14px] border-[1.5px] bg-white px-4 py-2.5"
                      style={{
                        borderColor: "var(--line)",
                        color: "var(--ink)",
                      }}
                    />
                  </div>
                </div>

                {telHref && (
                  <a
                    href={telHref}
                    className="fs-btn-call inline-flex min-h-[52px] px-5 py-2.5 items-center justify-center gap-2"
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
            <p role="status" className="fs-warning-banner px-4 py-3 font-bold">
              Never enter OTP, PIN, card, or Aadhaar numbers here.
            </p>
          )}

          <button
            type="submit"
            className="fs-btn-primary w-full sm:w-auto px-6 py-3 cursor-pointer"
          >
            Save trusted people on this phone
          </button>

          {savedNotice && (
            <p
              className="font-bold"
              style={{ color: "var(--green)" }}
              role="status"
            >
              Saved on this phone.
            </p>
          )}
        </form>
      </section>

      {/* Family safe word tip (not stored) */}
      <section className="fs-card space-y-3">
        <h2
          className="text-[24px] font-extrabold tracking-tight"
          style={{ color: "var(--ink)" }}
        >
          {FAMILY_ALERT_COPY.safeWordTitle}
        </h2>
        <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
          {FAMILY_COPY.safeWordBody}
        </p>
        <p className="font-bold leading-relaxed" style={{ color: "var(--ink)" }}>
          {FAMILY_ALERT_COPY.safeWordTip}
        </p>
      </section>

      {/* Share this app */}
      <section className="fs-card space-y-4">
        <h2
          className="text-[24px] font-extrabold tracking-tight"
          style={{ color: "var(--ink)" }}
        >
          {FAMILY_COPY.shareTitle}
        </h2>
        <p
          className="rounded-[14px] border p-4 leading-relaxed"
          style={{
            backgroundColor: "var(--page)",
            borderColor: "var(--line)",
            color: "var(--ink)",
          }}
        >
          {FAMILY_COPY.whatsappShareMessage}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fs-btn-call px-5 py-3 flex items-center justify-center text-center"
          >
            {FAMILY_COPY.shareButton}
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="fs-btn-secondary px-5 py-3 min-h-[56px] flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {copied ? (
              <CheckIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--green)" }}
              />
            ) : (
              <CopyIcon className="w-5 h-5 shrink-0" />
            )}
            <span>{copied ? "Message copied" : "Copy message"}</span>
          </button>
        </div>
      </section>

      {/* Five rules */}
      <section className="fs-card space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon
            className="w-7 h-7 shrink-0"
            style={{ color: "var(--green)" }}
          />
          <h2
            className="text-[24px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {FAMILY_COPY.fiveRulesTitle}
          </h2>
        </div>
        <ol className="space-y-3 list-decimal pl-6" style={{ color: "var(--ink)" }}>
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
