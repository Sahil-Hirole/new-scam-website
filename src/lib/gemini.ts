import type {
  CheckResult,
  ComplaintAnswers,
  Tactic,
  TacticMatch,
  Verdict,
} from "../types";
import {
  dedupeTactics,
  elevateVerdict,
  maskSensitiveData,
  runOfflineRules,
} from "./rules";

const VALID_VERDICTS: Verdict[] = ["SCAM", "SUSPICIOUS", "LOOKS_SAFE"];
const VALID_TACTICS: Tactic[] = [
  "Fake authority",
  "Urgency",
  "Secrecy",
  "Fear",
  "Money demand",
  "Greed",
];

export function validateGeminiPayload(data: unknown): CheckResult | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;

  if (
    typeof obj.verdict !== "string" ||
    !VALID_VERDICTS.includes(obj.verdict as Verdict)
  ) {
    return null;
  }

  if (
    typeof obj.risk_score !== "number" ||
    !Number.isInteger(obj.risk_score) ||
    obj.risk_score < 0 ||
    obj.risk_score > 100
  ) {
    return null;
  }

  if (
    typeof obj.scam_type !== "string" ||
    !obj.scam_type.trim() ||
    typeof obj.headline !== "string" ||
    !obj.headline.trim() ||
    typeof obj.family_message !== "string" ||
    !obj.family_message.trim()
  ) {
    return null;
  }

  if (
    !Array.isArray(obj.why) ||
    obj.why.length > 3 ||
    obj.why.some((item) => typeof item !== "string" || !item.trim())
  ) {
    return null;
  }

  if (
    !Array.isArray(obj.do_now) ||
    obj.do_now.length < 1 ||
    obj.do_now.length > 4 ||
    obj.do_now.some((item) => typeof item !== "string" || !item.trim())
  ) {
    return null;
  }

  if (!Array.isArray(obj.tactics) || obj.tactics.length > 6) {
    return null;
  }

  const validTactics: TacticMatch[] = [];
  for (const item of obj.tactics) {
    if (!item || typeof item !== "object") return null;
    const t = item as Record<string, unknown>;
    if (
      typeof t.phrase !== "string" ||
      !t.phrase.trim() ||
      typeof t.tactic !== "string" ||
      !VALID_TACTICS.includes(t.tactic as Tactic)
    ) {
      return null;
    }
    validTactics.push({
      phrase: t.phrase.trim(),
      tactic: t.tactic as Tactic,
    });
  }

  if (typeof obj.already_paid_or_shared !== "boolean") {
    return null;
  }

  return {
    verdict: obj.verdict as Verdict,
    risk_score: obj.risk_score,
    scam_type: obj.scam_type.trim(),
    headline: obj.headline.trim(),
    why: (obj.why as string[]).map((s) => s.trim()),
    do_now: (obj.do_now as string[]).map((s) => s.trim()),
    tactics: validTactics,
    family_message: obj.family_message.trim(),
    already_paid_or_shared: obj.already_paid_or_shared,
    source: "gemini",
  };
}

export function mergeResults(
  ruleResult: CheckResult,
  geminiResult: CheckResult,
  originalText: string
): CheckResult {
  const finalVerdict = elevateVerdict(ruleResult.verdict, geminiResult.verdict);
  const finalScore = Math.max(ruleResult.risk_score, geminiResult.risk_score);
  const alreadyPaid =
    ruleResult.already_paid_or_shared || geminiResult.already_paid_or_shared;

  // Combine reasons, deduplicating and keeping max 3
  const combinedWhy: string[] = [];
  const whySeen = new Set<string>();
  const whySource =
    finalVerdict !== geminiResult.verdict
      ? [...ruleResult.why, ...geminiResult.why]
      : [...geminiResult.why, ...ruleResult.why];

  for (const reason of whySource) {
    const key = reason.trim().toLowerCase();
    if (!key || whySeen.has(key)) continue;
    whySeen.add(key);
    combinedWhy.push(reason.trim());
    if (combinedWhy.length >= 3) break;
  }

  // Combine action steps, deduplicating and keeping max 4
  const combinedDoNow: string[] = [];
  const doSeen = new Set<string>();
  const doSource = alreadyPaid
    ? [
        "Call 1930 now and report at cybercrime.gov.in.",
        "Call your bank on the official number on the back of your card.",
        ...geminiResult.do_now,
        ...ruleResult.do_now,
      ]
    : finalVerdict !== geminiResult.verdict
      ? [...ruleResult.do_now, ...geminiResult.do_now]
      : [...geminiResult.do_now, ...ruleResult.do_now];

  for (const step of doSource) {
    const key = step.trim().toLowerCase();
    if (!key || doSeen.has(key)) continue;
    doSeen.add(key);
    combinedDoNow.push(step.trim());
    if (combinedDoNow.length >= 4) break;
  }

  // Combine tactics, keeping phrases that exist in user text (case-insensitive)
  const lowerOriginal = originalText.toLowerCase();
  const filteredGeminiTactics = geminiResult.tactics.filter(
    (t) =>
      !originalText.trim() ||
      lowerOriginal.includes(t.phrase.toLowerCase())
  );

  const combinedTactics = dedupeTactics([
    ...filteredGeminiTactics,
    ...ruleResult.tactics,
  ]).slice(0, 6);

  // Ensure headline & scam_type match final verdict if rules elevated LOOKS_SAFE
  const wasElevatedFromSafe =
    geminiResult.verdict === "LOOKS_SAFE" && finalVerdict !== "LOOKS_SAFE";

  return {
    verdict: finalVerdict,
    risk_score: finalScore,
    scam_type: wasElevatedFromSafe
      ? ruleResult.scam_type
      : geminiResult.scam_type,
    headline: wasElevatedFromSafe
      ? ruleResult.headline
      : geminiResult.headline,
    why: combinedWhy,
    do_now: combinedDoNow,
    tactics: combinedTactics,
    family_message: geminiResult.family_message || ruleResult.family_message,
    already_paid_or_shared: alreadyPaid,
    source: "gemini",
  };
}

export interface AnalyzeRequest {
  text: string;
  link?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface AnalyzeResponse {
  result: CheckResult;
  didMask: boolean;
  maskedText: string;
}

async function fetchGeminiCheck(payload: {
  text: string;
  link: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<CheckResult | null> {
  const response = await fetch("/api/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    return null;
  }

  const json = (await response.json()) as { result?: unknown };
  return validateGeminiPayload(json.result);
}

export async function analyzePossibleScam(
  input: AnalyzeRequest
): Promise<AnalyzeResponse> {
  const { maskedText, didMask } = maskSensitiveData(input.text);
  const { maskedText: maskedLink } = maskSensitiveData(input.link ?? "");
  const hasImage = Boolean(input.imageBase64 && input.imageMimeType);

  // 1. Run offline rule engine first
  const ruleResult = runOfflineRules(maskedText, maskedLink, hasImage);

  // 2. Call server-side Gemini endpoint (retry once if validation fails)
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { result: ruleResult, didMask, maskedText };
  }

  try {
    let geminiResult = await fetchGeminiCheck({
      text: maskedText,
      link: maskedLink,
      imageBase64: input.imageBase64,
      imageMimeType: input.imageMimeType,
    });

    if (!geminiResult) {
      // Retry once as required if validation or transient parse fails
      geminiResult = await fetchGeminiCheck({
        text: maskedText,
        link: maskedLink,
        imageBase64: input.imageBase64,
        imageMimeType: input.imageMimeType,
      });
    }

    if (geminiResult) {
      return {
        result: mergeResults(ruleResult, geminiResult, maskedText),
        didMask,
        maskedText,
      };
    }
  } catch {
    // Fall back gracefully to offline rule engine
  }

  return { result: ruleResult, didMask, maskedText };
}

export function buildFallbackComplaint(answers: ComplaintAnswers): string {
  return [
    "CYBER FRAUD COMPLAINT SUMMARY",
    `1. What happened: ${answers.whatHappened.trim()}`,
    `2. When it happened: ${answers.whenHappened.trim()}`,
    `3. Amount lost: ${answers.amountSent.trim()}`,
    `4. How they contacted me: ${answers.howContacted.trim()}`,
    `5. Transaction ID: ${answers.transactionId.trim()}`,
    "6. Urgent request: Please record this fraud complaint and help block the affected bank card, account, and UPI ID.",
    "Note: Do not share OTP, PIN, CVV, Aadhaar, or password with anyone.",
  ].join("\n");
}

export async function generateComplaintSummary(
  answers: ComplaintAnswers
): Promise<{ summary: string; source: "gemini" | "rules" }> {
  const masked: ComplaintAnswers = {
    whatHappened: maskSensitiveData(answers.whatHappened).maskedText,
    whenHappened: maskSensitiveData(answers.whenHappened).maskedText,
    amountSent: maskSensitiveData(answers.amountSent).maskedText,
    howContacted: maskSensitiveData(answers.howContacted).maskedText,
    transactionId: maskSensitiveData(answers.transactionId).maskedText,
  };

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { summary: buildFallbackComplaint(masked), source: "rules" };
  }

  try {
    const response = await fetch("/api/complaint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(masked),
    });

    if (response.ok) {
      const data = (await response.json()) as { summary?: unknown };
      if (typeof data.summary === "string" && data.summary.trim().length > 20) {
        return { summary: data.summary.trim(), source: "gemini" };
      }
    }
  } catch {
    // Fall back to deterministic summary
  }

  return { summary: buildFallbackComplaint(masked), source: "rules" };
}
