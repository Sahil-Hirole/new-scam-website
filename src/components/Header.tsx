import { APP_NAME, HELPLINE_NUMBER } from "../constants";
import type { Screen, TextSize } from "../types";
import { PhoneIcon, ShieldIcon } from "./Icons";

interface HeaderProps {
  currentScreen: Screen;
  textSize: TextSize;
  historyCount: number;
  onNavigate: (screen: Screen) => void;
  onChangeTextSize: (size: TextSize) => void;
}

const TEXT_SIZES: TextSize[] = ["A", "A+", "A++"];

interface NavTab {
  id: Screen;
  label: string;
}

const NAV_TABS: NavTab[] = [
  { id: "home", label: "Checker" },
  { id: "live", label: "Live call" },
  { id: "emergency", label: "Recovery" },
  { id: "real-company", label: "Real company" },
  { id: "evidence", label: "Save details" },
  { id: "learn", label: "Learn" },
  { id: "family", label: "Trusted" },
  { id: "history", label: "History" },
];

export function Header({
  currentScreen,
  textSize,
  historyCount,
  onNavigate,
  onChangeTextSize,
}: HeaderProps) {
  const activeTab: Screen = currentScreen === "check" ? "home" : currentScreen;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#D8E1EA]">
      <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Dark navy rounded-xl shield badge + Scam Check */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="min-h-[52px] flex items-center gap-2.5 text-left cursor-pointer shrink-0 rounded-xl pr-2"
          aria-label="Scam Check Home"
        >
          <span className="w-10 h-10 rounded-xl bg-[#0B2545] text-white flex items-center justify-center shrink-0">
            <ShieldIcon className="w-6 h-6" />
          </span>
          <span className="font-bold text-[#0F1F2E] text-[1.1rem] leading-none whitespace-nowrap">
            {APP_NAME}
          </span>
        </button>

        {/* Center: Flat underline navigation tabs on large desktop */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const suffix =
              tab.id === "history" && historyCount > 0
                ? ` (${historyCount})`
                : "";
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`min-h-[52px] px-1 font-bold text-[0.82rem] border-b-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "border-[#0B4F9E] text-[#0F1F2E]"
                    : "border-transparent text-[#334155] hover:text-[#0F1F2E]"
                }`}
              >
                {tab.label}
                {suffix}
              </button>
            );
          })}
        </nav>

        {/* Right: Text size toggle + Emerald Call 1930 button */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Text size"
            className="flex items-center gap-0.5 bg-[#F4F7F9] p-1 rounded-xl border border-[#D8E1EA]"
          >
            {TEXT_SIZES.map((size) => {
              const isActive = textSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => onChangeTextSize(size)}
                  aria-pressed={isActive}
                  aria-label={`Text size ${size}`}
                  className={`min-h-[44px] min-w-[38px] px-2 rounded-lg text-[0.8rem] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-[#0B2545] text-white"
                      : "bg-transparent text-[#0F1F2E] hover:bg-white"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          <a
            href={`tel:${HELPLINE_NUMBER}`}
            className="min-h-[52px] px-4 py-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08533B] text-white font-bold text-[0.9rem] flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <PhoneIcon className="w-5 h-5 shrink-0" />
            <span>Call {HELPLINE_NUMBER}</span>
          </a>
        </div>
      </div>

      {/* Mobile & tablet secondary tab strip for quick single-tap switching */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden border-t border-[#E2E8F0] bg-white overflow-x-auto"
      >
        <div className="max-w-6xl mx-auto px-3 flex items-center gap-3">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`min-h-[52px] px-2 font-bold text-[0.8rem] border-b-[3px] whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "border-[#0B4F9E] text-[#0F1F2E]"
                    : "border-transparent text-[#334155]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
