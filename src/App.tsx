import { useEffect, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import {
  clearHistoryStorage,
  loadHistory,
  loadTextSize,
  saveCheckToHistory,
  saveTextSize,
} from "./lib/history";
import { stopSpeaking } from "./lib/speech";
import { CheckScreen } from "./screens/CheckScreen";
import { Emergency } from "./screens/Emergency";
import { EvidenceNoteScreen } from "./screens/EvidenceNote";
import { Family } from "./screens/Family";
import { History } from "./screens/History";
import { Home } from "./screens/Home";
import { Learn } from "./screens/Learn";
import { LiveCall } from "./screens/LiveCall";
import { RealCompanyScreen } from "./screens/RealCompany";
import type { CheckResult, HistoryItem, Screen, TextSize } from "./types";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [textSize, setTextSize] = useState<TextSize>(() => loadTextSize());
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(() =>
    loadHistory()
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-text-size", textSize);
    saveTextSize(textSize);
  }, [textSize]);

  function navigateTo(nextScreen: Screen) {
    stopSpeaking();
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function handleCheckCompleted(
    rawText: string,
    linkText: string,
    result: CheckResult
  ) {
    const updated = saveCheckToHistory(rawText, linkText, result);
    setHistoryItems(updated);
  }

  function handleClearHistory() {
    clearHistoryStorage();
    setHistoryItems([]);
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "var(--page)", color: "var(--ink)" }}
    >
      <Header
        currentScreen={screen}
        textSize={textSize}
        historyCount={historyItems.length}
        onNavigate={navigateTo}
        onChangeTextSize={setTextSize}
      />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 py-6 sm:py-8">
        {screen === "home" && (
          <Home
            onNavigate={navigateTo}
            onCheckCompleted={handleCheckCompleted}
            historyCount={historyItems.length}
          />
        )}
        {screen === "check" && (
          <CheckScreen
            onCheckCompleted={handleCheckCompleted}
            onNavigate={navigateTo}
          />
        )}
        {screen === "live" && (
          <LiveCall
            onCheckCompleted={handleCheckCompleted}
            onNavigate={navigateTo}
          />
        )}
        {screen === "emergency" && (
          <Emergency
            onOpenEvidence={() => navigateTo("evidence")}
            onManageTrusted={() => navigateTo("family")}
          />
        )}
        {screen === "real-company" && <RealCompanyScreen />}
        {screen === "evidence" && <EvidenceNoteScreen />}
        {screen === "learn" && <Learn />}
        {screen === "history" && (
          <History
            items={historyItems}
            onClearHistory={handleClearHistory}
          />
        )}
        {screen === "family" && <Family />}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
