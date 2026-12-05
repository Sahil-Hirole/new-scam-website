interface RiskMeterProps {
  score: number;
  compact?: boolean;
}

export function getRiskBand(score: number): {
  label: string;
  barColor: string;
  textColor: string;
} {
  if (score >= 70) {
    return {
      label: "High danger",
      barColor: "bg-[#DC2626]",
      textColor: "text-[#C0261C]",
    };
  }
  if (score >= 35) {
    return {
      label: "High risk",
      barColor: "bg-[#D97706]",
      textColor: "text-[#A65A00]",
    };
  }
  return {
    label: "Low risk — stay careful",
    barColor: "bg-[#16A34A]",
    textColor: "text-[#1B6E3C]",
  };
}

export function RiskMeter({ score, compact = false }: RiskMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const band = getRiskBand(clamped);

  return (
    <div
      className={`rounded-2xl border border-[#D8E1EA] bg-white ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <span className="font-bold text-[#0F1F2E]">
          Risk level:{" "}
          <span className={band.textColor}>{band.label}</span>
        </span>
        <span className="font-bold tabular-nums text-[#0F1F2E]">
          {clamped} / 100
        </span>
      </div>

      <div
        role="meter"
        aria-label="Scam risk meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped} out of 100, ${band.label}`}
        className="w-full h-3.5 rounded-full bg-[#E2E8F0] overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${band.barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
