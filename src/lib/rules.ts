import {
  LOOKALIKE_BRANDS,
  RISKY_TLDS,
  SUSPICIOUS_URL_KEYWORDS,
  URL_SHORTENERS,
} from "../constants.ts";
import type { CheckResult, Tactic, TacticMatch, Verdict } from "../types.ts";

export interface MaskResult {
  maskedText: string;
  didMask: boolean;
}

/**
 * Privacy masking before sending text to Gemini:
 * - 13 to 16 digit card numbers (with optional spaces or hyphens)
 * - 12-digit Aadhaar numbers (with optional spaces or hyphens)
 * - Digits appearing within ~20 characters of the words OTP, PIN or CVV
 * Never masks currency amounts, dates, or "ending 4821" style account endings.
 */
export function maskSensitiveData(input: string): MaskResult {
  if (!input) {
    return { maskedText: "", didMask: false };
  }

  let maskedText = input;
  let didMask = false;

  // Mask 13 to 16 digit card numbers (with optional spaces or hyphens)
  const cardRegex = /\b(?:\d[ -]*?){13,16}\b/g;
  maskedText = maskedText.replace(cardRegex, (match) => {
    const digitsOnly = match.replace(/\D/g, "");
    if (digitsOnly.length >= 13 && digitsOnly.length <= 16) {
      didMask = true;
      return "[HIDDEN CARD NUMBER]";
    }
    return match;
  });

  // Mask 12-digit Aadhaar numbers (with optional spaces or hyphens)
  const aadhaarRegex = /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g;
  maskedText = maskedText.replace(aadhaarRegex, () => {
    didMask = true;
    return "[HIDDEN AADHAAR NUMBER]";
  });

  // Mask digits within ~20 characters AFTER OTP, PIN, or CVV
  const afterKeywordRegex =
    /\b(otp|upi\s*pin|mpin|pin|cvv)\b([^0-9\n]{0,20})(\d{3,8})\b/gi;
  maskedText = maskedText.replace(
    afterKeywordRegex,
    (_full, keyword: string, between: string) => {
      didMask = true;
      return `${keyword}${between}[HIDDEN CODE]`;
    }
  );

  // Mask digits within ~20 characters BEFORE OTP, PIN, or CVV
  const beforeKeywordRegex =
    /\b(\d{3,8})([^0-9\n]{0,20})\b(otp|upi\s*pin|mpin|pin|cvv)\b/gi;
  maskedText = maskedText.replace(
    beforeKeywordRegex,
    (_full, _digits: string, between: string, keyword: string) => {
      didMask = true;
      return `[HIDDEN CODE]${between}${keyword}`;
    }
  );

  // Mask explicit password or passcode values (e.g. "password is xyz" or "password: 1234")
  const passwordValueRegex =
    /\b(password|passcode)\b(\s*(?:is|:|=)\s*)([^\s,;]+)/gi;
  maskedText = maskedText.replace(
    passwordValueRegex,
    (_full, keyword: string, sep: string) => {
      didMask = true;
      return `${keyword}${sep}[HIDDEN PASSWORD]`;
    }
  );

  return { maskedText, didMask };
}

interface RuleDefinition {
  id: string;
  score: number;
  minVerdict: Verdict;
  tactic: Tactic;
  reason: string;
  scamType: string;
  patterns: RegExp[];
  skipIf?: (text: string) => boolean;
}

const SAFETY_EDUCATION_PATTERN =
  /\b(never\s+share|do\s+not\s+share|don't\s+share|never\s+asks?\s+for|never\s+give|bank\s+never\s+asks)\b.*\b(otp|pin|cvv|password)\b/i;

const RULES: RuleDefinition[] = [
  {
    id: "digital-arrest",
    score: 45,
    minVerdict: "SCAM",
    tactic: "Fear",
    reason: "The message says you are under digital arrest or have a warrant.",
    scamType: "Digital arrest scam",
    patterns: [
      /\bdigital\s+arrest\b/i,
      /\byou\s+are\s+under\s+arrest\b/i,
      /\barrest\s+warrant\b/i,
      /\bnon-?bailable\b/i,
      /\bwarrant\s+(?:against|in\s+your\s+name)\b/i,
    ],
  },
  {
    id: "otp-pin-request",
    score: 50,
    minVerdict: "SCAM",
    tactic: "Money demand",
    reason: "It asks you to share an OTP, PIN, CVV, or password.",
    scamType: "OTP or banking scam",
    patterns: [
      /\b(?:share|send|give|tell\s+me|provide|enter|type)\s+(?:your\s+|the\s+|me\s+)?(?:otp|pin|upi\s*pin|mpin|cvv|password|passcode)\b/i,
      /\b(?:otp|pin|cvv|password)\s+(?:to\s+verify|to\s+cancel|to\s+refund|required)\b/i,
    ],
    skipIf: (text) => SAFETY_EDUCATION_PATTERN.test(text),
  },
  {
    id: "safe-account",
    score: 45,
    minVerdict: "SCAM",
    tactic: "Money demand",
    reason: "It asks you to transfer money to a “safe account” or clear a case.",
    scamType: "Safe-account scam",
    patterns: [
      /\bsafe\s+account\b/i,
      /\btransfer\s+(?:money\s+)?to\s+(?:a\s+)?safe\b/i,
      /\bclear\s+your\s+name\b/i,
      /\bclear\s+the\s+case\b/i,
      /\bverify\s+(?:your\s+)?account\s+by\s+(?:sending|paying|transferring)\b/i,
    ],
  },
  {
    id: "parcel-drugs",
    score: 40,
    minVerdict: "SCAM",
    tactic: "Fear",
    reason: "It claims a parcel with drugs or a passport is in your name.",
    scamType: "Courier or customs scam",
    patterns: [
      /\bparcel\s+(?:with|containing)\s+drugs\b/i,
      /\bdrugs\s+(?:were|was)\s+found\b/i,
      /\bpassport\s+seized\b/i,
      /\bcustoms\s+stopped\b/i,
      /\bparcel\s+(?:from\s+\w+\s+)?has\s+been\s+stopped\b/i,
      /\bparcel\s+will\s+be\s+seized\b/i,
    ],
  },
  {
    id: "secrecy",
    score: 35,
    minVerdict: "SCAM",
    tactic: "Secrecy",
    reason: "It tells you not to tell anyone or to stay on the call.",
    scamType: "Isolation and secrecy scam",
    patterns: [
      /\bdo\s+not\s+tell\s+anyone\b/i,
      /\bdon'?t\s+tell\s+anyone\b/i,
      /\bdo\s+not\s+tell\s+(?:mom|dad|family|police|anyone)\b/i,
      /\bstay\s+on\s+(?:this\s+|the\s+)?(?:video\s+)?call\b/i,
      /\bdo\s+not\s+(?:disconnect|hang\s+up|cut\s+the\s+call)\b/i,
      /\bdo\s+not\s+call\s+me\b/i,
    ],
  },
  {
    id: "fake-authority",
    score: 25,
    minVerdict: "SUSPICIOUS",
    tactic: "Fake authority",
    reason: "They claim to be police, CBI, customs, court, or government.",
    scamType: "Fake authority scam",
    patterns: [
      /\b(?:cbi|ed|ncb|trai|rbi|cyber\s*cell|income\s*tax|enforcement\s*directorate)\b/i,
      /\b(?:police\s+officer|cbi\s+officer|customs\s+officer|supreme\s+court|high\s+court)\b/i,
      /\bfrom\s+(?:the\s+)?(?:police|ed|customs|court)\b/i,
      /\bby\s+customs\b/i,
    ],
  },
  {
    id: "kyc-expiry",
    score: 30,
    minVerdict: "SUSPICIOUS",
    tactic: "Fear",
    reason: "It threatens that your KYC expired or your bank account will be blocked.",
    scamType: "Bank KYC scam",
    patterns: [
      /\bkyc\s+(?:has\s+)?expired\b/i,
      /\bupdate\s+(?:your\s+)?kyc\b/i,
      /\baccount\s+will\s+be\s+(?:blocked|suspended|closed|frozen)\b/i,
      /\baccount\s+(?:is\s+)?suspended\b/i,
    ],
  },
  {
    id: "money-demand",
    score: 35,
    minVerdict: "SUSPICIOUS",
    tactic: "Money demand",
    reason: "It asks you to pay a fee or send money right away.",
    scamType: "Advance-fee or payment scam",
    patterns: [
      /\bpay\s+(?:a\s+)?(?:rs\.?|₹|inr)?\s*[\d,]*\s*(?:customs\s+fee|registration\s+fee|processing\s+fee|fee|fine|penalty)\b/i,
      /\b(?:customs\s+fee|registration\s+fee|processing\s+fee)\b/i,
      /\bsend\s+(?:rs\.?|₹|inr|money)\b/i,
      /\btransfer\s+money\b/i,
      /\bpay\s+(?:rs\.?|₹|inr)\s*[\d,]+\s*(?:now|today)\b/i,
    ],
  },
  {
    id: "easy-money",
    score: 30,
    minVerdict: "SUSPICIOUS",
    tactic: "Greed",
    reason: "It promises easy daily income, guaranteed returns, or prize money.",
    scamType: "Job or investment scam",
    patterns: [
      /\bguaranteed\s+return/i,
      /\bdaily\s+(?:income|earnings)\b/i,
      /\bearn\s+(?:rs\.?|₹|inr)\s*[\d,]+\s*(?:daily|per\s+day)\b/i,
      /\bwork-?from-?home\s+job\b/i,
      /\binvestment\s+plan\b/i,
      /\bdouble\s+(?:your\s+)?money\b/i,
      /\byou\s+(?:have\s+)?won\b/i,
    ],
  },
  {
    id: "urgency",
    score: 20,
    minVerdict: "SUSPICIOUS",
    tactic: "Urgency",
    reason: "It rushes you to act right now or within a short deadline.",
    scamType: "Urgency pressure",
    patterns: [
      /\bwithin\s+\d+\s*(?:hour|hours|minute|minutes|min)\b/i,
      /\bimmediately\b/i,
      /\btoday\s+only\b/i,
      /\bfinal\s+warning\b/i,
      /\bright\s+now\b/i,
      /\bblocked\s+today\b/i,
    ],
  },
  {
    id: "relative-trouble",
    score: 30,
    minVerdict: "SUSPICIOUS",
    tactic: "Fear",
    reason: "It sounds like a relative in sudden trouble asking you not to call back.",
    scamType: "Cloned-voice or relative scam",
    patterns: [
      /\b(?:papa|mama|mom|dad|beta),?\s+i\s+am\s+in\s+trouble\b/i,
      /\bi\s+am\s+in\s+trouble\b/i,
      /\bmy\s+phone\s+is\s+broken\b/i,
      /\bi\s+will\s+explain\s+later\b/i,
    ],
  },
  {
    id: "remote-access",
    score: 40,
    minVerdict: "SCAM",
    tactic: "Money demand",
    reason: "It asks you to install a remote-control or screen-sharing app.",
    scamType: "Remote-access scam",
    patterns: [
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|share\s+your\s+screen)\b/i,
      /\binstall\s+(?:this\s+|an\s+)?app\b/i,
    ],
  },
  {
    id: "upi-receive-scam",
    score: 45,
    minVerdict: "SCAM",
    tactic: "Money demand",
    reason: "You never need to enter a UPI PIN or scan a QR code to receive money.",
    scamType: "UPI receive-money scam",
    patterns: [
      /\b(?:enter|type|put)\s+(?:your\s+)?(?:upi\s*)?pin\s+to\s+(?:receive|get|claim)\b/i,
      /\bscan\s+(?:this\s+|the\s+)?qr\s*(?:code)?\s+to\s+(?:receive|get|claim)\b/i,
      /\bapprove\s+(?:the\s+)?(?:collect\s+)?request\s+to\s+(?:receive|get)\b/i,
    ],
  },
  {
    id: "intl-fake-officer",
    score: 35,
    minVerdict: "SUSPICIOUS",
    tactic: "Fake authority",
    reason: "Indian police and government officers do not call from foreign numbers.",
    scamType: "Fake authority call",
    patterns: [
      /(?:\+92|\+44|\+1|\+855|\+66)[\s-]?\d{4,}.*\b(?:police|cbi|customs|trai|court|parcel)\b/i,
      /\b(?:police|cbi|customs|trai|court|parcel)\b.*(?:\+92|\+44|\+1|\+855|\+66)[\s-]?\d{4,}/i,
    ],
  },
];

export interface UrlAnalysis {
  urlsFound: string[];
  score: number;
  minVerdict: Verdict;
  reasons: string[];
  tactics: TacticMatch[];
}

export function analyzeUrlSignals(text: string, explicitLink?: string): UrlAnalysis {
  const combined = `${text}\n${explicitLink ?? ""}`;
  const urlMatches =
    combined.match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi) ?? [];

  const urls = Array.from(
    new Set([
      ...urlMatches,
      ...(explicitLink && explicitLink.trim() ? [explicitLink.trim()] : []),
    ])
  );

  if (urls.length === 0) {
    return {
      urlsFound: [],
      score: 0,
      minVerdict: "LOOKS_SAFE",
      reasons: [],
      tactics: [],
    };
  }

  let score = 0;
  let minVerdict: Verdict = "LOOKS_SAFE";
  const reasons: string[] = [];
  const tactics: TacticMatch[] = [];

  for (const rawUrl of urls) {
    const normalized = rawUrl.startsWith("http")
      ? rawUrl
      : `http://${rawUrl}`;
    let hostname = "";
    let fullLower = rawUrl.toLowerCase();

    try {
      const parsed = new URL(normalized);
      hostname = parsed.hostname.toLowerCase();
      fullLower = normalized.toLowerCase();
    } catch {
      hostname = rawUrl.toLowerCase().split("/")[0];
    }

    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
      score += 40;
      minVerdict = elevateVerdict(minVerdict, "SCAM");
      reasons.push("The link uses a raw number address instead of an official website name.");
      tactics.push({ phrase: rawUrl, tactic: "Fear" });
      continue;
    }

    if (URL_SHORTENERS.some((s) => hostname === s || hostname.endsWith(`.${s}`))) {
      score += 30;
      minVerdict = elevateVerdict(minVerdict, "SUSPICIOUS");
      reasons.push("It uses a shortened link that hides the real website address.");
      tactics.push({ phrase: rawUrl, tactic: "Secrecy" });
    }

    const matchedRiskyTld = RISKY_TLDS.find((tld) => hostname.endsWith(tld));
    if (matchedRiskyTld) {
      score += 25;
      minVerdict = elevateVerdict(minVerdict, "SUSPICIOUS");
      reasons.push(`The link ends in ${matchedRiskyTld}, which scammers often use.`);
      tactics.push({ phrase: rawUrl, tactic: "Fake authority" });
    }

    const matchedBrand = LOOKALIKE_BRANDS.find(
      (b) =>
        fullLower.includes(b.keyword) &&
        !b.officialHosts.some(
          (official) => hostname === official || hostname.endsWith(`.${official}`)
        )
    );
    if (matchedBrand) {
      score += 35;
      minVerdict = elevateVerdict(minVerdict, "SCAM");
      reasons.push(
        `The link mentions "${matchedBrand.keyword}" but is not the official website.`
      );
      tactics.push({ phrase: rawUrl, tactic: "Fake authority" });
    }

    const matchedKeyword = SUSPICIOUS_URL_KEYWORDS.find((kw) =>
      fullLower.includes(kw)
    );
    if (matchedKeyword) {
      score += 25;
      minVerdict = elevateVerdict(minVerdict, "SUSPICIOUS");
      reasons.push(
        `The link has the word "${matchedKeyword}", which is common in fake pages.`
      );
    }

    const hyphenCount = (hostname.match(/-/g) ?? []).length;
    const hasManyDigits = /\d{4,}/.test(hostname);
    if (hyphenCount >= 2 || hasManyDigits) {
      score += 20;
      minVerdict = elevateVerdict(minVerdict, "SUSPICIOUS");
      reasons.push("The website name has extra dashes or numbers that look unusual.");
    }

    if (score === 0) {
      score += 25;
      minVerdict = elevateVerdict(minVerdict, "SUSPICIOUS");
      reasons.push("Opening unknown links is risky. Check the official app instead.");
    }
  }

  return {
    urlsFound: urls,
    score: Math.min(score, 100),
    minVerdict,
    reasons: Array.from(new Set(reasons)).slice(0, 3),
    tactics: dedupeTactics(tactics).slice(0, 6),
  };
}

export function elevateVerdict(a: Verdict, b: Verdict): Verdict {
  const rank: Record<Verdict, number> = {
    LOOKS_SAFE: 0,
    SUSPICIOUS: 1,
    SCAM: 2,
  };
  return rank[a] >= rank[b] ? a : b;
}

export function dedupeTactics(tactics: TacticMatch[]): TacticMatch[] {
  const seen = new Set<string>();
  const out: TacticMatch[] = [];
  for (const item of tactics) {
    const key = item.phrase.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ phrase: item.phrase.trim(), tactic: item.tactic });
  }
  return out;
}

export function detectAlreadyPaidOrShared(text: string): boolean {
  if (!text) return false;
  return (
    /\b(?:i|we)\s+(?:already\s+)?(?:sent|paid|transferred|shared|gave|entered|told)\b/i.test(
      text
    ) ||
    /\b(?:already\s+shared\s+(?:an?\s+)?otp|already\s+sent\s+money|lost\s+money|money\s+was\s+stolen|got\s+scammed)\b/i.test(
      text
    )
  );
}

export function runOfflineRules(
  text: string,
  link?: string,
  hasImage?: boolean
): CheckResult {
  const cleanText = text.trim();
  const cleanLink = link?.trim() ?? "";

  let totalScore = 0;
  let minVerdict: Verdict = "LOOKS_SAFE";
  const matchedReasons: string[] = [];
  const matchedTactics: TacticMatch[] = [];
  let detectedScamType = "";

  for (const rule of RULES) {
    if (rule.skipIf && rule.skipIf(cleanText)) {
      continue;
    }

    let ruleMatched = false;
    for (const pattern of rule.patterns) {
      const match = cleanText.match(pattern);
      if (match && match[0]) {
        ruleMatched = true;
        matchedTactics.push({ phrase: match[0], tactic: rule.tactic });
        break;
      }
    }

    if (ruleMatched) {
      totalScore += rule.score;
      minVerdict = elevateVerdict(minVerdict, rule.minVerdict);
      matchedReasons.push(rule.reason);
      if (!detectedScamType) {
        detectedScamType = rule.scamType;
      }
    }
  }

  const urlAnalysis = analyzeUrlSignals(cleanText, cleanLink);
  if (urlAnalysis.urlsFound.length > 0) {
    totalScore += urlAnalysis.score;
    minVerdict = elevateVerdict(minVerdict, urlAnalysis.minVerdict);
    for (const r of urlAnalysis.reasons) {
      matchedReasons.push(r);
    }
    for (const t of urlAnalysis.tactics) {
      matchedTactics.push(t);
    }
    if (!detectedScamType) {
      detectedScamType = "Suspicious link";
    }
  }

  if (!cleanText && !cleanLink && hasImage) {
    return {
      verdict: "SUSPICIOUS",
      risk_score: 45,
      scam_type: "Screenshot needs closer check",
      headline:
        "We could not read the screenshot offline. Treat unknown demands as risky.",
      why: [
        "We cannot read text inside pictures without an internet check.",
        "Do not tap links or pay until you verify with someone you trust.",
      ],
      do_now: [
        "Do not send money or share any OTP, PIN, or password.",
        "Ask a family member you trust to look at the screenshot.",
        "If someone already took money or an OTP, call 1930 now.",
      ],
      tactics: [],
      family_message:
        "Please be careful with screenshots asking for urgent money, KYC updates, or OTPs. Call 1930 if you need cyber fraud help.",
      already_paid_or_shared: false,
      source: "rules",
    };
  }

  const cappedScore = Math.min(totalScore, 100);
  let verdict: Verdict = minVerdict;
  if (cappedScore >= 70) {
    verdict = "SCAM";
  } else if (cappedScore >= 30) {
    verdict = elevateVerdict(verdict, "SUSPICIOUS");
  }

  const alreadyPaid = detectAlreadyPaidOrShared(cleanText);

  const uniqueReasons = Array.from(new Set(matchedReasons)).slice(0, 3);
  const finalTactics = dedupeTactics(matchedTactics).slice(0, 6);

  if (verdict === "LOOKS_SAFE") {
    return {
      verdict: "LOOKS_SAFE",
      risk_score: cappedScore,
      scam_type: alreadyPaid
        ? "Possible money or OTP loss"
        : "Normal alert or message",
      headline: alreadyPaid
        ? "If you did not mean to share money or an OTP, call 1930 and your bank now."
        : "We did not see common scam signs in this text.",
      why: [
        "It does not ask for your OTP, PIN, password, or money.",
        "It does not threaten arrest or ask you to hide from family.",
        "Still check with your bank directly if anything feels wrong.",
      ],
      do_now: alreadyPaid
        ? [
            "Call 1930 now and report at cybercrime.gov.in.",
            "Call the official number on the back of your bank card.",
            "Change your banking password and UPI PIN.",
          ]
        : [
            "If you did not make a payment shown here, call the number on the back of your card.",
            "Do not share OTP, PIN, or passwords with anyone.",
          ],
      tactics: finalTactics,
      family_message:
        "Please do not share OTP, PIN, passwords, or money with unknown callers or messages. If you are ever unsure, check with your bank on its official number.",
      already_paid_or_shared: alreadyPaid,
      source: "rules",
    };
  }

  const isDigitalArrest = /digital\s+arrest|under\s+arrest/i.test(cleanText);
  const isKyc = /kyc/i.test(cleanText) || /kyc/i.test(cleanLink);
  const isClonedVoice =
    /papa|mama|mom|dad|phone\s+is\s+broken|do\s+not\s+call\s+me/i.test(cleanText);

  const doNowSteps: string[] = [];
  if (alreadyPaid) {
    doNowSteps.push("Call 1930 now and report at cybercrime.gov.in.");
    doNowSteps.push(
      "Call your bank on the number on the back of your card to block your card and UPI."
    );
  }
  if (isDigitalArrest) {
    doNowSteps.push("Hang up now. Real police never arrest anyone by video call.");
  }
  if (isClonedVoice) {
    doNowSteps.push(
      "Hang up and call your relative back on their saved phone number."
    );
  }
  if (cleanLink || urlAnalysis.urlsFound.length > 0 || isKyc) {
    doNowSteps.push("Do not click the link. Use only your bank's official app or branch.");
  }
  doNowSteps.push("Do not send money and do not share any OTP, PIN, or password.");
  doNowSteps.push("Tell a trusted family member right now.");
  if (!alreadyPaid) {
    doNowSteps.push("Call 1930 or report at cybercrime.gov.in.");
  }

  const scamType =
    detectedScamType ||
    (verdict === "SCAM" ? "Likely scam" : "Suspicious message");

  const headline =
    verdict === "SCAM"
      ? "Stop now. This shows strong signs of a scam."
      : "Be careful. This message shows warning signs of a scam.";

  return {
    verdict,
    risk_score: cappedScore,
    scam_type: scamType,
    headline,
    why:
      uniqueReasons.length > 0
        ? uniqueReasons
        : ["It asks you to act quickly or click an unknown link."],
    do_now: Array.from(new Set(doNowSteps)).slice(0, 4),
    tactics: finalTactics,
    family_message:
      "Please do not share OTP, PIN, passwords, or money with unknown callers or messages. If someone claims to be police or a bank, hang up and call the official number yourself. For cyber fraud help in India, call 1930.",
    already_paid_or_shared: alreadyPaid,
    source: "rules",
  };
}
