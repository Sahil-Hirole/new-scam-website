import type { CheckResult, Screen } from "../types";
import { CheckScreen } from "./CheckScreen";

interface HomeProps {
  onNavigate: (screen: Screen) => void;
  onCheckCompleted: (
    rawText: string,
    linkText: string,
    result: CheckResult
  ) => void;
  historyCount: number;
}

export function Home({
  onNavigate,
  onCheckCompleted,
}: HomeProps) {
  return (
    <CheckScreen
      onCheckCompleted={onCheckCompleted}
      onNavigate={onNavigate}
      showHeroAndUrgentActions
    />
  );
}
