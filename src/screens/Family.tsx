import { useState } from "react";
import type { FormEvent } from "react";
import { CheckIcon, CopyIcon, PhoneIcon, ShieldCheckIcon } from "../components/Icons";
import { FAMILY_COPY, FIVE_SAFETY_RULES } from "../constants";
import {
  loadTrustedContact,
  sanitizeTelHref,
  saveTrustedContact,
} from "../lib/trustedContact";

export function Family() {
  const [copied, setCopied] = useState(false);
  const [contact, setContact] = useState(() => loadTrustedContact());
  const [savedNotice, setSavedNotice] = useState(false);

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    FAMILY_COPY.whatsappShareMessage
  )}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(FAMILY_COPY.whatsappShareMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
    } catch {
      setCopied(true);
    }
  }

  function handleSaveTrusted(e: FormEvent) {
    e.preventDefault();
    saveTrustedContact(contact);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 4000);
  }

  const telHref = sanitizeTelHref(contact.phone);

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#0F1F2E]">
        {FAMILY_COPY.title}
      </h1>

      {/* Trusted person speed-call & safe word saved locally */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            Save a trusted person to call first
          </h2>
          <p className="text-[#334155]">
            If you get a scary call or scam warning, you will see a one-tap
            button to call this person right away. Saved only on this phone.
          </p>
        </div>

        <form onSubmit={handleSaveTrusted} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="trusted-name"
                className="block font-bold text-[#0F1F2E]"
              >
                Person’s name
              </label>
              <input
                id="trusted-name"
                type="text"
                value={contact.name}
                onChange={(e) =>
                  setContact((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Example: Son or Meera"
                className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="trusted-phone"
                className="block font-bold text-[#0F1F2E]"
              >
                Phone number
              </label>
              <input
                id="trusted-phone"
                type="tel"
                value={contact.phone}
                onChange={(e) =>
                  setContact((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="Example: +91 98..."
                className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="trusted-safeword"
              className="block font-bold text-[#0F1F2E]"
            >
              Our family safe word (optional)
            </label>
            <input
              id="trusted-safeword"
              type="text"
              value={contact.safeWord}
              onChange={(e) =>
                setContact((prev) => ({ ...prev, safeWord: e.target.value }))
              }
              placeholder="A secret word only your family knows"
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              className="min-h-[54px] px-5 py-3 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold cursor-pointer transition-colors"
            >
              Save on this phone
            </button>

            {telHref && (
              <a
                href={telHref}
                className="min-h-[54px] px-5 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <PhoneIcon className="w-5 h-5 shrink-0" />
                <span>
                  Test call {contact.name.trim() || "trusted person"}
                </span>
              </a>
            )}
          </div>

          {savedNotice && (
            <p className="font-bold text-[#1B6E3C]" role="status">
              Saved on this phone.
            </p>
          )}
        </form>
      </section>

      {/* Family safe word */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-[24px] font-bold tracking-tight text-[#0F1F2E]">
          {FAMILY_COPY.safeWordTitle}
        </h2>
        <p className="text-[#0F1F2E] leading-relaxed">
          {FAMILY_COPY.safeWordBody}
        </p>
        <p className="font-bold text-[#0F1F2E] leading-relaxed">
          {FAMILY_COPY.safeWordExtra}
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
