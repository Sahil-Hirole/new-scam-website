import {
  HISTORY_STORAGE_KEY,
  MAX_HISTORY_ITEMS,
  MAX_HISTORY_TEXT_LENGTH,
  TEXT_SIZE_STORAGE_KEY,
} from "../constants";
import type { CheckResult, HistoryItem, TextSize } from "../types";
import { maskSensitiveData } from "./rules";

export function loadTextSize(): TextSize {
  try {
    const saved = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    if (saved === "A" || saved === "A+" || saved === "A++") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "A";
}

export function saveTextSize(size: TextSize): void {
  try {
    window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, size);
  } catch {
    // Ignore storage errors
  }
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.text === "string" &&
        typeof item.verdict === "string" &&
        typeof item.risk_score === "number" &&
        typeof item.scam_type === "string" &&
        typeof item.date === "string"
    );
  } catch {
    return [];
  }
}

export function saveCheckToHistory(
  rawText: string,
  linkText: string,
  result: CheckResult
): HistoryItem[] {
  const { maskedText } = maskSensitiveData(rawText.trim());
  const previewSource =
    maskedText || (linkText.trim() ? "Link check" : "Screenshot check");

  const trimmed =
    previewSource.length > MAX_HISTORY_TEXT_LENGTH
      ? `${previewSource.slice(0, MAX_HISTORY_TEXT_LENGTH - 1)}…`
      : previewSource;

  const entry: HistoryItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text: trimmed,
    verdict: result.verdict,
    risk_score: result.risk_score,
    scam_type: result.scam_type,
    date: new Date().toISOString(),
  };

  const existing = loadHistory();
  const updated = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);

  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // App continues working without localStorage
  }

  return updated;
}

export function clearHistoryStorage(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
