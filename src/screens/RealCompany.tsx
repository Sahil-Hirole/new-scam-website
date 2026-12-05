import { useState } from "react";
import {
  Building2,
  Landmark,
  Package,
  Shield,
  Smartphone,
  Wallet,
} from "lucide-react";
import { ShieldCheckIcon, WarningTriangleIcon } from "../components/Icons";
import { REAL_COMPANY_COPY } from "../constants";

function CompanyIcon({ id }: { id: string }) {
  switch (id) {
    case "bank":
      return <Landmark className="w-6 h-6 shrink-0" aria-hidden="true" />;
    case "upi":
      return <Wallet className="w-6 h-6 shrink-0" aria-hidden="true" />;
    case "courier":
      return <Package className="w-6 h-6 shrink-0" aria-hidden="true" />;
    case "mobile":
      return <Smartphone className="w-6 h-6 shrink-0" aria-hidden="true" />;
    case "insurance":
      return <Shield className="w-6 h-6 shrink-0" aria-hidden="true" />;
    default:
      return <Building2 className="w-6 h-6 shrink-0" aria-hidden="true" />;
  }
}

export function RealCompanyScreen() {
  const [selectedId, setSelectedId] = useState<string>("bank");

  const selectedChoice =
    REAL_COMPANY_COPY.choices.find((c) => c.id === selectedId) ??
    REAL_COMPANY_COPY.choices[0];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#0F1F2E]">
          {REAL_COMPANY_COPY.title}
        </h1>
        <p className="text-[#334155] leading-relaxed">
          {REAL_COMPANY_COPY.subtitle}
        </p>
      </div>

      {/* Prominent warning */}
      <div className="rounded-2xl border-2 border-[#C0261C] bg-[#FEF2F2] p-4 sm:p-5 flex items-start gap-3 text-[#0F1F2E]">
        <WarningTriangleIcon className="w-7 h-7 text-[#C0261C] shrink-0 mt-0.5" />
        <p className="font-bold leading-snug">{REAL_COMPANY_COPY.warning}</p>
      </div>

      {/* Six company type choices */}
      <div
        role="radiogroup"
        aria-label={REAL_COMPANY_COPY.subtitle}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
      >
        {REAL_COMPANY_COPY.choices.map((choice) => {
          const isSelected = choice.id === selectedId;
          return (
            <button
              key={choice.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedId(choice.id)}
              className={`min-h-[68px] p-4 rounded-2xl border-2 text-left flex items-start gap-3 cursor-pointer transition-colors ${
                isSelected
                  ? "bg-[#EFF6FF] border-[#0B4F9E] text-[#0F1F2E]"
                  : "bg-white border-[#D8E1EA] text-[#0F1F2E] hover:border-[#94A3B8]"
              }`}
            >
              <span
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  isSelected
                    ? "bg-[#0B4F9E] text-white"
                    : "bg-[#F4F7F9] text-[#0B2545]"
                }`}
              >
                <CompanyIcon id={choice.id} />
              </span>
              <span className="space-y-0.5">
                <span className="block font-bold leading-snug">
                  {choice.label}
                </span>
                <span className="block text-[0.85rem] text-[#334155] leading-snug">
                  {choice.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Safe steps panel */}
      <section
        aria-live="polite"
        className="rounded-2xl border-2 border-[#0B6E4F] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon className="w-7 h-7 text-[#0B6E4F] shrink-0" />
          <h2 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#0F1F2E]">
            {REAL_COMPANY_COPY.safeStepsTitlePrefix}{" "}
            {selectedChoice.label.toLowerCase()}
          </h2>
        </div>

        <ol className="space-y-3">
          {REAL_COMPANY_COPY.safeSteps.map((step, index) => (
            <li
              key={index}
              className="rounded-xl bg-[#F0FDF4] border border-[#86EFAC] p-4 flex items-start gap-3 text-[#0F1F2E] font-bold leading-relaxed"
            >
              <span className="shrink-0 w-8 h-8 rounded-full bg-[#0B6E4F] text-white flex items-center justify-center tabular-nums">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
