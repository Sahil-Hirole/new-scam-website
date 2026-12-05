export type Verdict = "SCAM" | "SUSPICIOUS" | "LOOKS_SAFE";

export type Tactic =
  | "Fake authority"
  | "Urgency"
  | "Secrecy"
  | "Fear"
  | "Money demand"
  | "Greed";

export interface TacticMatch {
  phrase: string;
  tactic: Tactic;
}

export interface CheckResult {
  verdict: Verdict;
  risk_score: number;
  scam_type: string;
  headline: string;
  why: string[];
  do_now: string[];
  tactics: TacticMatch[];
  family_message: string;
  already_paid_or_shared: boolean;
  source: "gemini" | "rules";
}

export interface HistoryItem {
  id: string;
  text: string;
  verdict: Verdict;
  risk_score: number;
  scam_type: string;
  date: string;
}

export type Screen =
  | "home"
  | "check"
  | "live"
  | "emergency"
  | "real-company"
  | "evidence"
  | "learn"
  | "history"
  | "family";

export type TextSize = "A" | "A+" | "A++";

export interface SampleMessage {
  id: string;
  label: string;
  text: string;
  link?: string;
}

export interface LiveQuestion {
  id: string;
  question: string;
  weight: number;
}

export interface ScamGuide {
  id: string;
  title: string;
  howItStarts: string;
  whatTheySay: string;
  theTrick: string;
  whatToDo: string;
}

export interface QuizScenario {
  id: string;
  prompt: string;
  answer: "SCAM" | "SAFE";
  feedback: string;
}

export interface ComplaintAnswers {
  whatHappened: string;
  whenHappened: string;
  amountSent: string;
  howContacted: string;
  transactionId: string;
}

export interface TrustedPerson {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

export interface EvidenceNote {
  dateTime: string;
  callerNumber: string;
  messageOrLink: string;
  whatClaimed: string;
  amount: string;
  transactionId: string;
  bankOrUpiApp: string;
  whatIDid: string;
  updatedAt?: string;
}

export interface RecoveryStep {
  id: string;
  number: number;
  title: string;
  explanation: string;
  script?: string;
  telNumber?: string;
  portalUrl?: string;
  portalLabel?: string;
  opensEvidence?: boolean;
}

export interface CompanyChoice {
  id: string;
  label: string;
  description: string;
}

