import { Type } from "@google/genai";
import type {
  CompanyChoice,
  LiveQuestion,
  QuizScenario,
  RecoveryStep,
  SampleMessage,
  ScamGuide,
  Tactic,
  Verdict,
} from "./types.ts";

export const TEXT_SIZE_STORAGE_KEY = "scam-check-text-size";
export const HISTORY_STORAGE_KEY = "scam-check-history-v1";
export const RECOVERY_TRACKER_STORAGE_KEY = "scam-check-recovery-tracker-v1";
export const EVIDENCE_NOTE_STORAGE_KEY = "scam-check-evidence-note-v1";
export const MAX_HISTORY_ITEMS = 30;
export const MAX_HISTORY_TEXT_LENGTH = 300;
export const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;

export const APP_NAME = "Scam Check";
export const APP_TAGLINE = "Spot it. Stop it. Before it costs anything.";
export const HELPLINE_NUMBER = "1930";
export const CYBERCRIME_PORTAL = "cybercrime.gov.in";

export const FOOTER_TEXT_PREFIX =
  "Fraud Shield gives guidance, not a legal verdict. If you lost money, call ";
export const FOOTER_TEXT_SUFFIX = " now.";

export const HOME_COPY = {
  heading: "What do you need right now?",
  callAction: "I'm on a call right now",
  checkAction: "Check a message, link or screenshot",
  emergencyAction: "I already shared an OTP or sent money",
  learnAction: "Learn the common scams",
  historyAction: "My past checks",
  privacyNotice: "Your messages stay on your phone, except for the check itself.",
} as const;

export const CHECK_SCREEN_COPY = {
  title: "Check a message, link or screenshot",
  messageLabel: "Paste a message or type what the caller said.",
  messagePlaceholder: "Paste the SMS, WhatsApp message, or write what they said...",
  speakButton: "Speak instead",
  listeningLabel: "Listening...",
  speechUnsupported:
    "Voice typing is not available on this phone. Please type or paste the message.",
  speechError: "We could not hear you. Please type or paste the message.",
  screenshotButton: "Add screenshot",
  linkLabel: "Check a link",
  linkPlaceholder: "Example: http://hdfc-kyc-update.xyz",
  linkSafeNote1: "We do not open the link. We only check the link text.",
  linkSafeNote2: "Opening unknown links is the risk.",
  submitButton: "Check now",
  loadingText: "Checking. Please do not send any money while we check.",
  sensitiveMaskedNotice:
    "We hid possible OTP, card or Aadhaar details before checking. Never type them here.",
  offlineFallbackNote: "Quick check using known scam signs.",
} as const;

export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: "digital-arrest",
    label: "Digital arrest call",
    text: "This is CBI officer Sharma. A parcel with drugs is in your name. You are under digital arrest. Stay on this video call. Do not tell anyone. Transfer money to a safe account within 2 hours to clear your name.",
  },
  {
    id: "bank-kyc",
    label: "Bank KYC SMS",
    text: "Dear customer, your bank KYC has expired. Your account will be blocked today. Click http://hdfc-kyc-update.xyz to update now.",
  },
  {
    id: "courier-customs",
    label: "Courier customs fee",
    text: "Your parcel from London has been stopped by customs because drugs were found. Pay Rs 8,500 customs fee now or the parcel will be seized.",
  },
  {
    id: "fake-job",
    label: "Fake job offer",
    text: "Congratulations! You are selected for a work-from-home job. Earn Rs 5,000 daily. Pay Rs 1,999 registration fee today to start.",
  },
  {
    id: "cloned-voice",
    label: "Cloned-voice message",
    text: "Papa, I am in trouble. My phone is broken. Please send Rs 40,000 right now. Do not call me. I will explain later.",
  },
  {
    id: "real-debit",
    label: "Real bank alert",
    text: "Rs 1,250 debited from your account ending 4821 on 05 Dec at 10:12 AM at Big Bazaar. If you did not make this payment, call the number on the back of your card.",
  },
];

export const LIVE_CALL_QUESTIONS: LiveQuestion[] = [
  {
    id: "authority",
    question: "Do they say they are police, CBI, a court, or a bank?",
    weight: 25,
  },
  {
    id: "arrest",
    question: "Do they say you are under arrest or in trouble?",
    weight: 30,
  },
  {
    id: "stay-on-call",
    question: "Are they asking you to stay on the call or video?",
    weight: 20,
  },
  {
    id: "secrecy",
    question: "Did they tell you not to tell anyone?",
    weight: 25,
  },
  {
    id: "otp-money",
    question: "Are they asking for OTP, PIN, a password, or money?",
    weight: 40,
  },
  {
    id: "deadline",
    question: "Are they rushing you with a deadline?",
    weight: 15,
  },
  {
    id: "screen-share",
    question: "Did they ask you to install an app or share your screen?",
    weight: 35,
  },
];

export const LIVE_CALL_COPY = {
  title: "Live call check",
  reassurance:
    "Real police, CBI and courts never arrest anyone over a phone or video call.",
  alertTitle: "HANG UP.",
  alertSubtitle: "This is a scam.",
  alertSteps: [
    "Hang up now.",
    "Do not pay.",
    "Do not share OTP.",
    "Call 1930.",
  ],
  alertReadAloudText:
    "Hang up now. This is a scam. Do not pay. Do not share OTP. Call 1930 now.",
  call1930Label: "Call 1930",
  readAloudLabel: "Read aloud",
  tellMoreLabel: "Tell us more about the call",
  followUpLabel: "Tell us more about the call",
  followUpPlaceholder:
    "Example: A man said he was from CBI and asked me to stay on video call.",
} as const;

export const CALL_COACH_COPY = {
  buttonLabel: "What should I say?",
  title: "Read these calm lines out loud",
  lines: [
    "I will call the official number myself.",
    "I do not share OTP, PIN, or passwords.",
    "I am ending this call now.",
  ],
  closingLine: "Hang up. You do not need to explain.",
} as const;

export const EMERGENCY_COPY = {
  title: "I already shared an OTP or sent money",
  topNote:
    "Reporting quickly may help stop further loss. We cannot promise to get money back.",
  sectionTitle: "Fraud Recovery Tracker",
  steps: [
    "Call 1930 now and report at cybercrime.gov.in. The sooner, the better.",
    "Call your bank using the number printed on the back of your card or on its official website. Ask them to block your card, account and UPI.",
    "Do not send more money, even if told it will “get your money back”.",
    "Keep screenshots, phone numbers, transaction IDs.",
    "Change banking passwords and UPI PIN.",
  ],
  callNowLabel: "Call 1930 now",
  helperTitle: "Complaint helper",
  helperIntro:
    "Answer 5 short questions. We will write a clear note you can read on 1930 or paste at cybercrime.gov.in. You can write “I do not know” for any question.",
  questions: [
    {
      key: "whatHappened" as const,
      label: "1. What happened?",
      placeholder: "Example: Someone called saying my bank KYC expired and I shared an OTP.",
    },
    {
      key: "whenHappened" as const,
      label: "2. When did it happen?",
      placeholder: "Example: Today at 11:30 AM",
    },
    {
      key: "amountSent" as const,
      label: "3. How much money did you send?",
      placeholder: "Example: Rs 15,000 (or write I do not know)",
    },
    {
      key: "howContacted" as const,
      label: "4. How did they contact you?",
      placeholder: "Example: Phone call from +91... or WhatsApp message",
    },
    {
      key: "transactionId" as const,
      label: "5. What is the transaction ID, if you have it?",
      placeholder: "Example: UPI Ref 4321... or I do not know",
    },
  ],
  makeComplaintButton: "Make my complaint",
} as const;

export const RECOVERY_TRACKER_STEPS: RecoveryStep[] = [
  {
    id: "call-1930",
    number: 1,
    title: "Call 1930",
    explanation:
      "Call the national cybercrime helpline right away so they can log your report quickly.",
    script:
      "I want to report a cyber fraud. I shared an OTP or sent money. Please guide me.",
    telNumber: "1930",
  },
  {
    id: "report-cybercrime",
    number: 2,
    title: "Report on cybercrime.gov.in",
    explanation:
      "File your online report on the official Government of India cybercrime portal.",
    portalUrl: "https://cybercrime.gov.in",
    portalLabel: "Open cybercrime.gov.in",
  },
  {
    id: "call-bank",
    number: 3,
    title: "Call your bank using its official number",
    explanation:
      "Use the number printed on the back of your card or on the bank’s official website, not a number from the scam.",
    script:
      "I think I was scammed. Please block my card, account and UPI immediately. I may have shared an OTP or sent money. Please help me stop further transactions.",
  },
  {
    id: "change-pins",
    number: 4,
    title: "Change your UPI PIN and banking passwords",
    explanation:
      "Open your official bank or UPI app yourself and set a new PIN and password. Never type them into this app.",
  },
  {
    id: "save-evidence",
    number: 5,
    title: "Save screenshots and transaction IDs",
    explanation:
      "Keep screenshots of chats, payment slips, and caller numbers, and write down the details safely.",
    opensEvidence: true,
  },
  {
    id: "bank-followup",
    number: 6,
    title: "Follow up with your bank if money was taken",
    explanation:
      "Ask for a complaint number and write it down so you can track it.",
    script:
      "Please give me the written complaint number for my cyber fraud report so I can keep a record.",
  },
  {
    id: "rbi-portal",
    number: 7,
    title: "File a complaint on the RBI complaint portal",
    explanation:
      "If the bank does not solve your issue, you can file a complaint on the official RBI portal.",
    portalUrl: "https://cms.rbi.org.in",
    portalLabel: "Open cms.rbi.org.in",
  },
];

export const RESULT_COPY = {
  doThisNow: "Do this now",
  whyWeSayThis: "Why we say this",
  whatYouShared: "What you shared",
  warnYourFamily: "Send family alert",
  sendWhatsApp: "WhatsApp",
  sendSms: "SMS",
  copy: "Copy",
  share: "Share",
  familyCopied: "Family alert copied.",
  readAloud: "Read aloud",
  stopReading: "Stop reading",
  call1930: "Call 1930",
  checkSomethingElse: "Check something else",
  fiveRulesTitle: "5 rules that stop most scams",
} as const;

export const FAMILY_ALERT_COPY = {
  title: "Send family alert",
  message:
    "URGENT: I may be facing a scam. Please do not send money or share OTP, PIN, CVV or passwords with anyone. If someone calls claiming to be me or a family member, hang up and call back on the saved number. Ask for our family safe word.",
  safeWordTitle: "Family safe word",
  safeWordTip:
    "Choose a secret word with your family. Do not save it in this app.",
} as const;

export const TRUSTED_PERSON_COPY = {
  title: "Call someone you trust",
  subtitle: "Before sending money, call this person.",
  addPrompt: "Add up to 2 trusted family members or friends so you can call them in one tap.",
  manageLabel: "Manage trusted people",
} as const;

export const FIVE_SAFETY_RULES: string[] = [
  "Never share OTP, PIN, CVV, or passwords.",
  "Police never arrest anyone by video call.",
  "No real officer asks for money to “verify” anything.",
  "Hang up and call back on an official number.",
  "Talk to someone you trust before paying.",
];

export const FAMILY_COPY = {
  title: "Trusted people & family",
  safeWordTitle: "Family safe word",
  safeWordBody:
    "Choose a secret word with your family. If a “relative” calls asking for money, ask for the word. Then hang up and call them back on their saved phone number.",
  safeWordExtra:
    "Do not trust a voice alone, because voices can be cloned. Do not save your safe word in this app.",
  shareTitle: "Share this app",
  shareButton: "Share with a parent on WhatsApp",
  whatsappShareMessage:
    "Please use Scam Check before sending money or sharing OTP. Remember: police do not arrest people by video call, and no real bank asks for OTP or money to verify your account.",
  fiveRulesTitle: "5 rules that stop most scams",
} as const;

export const REAL_COMPANY_COPY = {
  title: "Call the real company",
  subtitle: "Choose who you need to reach safely.",
  warning: "Do not call a number given by the caller or in a suspicious message.",
  safeStepsTitlePrefix: "How to contact your",
  safeSteps: [
    "Open the official app on your phone.",
    "Call the number printed on the back of your card or on your bill.",
    "Type the official website yourself. Do not click links in messages.",
  ],
  choices: [
    {
      id: "bank",
      label: "Bank",
      description: "Check an account warning, card block, or KYC request.",
    },
    {
      id: "upi",
      label: "UPI app",
      description: "Check a payment, refund, or collect request.",
    },
    {
      id: "courier",
      label: "Courier company",
      description: "Check a parcel, customs, or delivery problem.",
    },
    {
      id: "mobile",
      label: "Mobile network",
      description: "Check a SIM block, eKYC, or number disconnection call.",
    },
    {
      id: "insurance",
      label: "Insurance company",
      description: "Check a policy bonus, lapse, or refund message.",
    },
    {
      id: "government",
      label: "Government service",
      description: "Check a police, court, tax, Aadhaar, or customs claim.",
    },
  ] as CompanyChoice[],
} as const;

export const EVIDENCE_NOTE_COPY = {
  title: "Save scam details",
  subtitle: "Write down what happened so you have everything ready for 1930 or your bank.",
  warning: "Do not type OTP, card number, Aadhaar or PIN here.",
  localNotice: "Saved only on this phone. Nothing is sent anywhere.",
  maskedNotice:
    "We automatically hid possible OTP, card, Aadhaar, or password details before saving.",
} as const;

export const TACTIC_DEFINITIONS: Record<Tactic, string> = {
  "Fake authority": "They claim to be police, bank, court, or government",
  Urgency: "They pressure you to act fast",
  Secrecy: "They tell you not to tell anyone",
  Fear: "They threaten arrest, loss, or trouble",
  "Money demand": "They ask for payment, fee, OTP, or transfer",
  Greed: "They promise easy money, prize, refund, or guaranteed return",
};

export const TACTIC_ORDER: Tactic[] = [
  "Fake authority",
  "Urgency",
  "Secrecy",
  "Fear",
  "Money demand",
  "Greed",
];

export const VERDICT_META: Record<
  Verdict,
  {
    label: string;
    tintBg: string;
    borderColor: string;
    accentText: string;
    solidBg: string;
  }
> = {
  SCAM: {
    label: "SCAM",
    tintBg: "bg-[#FEF2F2]",
    borderColor: "border-[#C0261C]",
    accentText: "text-[#C0261C]",
    solidBg: "bg-[#C0261C]",
  },
  SUSPICIOUS: {
    label: "SUSPICIOUS",
    tintBg: "bg-[#FFFBEB]",
    borderColor: "border-[#A65A00]",
    accentText: "text-[#A65A00]",
    solidBg: "bg-[#A65A00]",
  },
  LOOKS_SAFE: {
    label: "NO SCAM SIGNS",
    tintBg: "bg-[#F0FDF4]",
    borderColor: "border-[#1B6E3C]",
    accentText: "text-[#1B6E3C]",
    solidBg: "bg-[#1B6E3C]",
  },
};

export const SCAM_GUIDES: ScamGuide[] = [
  {
    id: "digital-arrest",
    title: "Digital arrest",
    howItStarts:
      "A caller says they are from police, CBI, ED, NCB, or a court.",
    whatTheySay:
      "“You are under digital arrest. Stay on video. Do not tell anyone.”",
    theTrick: "They scare you and keep you alone on the call.",
    whatToDo:
      "Hang up. Real police do not arrest people by video call. Call 1930.",
  },
  {
    id: "bank-kyc",
    title: "Bank KYC scam",
    howItStarts:
      "An SMS or WhatsApp message says your bank account will be blocked.",
    whatTheySay: "“Your KYC has expired. Click this link to update it.”",
    theTrick:
      "The link opens a fake bank page and steals your details.",
    whatToDo:
      "Do not click. Open the bank’s official app or visit the branch.",
  },
  {
    id: "courier-customs",
    title: "Courier or customs scam",
    howItStarts:
      "Someone says a parcel in your name has drugs or a passport.",
    whatTheySay: "“Pay customs fee now or you will be arrested.”",
    theTrick: "They pass the call to a fake police officer.",
    whatToDo: "Hang up. Do not pay. Call 1930.",
  },
  {
    id: "job-investment",
    title: "Job or investment scam",
    howItStarts: "You see an ad or get a message promising easy money.",
    whatTheySay:
      "“Earn Rs 5,000 daily. Guaranteed return. Pay a small fee first.”",
    theTrick: "They ask for money first, then disappear or ask for more.",
    whatToDo: "Do not pay. Real jobs do not ask for a joining fee.",
  },
  {
    id: "cloned-voice",
    title: "Cloned-voice call",
    howItStarts: "A call or voice note sounds like a family member.",
    whatTheySay: "“Papa, I am in trouble. Send money now. Do not call anyone.”",
    theTrick:
      "AI can copy a person’s voice. The caller may not be your relative.",
    whatToDo:
      "Hang up. Call the person on their saved number. Ask for your family safe word.",
  },
  {
    id: "fake-website",
    title: "Fake website or ad",
    howItStarts:
      "You see a website or ad offering a prize, refund, or cheap product.",
    whatTheySay: "“You won! Pay a small delivery fee to claim it.”",
    theTrick: "The website takes your money or card details.",
    whatToDo:
      "Do not open unknown links. Check the official app or website yourself.",
  },
];

export const QUIZ_SCENARIOS: QuizScenario[] = [
  {
    id: "q1",
    prompt:
      "A caller says: “I am from CBI. You are under digital arrest. Stay on video.”",
    answer: "SCAM",
    feedback:
      "Digital arrest is not real. Police do not arrest people by video call.",
  },
  {
    id: "q2",
    prompt: "An SMS says: “Your bank KYC expired. Click this link now.”",
    answer: "SCAM",
    feedback:
      "Do not click. Update KYC only in the bank’s official app or at the branch.",
  },
  {
    id: "q3",
    prompt: "Your bank sends an alert: “Rs 500 debited from your account.”",
    answer: "SAFE",
    feedback:
      "This can be a normal bank alert. If you did not make the payment, call the number on your card.",
  },
  {
    id: "q4",
    prompt:
      "Someone says: “Pay Rs 5,000 customs fee or your parcel will be seized.”",
    answer: "SCAM",
    feedback: "This is a common courier and customs scam. Do not pay.",
  },
  {
    id: "q5",
    prompt: "A voice like your son says: “Send money now. Do not tell Mom.”",
    answer: "SCAM",
    feedback:
      "Hang up. Call your son on his saved number and ask for your family safe word.",
  },
];

export const RISKY_TLDS = [
  ".xyz",
  ".top",
  ".click",
  ".info",
  ".online",
  ".site",
  ".shop",
  ".live",
  ".icu",
  ".buzz",
];

export const URL_SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "cutt.ly",
  "rb.gy",
  "t.co",
  "is.gd",
  "goo.gl",
];

export const SUSPICIOUS_URL_KEYWORDS = [
  "login",
  "signin",
  "kyc",
  "verify",
  "update",
  "password",
  "reset",
  "refund",
  "reward",
  "winner",
  "prize",
];

export const LOOKALIKE_BRANDS = [
  { keyword: "hdfc", officialHosts: ["hdfcbank.com"] },
  { keyword: "sbi", officialHosts: ["sbi.co.in", "onlinesbi.sbi"] },
  { keyword: "icici", officialHosts: ["icicibank.com"] },
  { keyword: "axis", officialHosts: ["axisbank.com"] },
  { keyword: "kotak", officialHosts: ["kotak.com"] },
  { keyword: "paytm", officialHosts: ["paytm.com"] },
  { keyword: "phonepe", officialHosts: ["phonepe.com"] },
  { keyword: "gpay", officialHosts: ["pay.google.com"] },
  { keyword: "uidai", officialHosts: ["uidai.gov.in"] },
  { keyword: "aadhaar", officialHosts: ["uidai.gov.in"] },
  { keyword: "rbi", officialHosts: ["rbi.org.in"] },
  { keyword: "epfo", officialHosts: ["epfindia.gov.in"] },
  { keyword: "indiapost", officialHosts: ["indiapost.gov.in"] },
  { keyword: "irctc", officialHosts: ["irctc.co.in"] },
];

export const GEMINI_SYSTEM_INSTRUCTION =
  "You are Scam Check, a calm assistant for non-tech-savvy people in India who may be scared right now. Analyse the call script, message, link or screenshot. Facts you must rely on: Digital arrest does not exist in Indian law; police, CBI, ED, NCB, courts and RBI never arrest or interrogate anyone over a phone or video call. No genuine bank, police or government officer asks for OTP, PIN, CVV, passwords, or money to verify, clear, or move to a safe account. Genuine KYC updates happen at the branch or in the bank's official app, never through a link in an SMS or WhatsApp message. Courier and customs scams claim a parcel with drugs or a passport is in your name and then hand you to fake police. Job and investment scams promise easy daily earnings or guaranteed returns and ask for a deposit first. A call from a relative in trouble asking for urgent money may be a cloned voice: hang up and call them back on the saved number. India's cybercrime helpline is 1930 and the portal is cybercrime.gov.in. Write at Class 6 reading level in short sentences. If the person already shared an OTP or sent money, put calling 1930 and the bank first. If unsure, answer SUSPICIOUS, never LOOKS_SAFE. Never invent facts, phone numbers or links.";

export const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      enum: ["SCAM", "SUSPICIOUS", "LOOKS_SAFE"],
    },
    risk_score: {
      type: Type.INTEGER,
    },
    scam_type: {
      type: Type.STRING,
    },
    headline: {
      type: Type.STRING,
    },
    why: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    do_now: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    tactics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: { type: Type.STRING },
          tactic: {
            type: Type.STRING,
            enum: [
              "Fake authority",
              "Urgency",
              "Secrecy",
              "Fear",
              "Money demand",
              "Greed",
            ],
          },
        },
        required: ["phrase", "tactic"],
      },
    },
    family_message: {
      type: Type.STRING,
    },
    already_paid_or_shared: {
      type: Type.BOOLEAN,
    },
  },
  required: [
    "verdict",
    "risk_score",
    "scam_type",
    "headline",
    "why",
    "do_now",
    "tactics",
    "family_message",
    "already_paid_or_shared",
  ],
};
