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
  { id: "emergency", label: "Emergency" },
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
    <header className="fs-header sticky top-0 z-30">
      <div className="max-w-[1120px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: rounded-square navy tile (#1B2F8A) with white shield icon + bold app name */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="min-h-[52px] flex items-center gap-2.5 text-left cursor-pointer shrink-0 rounded-[14px] pr-2"
          aria-label="Scam Check Home"
        >
          <span
            className="w-10 h-10 rounded-[12px] bg-[#1B2F8A] text-white flex items-center justify-center shrink-0"
            style={{ backgroundColor: "var(--navy)", color: "#FFFFFF" }}
          >
            <ShieldIcon className="w-6 h-6" />
          </span>
          <span className="font-extrabold tracking-tight text-[#0B1220] text-[1.05rem] leading-none whitespace-nowrap">
            {APP_NAME}
          </span>
        </button>

        {/* Center: text tabs with 3px navy underline on active tab */}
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
                className={`min-h-[52px] px-1 font-bold text-[0.78rem] border-b-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "border-[#1B2F8A] text-[#0B1220]"
                    : "border-transparent text-[#3B4A5E] hover:text-[#0B1220]"
                }`}
                style={
                  isActive
                    ? { borderBottomColor: "var(--navy)", color: "var(--ink)" }
                    : { color: "var(--ink-2)" }
                }
              >
                {tab.label}
                {suffix}
              </button>
            );
          })}
        </nav>

        {/* Right: compact text-size control + green Call 1930 pill */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Text size"
            className="flex items-center gap-0.5 p-1 rounded-[12px] border"
            style={{
              backgroundColor: "var(--page)",
              borderColor: "var(--line)",
            }}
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
                  className={`min-h-[44px] min-w-[36px] px-2 rounded-[9px] text-[0.78rem] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-[#1B2F8A] text-white"
                      : "bg-transparent text-[#0B1220] hover:bg-white"
                  }`}
                  style={
                    isActive
                      ? { backgroundColor: "var(--navy)", color: "#FFFFFF" }
                      : { color: "var(--ink)" }
                  }
                >
                  {size}
                </button>
              );
            })}
          </div>

          <a
            href={`tel:${HELPLINE_NUMBER}`}
            className="min-h-[52px] px-4 py-2 rounded-full bg-[#006D4A] hover:bg-[#00573B] text-white font-bold text-[0.88rem] flex items-center gap-2 whitespace-nowrap transition-colors"
            style={{ backgroundColor: "var(--green)", color: "#FFFFFF" }}
          >
            <PhoneIcon className="w-5 h-5 shrink-0" />
            <span>Call {HELPLINE_NUMBER}</span>
          </a>
        </div>
      </div>

      {/* Mobile & tablet horizontally scrollable tab strip */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden border-t bg-white overflow-x-auto"
        style={{ borderTopColor: "var(--line)", backgroundColor: "var(--surface)" }}
      >
        <div className="max-w-[1120px] mx-auto px-3 flex items-center gap-3.5">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`min-h-[52px] px-1.5 font-bold text-[0.8rem] border-b-[3px] whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "border-[#1B2F8A] text-[#0B1220]"
                    : "border-transparent text-[#3B4A5E]"
                }`}
                style={
                  isActive
                    ? { borderBottomColor: "var(--navy)", color: "var(--ink)" }
                    : { color: "var(--ink-2)" }
                }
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
