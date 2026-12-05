// Offline scam detection rules, link text heuristics, and sensitive data masking for Ruko.
// Works identically in browser ES modules and Node tests.

export function maskSensitiveData(input = "") {
  const original = String(input || "");
  if (!original) {
    return { maskedText: "", didMask: false };
  }

  let masked = original;
  let didMask = false;

  // 1. Mask 13-16 digit card numbers (with optional spaces or hyphens)
  masked = masked.replace(/\b(?:\d[ -]?){13,16}\b/g, (match) => {
    const digitsOnly = match.replace(/\D/g, "");
    if (digitsOnly.length >= 13 && digitsOnly.length <= 16) {
      didMask = true;
      return "[CARD HIDDEN]";
    }
    return match;
  });

  // 2. Mask 12-digit Aadhaar numbers (e.g. 1234 5678 9012 or 1234-5678-9012 or 123456789012)
  masked = masked.replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, (match) => {
    const digitsOnly = match.replace(/\D/g, "");
    if (digitsOnly.length === 12) {
      didMask = true;
      return "[AADHAAR HIDDEN]";
    }
    return match;
  });

  // 3. Mask OTP / PIN / CVV digits within ~20 chars after the keyword
  masked = masked.replace(
    /\b((?:upi\s+|atm\s+|mpin\s*|otp|pin|cvv)\b[^0-9\n]{0,20})(\d{3,8})\b/gi,
    (_m, prefix) => {
      didMask = true;
      return `${prefix}[SECRET HIDDEN]`;
    }
  );

  // 4. Mask digits shortly before OTP / PIN / CVV (e.g., "482190 is my OTP")
  masked = masked.replace(
    /\b(\d{3,8})([^0-9\n]{0,20}\b(?:is\s+my\s+|as\s+)?(?:otp|pin|cvv)\b)/gi,
    (_m, _num, suffix) => {
      didMask = true;
      return `[SECRET HIDDEN]${suffix}`;
    }
  );

  // 5. Mask explicit password / passcode values
  masked = masked.replace(
    /\b((?:password|passcode)\s*(?:is|:|=)\s*)([^\s,;]+)/gi,
    (_m, prefix) => {
      didMask = true;
      return `${prefix}[PASSWORD HIDDEN]`;
    }
  );

  return { maskedText: masked, didMask };
}

const SHORTENER_HOSTS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "is.gd",
  "rb.gy",
  "ow.ly",
  "shorturl.at",
  "rebrand.ly",
  "tiny.cc",
];

const ODD_TLDS = /\.(xyz|top|click|loan|buzz|work|icu|vip|tk|ml|cf|ga|shop|online|site)\b/i;

const KNOWN_OFFICIAL_DOMAINS = [
  "sbi.co.in",
  "onlinesbi.sbi",
  "hdfcbank.com",
  "icicibank.com",
  "axisbank.com",
  "kotak.com",
  "npci.org.in",
  "uidai.gov.in",
  "cybercrime.gov.in",
  "rbi.org.in",
  "cms.rbi.org.in",
  "sancharsaathi.gov.in",
  "indiapost.gov.in",
  "paytm.com",
  "phonepe.com",
  "fedex.com",
  "dhl.com",
];

const BRAND_LOOKALIKE_RE =
  /(sbi|hdfc|icici|axis|kotak|pnb|rbi|npci|upi|paytm|phonepe|gpay|bhim|aadhaar|uidai|trai|cbi|fedex|dhl|bluedart|indiapost)/i;

const PHISHING_PATH_RE = /\b(login|kyc|verify|update|unlock|secure|refund|claim|reward|clear)\b/i;

export function analyzeUrlSignals(rawUrl = "") {
  const clean = String(rawUrl || "").trim();
  if (!clean) {
    return { score: 0, indicators: [], host: "" };
  }

  let normalized = clean;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `http://${normalized}`;
  }

  let parsed = null;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      score: 25,
      host: clean.slice(0, 80),
      indicators: [
        {
          indicator: "Broken or strange web link format",
          evidence: clean.slice(0, 80),
        },
      ],
    };
  }

  const host = (parsed.hostname || "").toLowerCase();
  const full = clean.toLowerCase();
  const indicators = [];
  let score = 0;

  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    score += 40;
    indicators.push({
      indicator: "Link uses a raw number address instead of a real company name",
      evidence: host,
    });
  }

  if (SHORTENER_HOSTS.some((d) => host === d || host.endsWith(`.${d}`))) {
    score += 25;
    indicators.push({
      indicator: "Shortened web link hides where it really goes",
      evidence: host,
    });
  }

  if (ODD_TLDS.test(host)) {
    score += 25;
    indicators.push({
      indicator: "Unusual website ending often seen in scam links",
      evidence: host,
    });
  }

  if (host.includes("xn--") || clean.includes("@")) {
    score += 30;
    indicators.push({
      indicator: "Link uses a trick format to look like another site",
      evidence: clean.slice(0, 80),
    });
  }

  const isKnownOfficial = KNOWN_OFFICIAL_DOMAINS.some(
    (official) => host === official || host.endsWith(`.${official}`)
  );

  if (!isKnownOfficial && BRAND_LOOKALIKE_RE.test(host)) {
    score += 30;
    indicators.push({
      indicator: "Link uses a famous bank or government name on a non-official website",
      evidence: host,
    });
  }

  if (!isKnownOfficial && PHISHING_PATH_RE.test(full)) {
    score += 20;
    indicators.push({
      indicator: "Link asks you to log in, update KYC, or verify details",
      evidence: clean.slice(0, 80),
    });
  }

  return { score: Math.min(85, score), indicators, host };
}

function findFirstMatch(text, regex) {
  const m = text.match(regex);
  return m ? m[0] : "";
}

function hasSafeOtpAdvice(text) {
  return /\b(?:never|do\s+not|don't|not)\s+(?:ever\s+)?share\s+(?:your\s+)?(?:otp|pin|cvv|password)/i.test(
    text
  );
}

export function detectAlreadyPaidOrShared(text = "") {
  return /\b(?:already\s+(?:paid|sent|transferred|shared)|i\s+(?:paid|sent|transferred|shared)\s+(?:rs|₹|\d|money|otp|pin)|money\s+(?:was\s+)?deducted)\b/i.test(
    text
  );
}

export function buildOfflineStorySteps(rawText = "", category = "Suspicious contact", score = 50) {
  const snippet = String(rawText || "").trim().slice(0, 140) || "Urgent message or call received.";
  const stopIdx = score >= 40 ? 2 : 3;
  return {
    stop_step_index: stopIdx,
    steps: [
      {
        stage: "Hook",
        what_was_said: snippet,
        goal: "Grab your attention fast with a scary problem or exciting reward.",
        why_suspicious: "Scammers start with shock or greed so you stop thinking calmly.",
        what_to_do: "Take a slow breath and press Ruko to pause before replying.",
      },
      {
        stage: "Trust",
        what_was_said: `Pretends to be from ${category} or someone you know.`,
        goal: "Make you believe they have power or need urgent family help.",
        why_suspicious: "Real banks, police, and couriers verify calmly through official channels.",
        what_to_do: "Do not trust caller ID, uniform photos, or unknown links.",
      },
      {
        stage: "Pressure",
        what_was_said: "Rushes you with a short deadline or asks you to stay quiet.",
        goal: "Stop you from calling family or checking with your real bank.",
        why_suspicious: "Scams fail the moment you pause or speak to someone you trust.",
        what_to_do: "STOP HERE. Hang up or close the chat and call a trusted person.",
      },
      {
        stage: "Ask",
        what_was_said: "Asks for money, a fee, an OTP, a UPI PIN, or screen access.",
        goal: "Take money directly or gain access to your bank account.",
        why_suspicious: "No real official asks for OTPs, PINs, or 'safe account' transfers.",
        what_to_do: "Do not pay or share codes. Call 1930 if money was lost.",
      },
    ],
  };
}

export function runOfflineRules({ text = "", link = "", extraScore = 0 } = {}) {
  const combined = `${text} ${link}`.trim();
  const safeOtpAdvice = hasSafeOtpAdvice(combined);
  const urlCheck = analyzeUrlSignals(link);

  let score = Number(extraScore) || 0;
  const tactics = [];
  const indicators = [...urlCheck.indicators];
  const categoryVotes = [];

  const triggeredIds = new Set();

  const rules = [
    {
      id: "ARREST_CLAIM",
      points: 45,
      regex: /\b(?:digital\s+arrest|arrest\s+warrant|under\s+arrest|house\s+arrest|cyber\s+arrest)\b/i,
      tactic: "Fake authority",
      indicator: "Mentions 'digital arrest' or a phone arrest warrant",
      category: "Digital arrest scam",
    },
    {
      id: "FAKE_AUTHORITY",
      points: 25,
      regex: /(?:\b(?:police|cbi|ncb|trai|customs|court|rbi|supreme\s+court|enforcement\s+directorate)\b|\bED\b|\bed\b(?=\s+(?:officer|case|notice|summons|raid|arrest|department)))/i,
      tactic: "Fake authority",
      indicator: "Claims to be police, CBI, ED, NCB, TRAI, RBI, or court",
      category: "Fake government or police scam",
    },
    {
      id: "OTP_REQUEST",
      points: 50,
      skip: safeOtpAdvice,
      regex: /\b(?:enter\s+(?:your\s+)?(?:otp|pin|upi\s+pin|atm\s+pin|cvv|password)|share\s+(?:your\s+)?(?:otp|pin|cvv|password)|send\s+(?:the\s+)?otp|install\s+(?:anydesk|teamviewer|quicksupport|rustdesk)|share\s+(?:your\s+)?screen)\b/i,
      tactic: "Money demand",
      indicator: "Asks for OTP, PIN, CVV, password, or screen sharing",
      category: "OTP / UPI or screen-share scam",
    },
    {
      id: "STAY_ON_CALL",
      points: 35,
      regex: /\b(?:do\s+not\s+tell\s+anyone|don't\s+tell\s+anyone|keep\s+(?:it\s+)?secret|stay\s+on\s+(?:this\s+|the\s+)?(?:call|video\s+call)|do\s+not\s+(?:hang\s+up|disconnect))\b/i,
      tactic: "Secrecy",
      indicator: "Tells you not to tell anyone or to stay on the call",
      category: "Digital arrest / isolation scam",
    },
    {
      id: "SAFE_ACCOUNT",
      points: 45,
      regex: /\b(?:safe\s+account|rbi\s+safe|verify\s+your\s+funds|clear\s+(?:the\s+)?case|clear\s+your\s+name|transfer\s+to\s+clear)\b/i,
      tactic: "Fear",
      indicator: "Asks to transfer money to a 'safe account' or to clear a case",
      category: "Safe-account scam",
    },
    {
      id: "KYC_BLOCK",
      points: 30,
      regex: /\b(?:kyc\s+(?:has\s+)?expired|update\s+(?:your\s+)?kyc|account\s+(?:will\s+be\s+|is\s+)?blocked|sim\s+(?:will\s+be\s+)?(?:blocked|disconnected))\b/i,
      tactic: "Fear",
      indicator: "Threatens blocked bank account, KYC expiry, or SIM disconnection",
      category: "Bank KYC / SIM scam",
    },
    {
      id: "COURIER_PARCEL",
      points: 40,
      regex: /\b(?:parcel\s+(?:with|has)\s+(?:drugs|illegal|passport)|customs\s+seized|mdma|illegal\s+items|fedex\s+customs)\b/i,
      tactic: "Fear",
      indicator: "Claims an illegal parcel or customs seizure in your name",
      category: "Courier / customs scam",
    },
    {
      id: "FEE_DEMAND",
      points: 35,
      regex: /\b(?:clearance\s+fee|registration\s+fee|processing\s+fee|customs\s+fee|pay\s+(?:rs\.?|₹)?\s*\d[\d,]*\s*(?:fee|deposit|tax)|unlock\s+vip|prepaid\s+task)\b/i,
      tactic: "Money demand",
      indicator: "Asks you to pay a fee or deposit first",
      category: "Fee or job deposit scam",
    },
    {
      id: "MONEY_DEMAND",
      points: 25,
      skip: /\b(?:debited\s+from|credited\s+to)\b/i.test(combined),
      regex: /\b(?:transfer|send|pay)\s+(?:rs\.?|₹|money|\d[\d,]*)/i,
      tactic: "Money demand",
      indicator: "Asks you to transfer or send money",
      category: "Payment pressure scam",
    },
    {
      id: "JOB_GREED",
      points: 30,
      regex: /\b(?:guaranteed\s+(?:daily\s+)?(?:income|returns|profit)|earn\s+(?:rs\.?|₹)?\s*\d[\d,]*\s*daily|liking\s+youtube\s+videos|work\s+1\s+hour\s+a\s+day|double\s+your\s+money)\b/i,
      tactic: "Greed",
      indicator: "Promises easy daily income or guaranteed high returns",
      category: "Job or investment scam",
    },
    {
      id: "URGENCY",
      points: 20,
      regex: /\b(?:within\s+\d+\s*(?:hour|hours|min|mins|minutes)|in\s+\d+\s*(?:min|minutes|hours)|immediately|urgent(?:ly)?|today\s+only|expires\s+today|right\s+now)\b/i,
      tactic: "Urgency",
      indicator: "Uses a tight deadline to rush your decision",
      category: "Urgent pressure scam",
    },
    {
      id: "FAMILY_EMERGENCY",
      points: 30,
      regex: /\b(?:met\s+with\s+(?:a\s+small\s+|an\s+)?accident|phone\s+speaker\s+is\s+broken|do\s+not\s+call\s+my\s+old\s+number|in\s+hospital\s+send|friend's\s+upi)\b/i,
      tactic: "Urgency",
      indicator: "Emergency family money request telling you not to call their real number",
      category: "Cloned-voice / family emergency scam",
    },
    {
      id: "QR_COLLECT",
      points: 30,
      regex: /\b(?:scan\s+(?:this\s+)?qr\s+to\s+receive|enter\s+(?:your\s+)?upi\s+pin\s+to\s+receive|accept\s+collect\s+request\s+to\s+get)\b/i,
      tactic: "Money demand",
      indicator: "Asks you to enter UPI PIN or scan QR to receive money",
      category: "Fake QR / UPI collect scam",
    },
  ];

  // Also inspect links written inside text body itself
  const inlineUrls = combined.match(/https?:\/\/[^\s]+/gi) || [];
  let maxUrlScore = urlCheck.score;
  for (const foundUrl of inlineUrls) {
    const inlineCheck = analyzeUrlSignals(foundUrl);
    if (inlineCheck.score > maxUrlScore) {
      maxUrlScore = inlineCheck.score;
    }
    for (const ind of inlineCheck.indicators) {
      if (!indicators.some((i) => i.evidence === ind.evidence)) {
        indicators.push(ind);
      }
    }
  }
  score += maxUrlScore;
  if (maxUrlScore >= 25) {
    categoryVotes.push("Fake website or phishing link");
  }

  for (const rule of rules) {
    if (rule.skip) continue;
    const matchPhrase = findFirstMatch(combined, rule.regex);
    if (matchPhrase) {
      score += rule.points;
      triggeredIds.add(rule.id);
      tactics.push({ phrase: matchPhrase, tactic: rule.tactic });
      indicators.push({ indicator: rule.indicator, evidence: matchPhrase });
      categoryVotes.push(rule.category);
    }
  }

  // Hard safety floor: ARREST_CLAIM + any MONEY_DEMAND + STAY_ON_CALL is always SCAM (Critical >= 70)
  const hasMoneyDemand =
    triggeredIds.has("MONEY_DEMAND") ||
    triggeredIds.has("SAFE_ACCOUNT") ||
    triggeredIds.has("FEE_DEMAND") ||
    triggeredIds.has("OTP_REQUEST");
  if (triggeredIds.has("ARREST_CLAIM") && hasMoneyDemand && triggeredIds.has("STAY_ON_CALL")) {
    score = Math.max(score, 85);
  }

  score = Math.max(0, Math.min(100, score));

  let risk_level = "Low";
  if (score >= 70) {
    risk_level = "Critical";
  } else if (score >= 40) {
    risk_level = "High";
  } else if (score >= 30) {
    risk_level = "Medium";
  }

  const scam_category =
    categoryVotes[0] ||
    (risk_level === "Low" ? "No obvious scam pattern detected" : "Suspicious message or call");

  const alreadyPaid = detectAlreadyPaidOrShared(combined);

  let headline = "No obvious warning signs found here, but still check carefully.";
  let sender_intention = "This looks like a routine alert or could not be matched to known scam tricks.";
  let requested_action = "No money or secret code request was spotted.";
  let explanation =
    "Quick check using known scam signs did not spot common trap phrases. Even so, never share an OTP, PIN, or click unfamiliar links.";
  let safety_recommendations = [
    "Never share an OTP, UPI PIN, ATM PIN, or password with anyone.",
    "Check directly inside your official bank or service app if unsure.",
    "Do not tap unknown links; type official websites yourself.",
    "Call a trusted family member if someone is pushing you to act fast.",
  ];

  if (risk_level === "Critical" || risk_level === "High") {
    headline =
      risk_level === "Critical"
        ? "Strong scam signs found. Stop and do not pay or share codes."
        : "Warning signs of a scam found. Pause and verify independently.";
    sender_intention = "To rush or scare you into sending money or sharing secret bank details.";
    requested_action = "Wants you to pay, share OTP/PIN, stay on call, or open a risky link.";
    explanation =
      "Quick check using known scam signs found pressure tricks commonly used in Indian fraud calls and messages. Real police, banks, and couriers never work like this.";
    safety_recommendations = [
      "Stop talking or replying right now. Do not send money or share OTP/PIN.",
      "Do not tap any link or install any screen-sharing app.",
      "Call a trusted family member on their saved number to double-check.",
      "If you shared a code or paid, call 1930 and report at cybercrime.gov.in now.",
    ];
  } else if (risk_level === "Medium") {
    headline = "Some warning signs found. Pause and verify first.";
    sender_intention = "May be trying to rush you into clicking a link or paying quickly.";
    requested_action = "Wants a quick reply, click, or urgent action.";
    explanation =
      "Quick check using known scam signs noticed hurry or link warnings. Check with the real company or a family member before doing anything.";
    safety_recommendations = [
      "Do not rush. Wait and talk to someone you trust.",
      "Verify by opening your official bank or service app directly.",
      "Do not share OTPs, PINs, or card details.",
    ];
  }

  const story = buildOfflineStorySteps(text || link, scam_category, score);

  return {
    risk_level,
    risk_score: score,
    scam_category,
    headline,
    sender_intention,
    requested_action,
    manipulation_tactics: tactics.slice(0, 6),
    suspicious_indicators: indicators.slice(0, 6),
    possible_consequences:
      risk_level === "Low"
        ? ["If a hidden trick exists, clicking unknown links or sharing codes can still put your money at risk."]
        : [
            "Money transferred to scammers is hard to get back once moved.",
            "Sharing OTP, PIN, or screen access lets scammers empty bank and UPI accounts.",
          ],
    explanation,
    safety_recommendations,
    story_steps: story.steps,
    stop_step_index: story.stop_step_index,
    family_message:
      `URGENT: I may be facing a ${scam_category}. I am pausing before I pay or share anything. Can we talk right now?`,
    already_paid_or_shared: alreadyPaid,
    confidence: score >= 70 ? 0.92 : score >= 40 ? 0.8 : 0.68,
    uncertainty:
      "This quick check looks at known words and link signs only. Scammers invent new tricks every day, so always check independently.",
    source: "rules",
  };
}

export function buildOfflineComplaint({
  whatHappened = "",
  whenHappened = "",
  amountSent = "",
  howContacted = "",
  transactionId = "",
}) {
  return [
    "To the Cybercrime Helpline (1930) / Bank Fraud Team,",
    "",
    `I am reporting a suspected cyber fraud that happened on ${whenHappened}.`,
    `How the scammer contacted me: ${howContacted}.`,
    `What happened: ${whatHappened}.`,
    `Amount involved: ${amountSent}.`,
    `Transaction / UTR reference: ${transactionId}.`,
    "",
    "I request you to register this cyber fraud complaint and please block my card, bank account, and UPI immediately to stop any further transactions.",
    "",
    "(Note: No OTP, card number, Aadhaar number, PIN, or password is included in this summary.)",
  ].join("\n");
}

export function buildOfflineAskReply(question = "", language = "en") {
  const q = String(question || "").toLowerCase();
  const hindiNote =
    language === "hi"
      ? "\n\nसंक्षेप में (Hindi): घबराएं नहीं। कोई OTP, PIN या पैसा न भेजें। अभी 1930 पर कॉल करें या किसी परिवारजन से बात करें।"
      : "";

  if (/\b(otp|pin|paid|sent|money|deducted|shared)\b/.test(q)) {
    return (
      "Please stay calm. Do not blame yourself — scammers trick millions of people. Do these three steps right away:\n1. Call 1930 right now to report the fraud.\n2. Call your bank using the number on the back of your card and ask them to block your card, account, and UPI.\n3. Report on cybercrime.gov.in and save your screenshots and transaction ID." +
      hindiNote
    );
  }
  if (/\b(police|cbi|arrest|ed|ncb|trai|video\s+call|parcel)\b/.test(q)) {
    return (
      "Hang up right away. Real police, CBI, courts, and government officers NEVER arrest anyone on a video call or ask for money to stay safe. This is a known digital arrest scam. Do not stay on the call and tell a family member." +
      hindiNote
    );
  }
  if (/\b(kyc|blocked|sim|link)\b/.test(q)) {
    return (
      "Do not tap the link. Scammers send fake KYC and blocked-account warnings to rush you. Open your real bank or SIM app directly from your phone home screen to check." +
      hindiNote
    );
  }
  if (/\b(qr|upi|refund|collect)\b/.test(q)) {
    return (
      "Stop! You NEVER need to enter your UPI PIN or scan a QR code to receive money. Your UPI PIN only sends money out of your account. Cancel the request right away." +
      hindiNote
    );
  }
  return (
    "Pause for 60 seconds and do not rush. Never share your OTP, UPI PIN, ATM PIN, or screen with anyone. If you already sent money or shared an OTP, call 1930 and report at cybercrime.gov.in right away." +
    hindiNote
  );
}

const RISK_ORDER = { Low: 1, Medium: 2, High: 3, Critical: 4 };

// Rules may raise the AI verdict, never lower it.
export function mergeAiAndRuleVerdict(aiData, fallback) {
  if (!aiData || typeof aiData !== "object") return null;

  const validLevels = ["Low", "Medium", "High", "Critical"];
  const aiLevel = validLevels.includes(aiData.risk_level) ? aiData.risk_level : null;
  if (!aiLevel || typeof aiData.headline !== "string" || !aiData.headline.trim()) {
    return null;
  }

  const aiScore = Math.max(0, Math.min(100, Number(aiData.risk_score) || 0));
  const useRuleLevel = RISK_ORDER[fallback.risk_level] > RISK_ORDER[aiLevel];
  const risk_level = useRuleLevel ? fallback.risk_level : aiLevel;
  const risk_score = Math.max(aiScore, fallback.risk_score);

  const recs = Array.isArray(aiData.safety_recommendations)
    ? aiData.safety_recommendations.filter(Boolean).slice(0, 4)
    : [];

  return {
    risk_level,
    risk_score,
    scam_category:
      typeof aiData.scam_category === "string" && aiData.scam_category.trim()
        ? aiData.scam_category.trim()
        : fallback.scam_category,
    headline: useRuleLevel ? fallback.headline : aiData.headline.trim(),
    sender_intention:
      typeof aiData.sender_intention === "string" && aiData.sender_intention.trim()
        ? aiData.sender_intention.trim()
        : fallback.sender_intention,
    requested_action:
      typeof aiData.requested_action === "string" && aiData.requested_action.trim()
        ? aiData.requested_action.trim()
        : fallback.requested_action,
    manipulation_tactics: Array.isArray(aiData.manipulation_tactics)
      ? aiData.manipulation_tactics.filter((t) => t && t.phrase && t.tactic).slice(0, 6)
      : fallback.manipulation_tactics,
    suspicious_indicators: Array.isArray(aiData.suspicious_indicators)
      ? aiData.suspicious_indicators.filter((i) => i && i.indicator).slice(0, 6)
      : fallback.suspicious_indicators,
    possible_consequences: Array.isArray(aiData.possible_consequences)
      ? aiData.possible_consequences.filter(Boolean).slice(0, 4)
      : fallback.possible_consequences,
    explanation:
      typeof aiData.explanation === "string" && aiData.explanation.trim()
        ? aiData.explanation.trim()
        : fallback.explanation,
    safety_recommendations: recs.length ? recs : fallback.safety_recommendations,
    story_steps:
      Array.isArray(aiData.story_steps) && aiData.story_steps.length === 4
        ? aiData.story_steps
        : fallback.story_steps,
    stop_step_index: fallback.stop_step_index,
    family_message:
      typeof aiData.family_message === "string" && aiData.family_message.trim()
        ? aiData.family_message.trim()
        : fallback.family_message,
    already_paid_or_shared:
      Boolean(aiData.already_paid_or_shared) || fallback.already_paid_or_shared,
    confidence:
      typeof aiData.confidence === "number"
        ? Math.max(0, Math.min(1, aiData.confidence))
        : fallback.confidence,
    uncertainty:
      typeof aiData.uncertainty === "string" && aiData.uncertainty.trim()
        ? aiData.uncertainty.trim()
        : fallback.uncertainty,
    source: "ai",
  };
}

