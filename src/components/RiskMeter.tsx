import type { Verdict } from "../types";

interface RiskMeterProps {
  score: number;
  verdict?: Verdict;
  compact?: boolean;
}

export function getRiskBand(
  score: number,
  verdict?: Verdict
): {
  label: string;
  barColor: string;
  textColor: string;
  hex: string;
} {
  if (verdict === "SCAM" || (!verdict && score >= 70)) {
    return {
      label: "High danger",
      barColor: "bg-[#E20009]",
      textColor: "text-[#E20009]",
      hex: "var(--red)",
    };
  }
  if (verdict === "SUSPICIOUS" || (!verdict && score >= 35)) {
    return {
      label: "Suspicious",
      barColor: "bg-[#B45309]",
      textColor: "text-[#B45309]",
      hex: "var(--amber)",
    };
  }
  return {
    label: "Low risk — stay careful",
    barColor: "bg-[#006D4A]",
    textColor: "text-[#006D4A]",
    hex: "var(--green)",
  };
}

export function RiskMeter({ score, verdict, compact = false }: RiskMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const band = getRiskBand(clamped, verdict);

  return (
    <div
      className={`fs-card ${compact ? "p-5" : "p-6"}`}
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <span className="font-bold" style={{ color: "var(--ink)" }}>
          Risk level:{" "}
          <span className={band.textColor} style={{ color: band.hex }}>
            {band.label}
          </span>
        </span>
        <span
          className="font-mono font-bold tabular-nums"
          style={{ color: "var(--ink)" }}
        >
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
        className="w-full h-3 rounded-full overflow-hidden"
        style={{ backgroundColor: "var(--track)" }}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${band.barColor}`}
          style={{
            width: `${clamped}%`,
            backgroundColor: band.hex,
          }}
        />
      </div>
    </div>
  );
}
