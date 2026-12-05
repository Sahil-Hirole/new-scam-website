import { useState } from "react";
import {
  BuildingIcon,
  LandmarkIcon,
  PackageIcon,
  ShieldCheckIcon,
  ShieldIcon,
  SmartphoneIcon,
  WalletIcon,
  WarningTriangleIcon,
} from "../components/Icons";
import { REAL_COMPANY_COPY } from "../constants";

function CompanyIcon({ id }: { id: string }) {
  switch (id) {
    case "bank":
      return <LandmarkIcon className="w-6 h-6 shrink-0" />;
    case "upi":
      return <WalletIcon className="w-6 h-6 shrink-0" />;
    case "courier":
      return <PackageIcon className="w-6 h-6 shrink-0" />;
    case "mobile":
      return <SmartphoneIcon className="w-6 h-6 shrink-0" />;
    case "insurance":
      return <ShieldIcon className="w-6 h-6 shrink-0" />;
    default:
      return <BuildingIcon className="w-6 h-6 shrink-0" />;
  }
}

export function RealCompanyScreen() {
  const [selectedId, setSelectedId] = useState<string>("bank");

  const selectedChoice =
    REAL_COMPANY_COPY.choices.find((c) => c.id === selectedId) ??
    REAL_COMPANY_COPY.choices[0];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2">
        <h1
          className="text-[34px] sm:text-[42px] font-extrabold tracking-tight leading-tight"
          style={{ color: "var(--ink)" }}
        >
          {REAL_COMPANY_COPY.title}
        </h1>
        <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
          {REAL_COMPANY_COPY.subtitle}
        </p>
      </div>

      {/* Prominent warning */}
      <div
        className="rounded-[20px] border-2 p-5 flex items-start gap-3.5"
        style={{
          borderColor: "var(--red-line)",
          backgroundColor: "var(--red-tint)",
          color: "var(--ink)",
        }}
      >
        <div
          className="shrink-0 w-10 h-10 rounded-[12px] text-white flex items-center justify-center"
          style={{ backgroundColor: "var(--red)" }}
        >
          <WarningTriangleIcon className="w-5 h-5" />
        </div>
        <p className="font-bold leading-snug pt-0.5">
          {REAL_COMPANY_COPY.warning}
        </p>
      </div>

      {/* Six company type choices */}
      <div
        role="radiogroup"
        aria-label={REAL_COMPANY_COPY.subtitle}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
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
              className={
                isSelected
                  ? "min-h-[76px] p-4 rounded-[20px] border-2 text-left flex items-start gap-3.5 cursor-pointer transition-all"
                  : "fs-card-interactive min-h-[76px] p-4 text-left flex items-start gap-3.5 cursor-pointer"
              }
              style={
                isSelected
                  ? {
                      backgroundColor: "var(--blue-tint)",
                      borderColor: "var(--blue)",
                      color: "var(--ink)",
                      boxShadow: "0 6px 24px rgba(27, 47, 138, 0.08)",
                    }
                  : { color: "var(--ink)" }
              }
            >
              <span
                className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
                style={
                  isSelected
                    ? { backgroundColor: "var(--navy)", color: "#FFFFFF" }
                    : {
                        backgroundColor: "var(--icon-tile)",
                        color: "var(--navy)",
                      }
                }
              >
                <CompanyIcon id={choice.id} />
              </span>
              <span className="space-y-0.5">
                <span className="block font-bold leading-snug">
                  {choice.label}
                </span>
                <span
                  className="block text-[0.85rem] leading-snug"
                  style={{ color: "var(--ink-2)" }}
                >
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
        className="fs-card border-2 space-y-4"
        style={{ borderColor: "var(--green)" }}
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon
            className="w-7 h-7 shrink-0"
            style={{ color: "var(--green)" }}
          />
          <h2
            className="text-[22px] sm:text-[24px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {REAL_COMPANY_COPY.safeStepsTitlePrefix}{" "}
            {selectedChoice.label.toLowerCase()}
          </h2>
        </div>

        <ol className="space-y-3">
          {REAL_COMPANY_COPY.safeSteps.map((step, index) => (
            <li
              key={index}
              className="rounded-[14px] border p-4 flex items-start gap-3 font-bold leading-relaxed"
              style={{
                backgroundColor: "var(--green-tint)",
                borderColor: "var(--green)",
                color: "var(--ink)",
              }}
            >
              <span
                className="shrink-0 w-8 h-8 rounded-full text-white flex items-center justify-center tabular-nums"
                style={{ backgroundColor: "var(--green)" }}
              >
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
