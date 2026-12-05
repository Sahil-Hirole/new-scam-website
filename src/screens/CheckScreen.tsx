import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ClipboardEvent, FormEvent } from "react";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Camera,
  Check,
  Clock,
  EyeOff,
  FileText,
  IndianRupee,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Package,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Video,
} from "lucide-react";
import { CallCoachPanel } from "../components/CallCoachPanel";
import {
  PhoneIcon,
  ShieldXIcon,
  SpeakerIcon,
  StopSquareIcon,
} from "../components/Icons";
import { ResultCard } from "../components/ResultCard";
import {
  CHECK_SCREEN_COPY,
  HELPLINE_NUMBER,
  LIVE_CALL_COPY,
  MAX_SCREENSHOT_BYTES,
  SAMPLE_MESSAGES,
} from "../constants";
import { analyzePossibleScam } from "../lib/gemini";
import { analyzeUrlSignals, maskSensitiveData } from "../lib/rules";
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakIndianEnglish,
  stopSpeaking,
} from "../lib/speech";
import { loadPrimaryTrustedPerson, sanitizeTelHref } from "../lib/trustedContact";
import type { CheckResult, Screen } from "../types";

interface CheckScreenProps {
  onCheckCompleted: (
    rawText: string,
    linkText: string,
    result: CheckResult
  ) => void;
  onNavigate?: (screen: Screen) => void;
  showHeroAndUrgentActions?: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface WarningSignOption {
  id: string;
  label: string;
  weight: number;
  phraseToAppend: string;
  icon:
    | "arrest"
    | "video"
    | "secret"
    | "money"
    | "otp"
    | "deadline"
    | "app"
    | "parcel";
}

const WARNING_SIGNS: WarningSignOption[] = [
  {
    id: "arrest",
    label: "They say I am under arrest or a case is filed",
    weight: 30,
    phraseToAppend: "They say I am under digital arrest and a case is filed.",
    icon: "arrest",
  },
  {
    id: "video",
    label: "They told me to stay on the video call",
    weight: 20,
    phraseToAppend: "They told me to stay on the video call.",
    icon: "video",
  },
  {
    id: "secret",
    label: "They told me not to tell anyone",
    weight: 25,
    phraseToAppend: "They told me do not tell anyone.",
    icon: "secret",
  },
  {
    id: "safe-account",
    label: "They asked me to send money to ‘verify’ or ‘clear’ my name",
    weight: 45,
    phraseToAppend:
      "They asked me to transfer money to a safe account to clear my name.",
    icon: "money",
  },
  {
    id: "otp",
    label: "They asked for my Aadhaar, OTP, PIN or bank details",
    weight: 40,
    phraseToAppend: "They asked me to share OTP, PIN, or bank details.",
    icon: "otp",
  },
  {
    id: "app",
    label: "They want me to install an app or share my screen",
    weight: 35,
    phraseToAppend: "They want me to install an app and share my screen.",
    icon: "app",
  },
  {
    id: "deadline",
    label: "They gave me a deadline",
    weight: 15,
    phraseToAppend: "They gave me an urgent deadline to pay today.",
    icon: "deadline",
  },
  {
    id: "parcel",
    label: "They say a parcel or account has a problem",
    weight: 30,
    phraseToAppend:
      "They say a parcel with drugs or my bank account has a problem.",
    icon: "parcel",
  },
];

function WarningIcon({ kind }: { kind: WarningSignOption["icon"] }) {
  switch (kind) {
    case "arrest":
      return <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "video":
      return <Video className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "secret":
      return <EyeOff className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "money":
      return <IndianRupee className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "otp":
      return <KeyRound className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "deadline":
      return <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "app":
      return <Smartphone className="w-5 h-5 shrink-0" aria-hidden="true" />;
    case "parcel":
      return <Package className="w-5 h-5 shrink-0" aria-hidden="true" />;
  }
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = dataUrl.indexOf(",");
      if (commaIndex === -1) {
        reject(new Error("Could not read image"));
        return;
      }
      resolve({
        base64: dataUrl.slice(commaIndex + 1),
        mimeType: file.type || "image/png",
      });
    };
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

export function CheckScreen({
  onCheckCompleted,
  onNavigate,
  showHeroAndUrgentActions = false,
}: CheckScreenProps) {
  const [messageText, setMessageText] = useState("");
  const [linkText, setLinkText] = useState("");
  const [selectedSigns, setSelectedSigns] = useState<string[]>([]);
  const [dismissedChecklistAlert, setDismissedChecklistAlert] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imagePreviewError, setImagePreviewError] = useState<string | null>(null);

  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [isAlertSpeaking, setIsAlertSpeaking] = useState(false);
  const [alertSpeechNotice, setAlertSpeechNotice] = useState<string | null>(
    null
  );

  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [checkedOriginalText, setCheckedOriginalText] = useState("");
  const [checkedLinkText, setCheckedLinkText] = useState("");
  const [checkedImageName, setCheckedImageName] = useState("");
  const [didMaskNotice, setDidMaskNotice] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const liveSensitivePreview = maskSensitiveData(messageText).didMask;
  const liveLinkPreview = useMemo(() => {
    if (!linkText.trim()) return null;
    return analyzeUrlSignals("", linkText.trim());
  }, [linkText]);

  const tappedRiskScore = useMemo(() => {
    const sum = WARNING_SIGNS.filter((s) =>
      selectedSigns.includes(s.id)
    ).reduce((acc, s) => acc + s.weight, 0);
    return Math.min(100, sum);
  }, [selectedSigns]);

  const showFullScreenChecklistAlert =
    !dismissedChecklistAlert &&
    (selectedSigns.length >= 3 || tappedRiskScore >= 70);

  const hasAnyInput = Boolean(
    messageText.trim() ||
      linkText.trim() ||
      imageFile ||
      selectedSigns.length > 0
  );

  function toggleSign(id: string) {
    setSelectedSigns((prev) => {
      const exists = prev.includes(id);
      const next = exists
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      if (!exists) {
        setDismissedChecklistAlert(false);
      }
      return next;
    });
  }

  function handleReadAlertAloud() {
    if (!isSpeechSynthesisSupported()) {
      setAlertSpeechNotice(
        "Read aloud is not available on this phone. Please follow the 4 steps above."
      );
      return;
    }
    setAlertSpeechNotice(null);
    const ok = speakIndianEnglish(
      LIVE_CALL_COPY.alertReadAloudText,
      () => setIsAlertSpeaking(true),
      () => setIsAlertSpeaking(false),
      () => {
        setIsAlertSpeaking(false);
        setAlertSpeechNotice(
          "Could not play voice on this phone. Please follow the 4 steps above."
        );
      }
    );
    if (!ok) {
      setAlertSpeechNotice(
        "Read aloud is not available on this phone. Please follow the 4 steps above."
      );
    }
  }

  function handleToggleVoice() {
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setSpeechNotice(CHECK_SCREEN_COPY.speechUnsupported);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setSpeechNotice(CHECK_SCREEN_COPY.speechUnsupported);
      return;
    }

    try {
      setSpeechNotice(null);
      const recognition = new SpeechCtor();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        if (transcript) {
          setMessageText((prev) =>
            prev.trim() ? `${prev.trim()} ${transcript}` : transcript
          );
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setSpeechNotice(CHECK_SCREEN_COPY.speechError);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechNotice(CHECK_SCREEN_COPY.speechError);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setImagePreviewError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImagePreviewError("Please choose a photo or screenshot image.");
      return;
    }
    if (file.size > MAX_SCREENSHOT_BYTES) {
      setImagePreviewError(
        "That image is too large. Please choose one under 4 MB."
      );
      return;
    }
    setImageFile(file);
  }

  function handlePasteImage(e: ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          if (file.size > MAX_SCREENSHOT_BYTES) {
            setImagePreviewError(
              "That image is too large. Please choose one under 4 MB."
            );
            break;
          }
          setImagePreviewError(null);
          setImageFile(file);
          break;
        }
      }
    }
  }

  function handleRemoveImage() {
    setImageFile(null);
    setImagePreviewError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleClearAll() {
    setMessageText("");
    setLinkText("");
    setSelectedSigns([]);
    setDismissedChecklistAlert(false);
    setSpeechNotice(null);
    handleRemoveImage();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!hasAnyInput || isChecking) return;

    setIsChecking(true);
    setResult(null);

    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    const fileName = imageFile?.name ?? "";

    if (imageFile) {
      try {
        const encoded = await fileToBase64(imageFile);
        imageBase64 = encoded.base64;
        imageMimeType = encoded.mimeType;
      } catch {
        setImagePreviewError(
          "We could not read that image. Checking the text and link instead."
        );
      }
    }

    const selectedPhrases = WARNING_SIGNS.filter((w) =>
      selectedSigns.includes(w.id)
    )
      .map((w) => w.phraseToAppend)
      .join(" ");

    const combinedText = [messageText.trim(), selectedPhrases]
      .filter(Boolean)
      .join("\n");

    const analysis = await analyzePossibleScam({
      text: combinedText,
      link: linkText,
      imageBase64,
      imageMimeType,
    });

    handleRemoveImage();

    setCheckedOriginalText(analysis.maskedText);
    setCheckedLinkText(linkText.trim());
    setCheckedImageName(fileName);
    setDidMaskNotice(analysis.didMask);
    setResult(analysis.result);
    setIsChecking(false);

    onCheckCompleted(analysis.maskedText, linkText.trim(), analysis.result);
  }

  function handleReset() {
    setResult(null);
    handleClearAll();
    setDidMaskNotice(false);
    setCheckedOriginalText("");
    setCheckedLinkText("");
    setCheckedImageName("");
  }

  if (result) {
    return (
      <ResultCard
        result={result}
        originalText={checkedOriginalText}
        checkedLink={checkedLinkText}
        checkedImageName={checkedImageName}
        didMaskSensitive={didMaskNotice}
        onCheckAnother={handleReset}
        onOpenRecovery={onNavigate ? () => onNavigate("emergency") : undefined}
        onManageTrusted={onNavigate ? () => onNavigate("family") : undefined}
      />
    );
  }

  if (showFullScreenChecklistAlert) {
    const trusted = loadPrimaryTrustedPerson();
    const trustedTel = trusted ? sanitizeTelHref(trusted.phone) : "";

    return (
      <section
        role="alert"
        aria-live="assertive"
        className="rounded-2xl bg-[#C0261C] text-white p-6 space-y-6 border-2 border-[#0F1F2E]"
      >
        <div className="space-y-3">
          <ShieldXIcon className="w-16 h-16 text-white" />
          <h1 className="text-[48px] sm:text-[60px] font-bold leading-none tracking-tight">
            {LIVE_CALL_COPY.alertTitle}
          </h1>
          <p className="text-[26px] font-bold leading-tight">
            {LIVE_CALL_COPY.alertSubtitle}
          </p>
        </div>

        <ol className="space-y-3">
          {LIVE_CALL_COPY.alertSteps.map((step, i) => (
            <li
              key={i}
              className="rounded-xl bg-black/25 px-4 py-3.5 flex items-center gap-3 text-[1.2rem] font-bold"
            >
              <span className="shrink-0 w-9 h-9 rounded-full bg-white text-[#C0261C] flex items-center justify-center tabular-nums">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="space-y-3 pt-1">
          <a
            href={`tel:${HELPLINE_NUMBER}`}
            className="w-full min-h-[64px] px-6 py-4 rounded-xl bg-white hover:bg-[#F4F7F9] text-[#C0261C] text-[1.25rem] font-bold flex items-center justify-center gap-3 animate-alert-ring transition-colors"
          >
            <PhoneIcon className="w-7 h-7 shrink-0" />
            <span>{LIVE_CALL_COPY.call1930Label}</span>
          </a>

          {trusted && trustedTel && (
            <a
              href={trustedTel}
              className="w-full min-h-[56px] px-5 py-3 rounded-xl bg-[#0B2545] hover:bg-[#133866] text-white border-2 border-white font-bold flex items-center justify-center gap-2.5 transition-colors"
            >
              <PhoneIcon className="w-6 h-6 shrink-0" />
              <span>
                Call {trusted.name.trim() || "trusted family member"}
              </span>
            </a>
          )}

          <CallCoachPanel variant="on-red" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleReadAlertAloud}
              className="min-h-[56px] px-5 py-3 rounded-xl bg-black/25 hover:bg-black/40 text-white border-2 border-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
            >
              <SpeakerIcon className="w-6 h-6 shrink-0" />
              <span>{LIVE_CALL_COPY.readAloudLabel}</span>
            </button>

            {isAlertSpeaking ? (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsAlertSpeaking(false);
                }}
                className="min-h-[56px] px-5 py-3 rounded-xl bg-white text-[#0F1F2E] font-bold flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <StopSquareIcon className="w-5 h-5 shrink-0" />
                <span>Stop reading</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsAlertSpeaking(false);
                  setDismissedChecklistAlert(true);
                }}
                className="min-h-[56px] px-5 py-3 rounded-xl bg-black/25 hover:bg-black/40 text-white border-2 border-white font-bold cursor-pointer transition-colors"
              >
                Tell us more
              </button>
            )}
          </div>

          {alertSpeechNotice && (
            <p className="rounded-xl bg-white text-[#0F1F2E] px-4 py-3 font-bold">
              {alertSpeechNotice}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            setIsAlertSpeaking(false);
            handleClearAll();
          }}
          className="w-full min-h-[52px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-black/20 text-white border-2 border-white/70 font-bold cursor-pointer"
        >
          Clear signs and go back
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="rounded-2xl border border-[#D8E1EA] bg-gradient-to-br from-white via-[#F8FAFC] to-[#EEF6FF] p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight text-[#0F1F2E] leading-tight">
              Is this a scam?
            </h1>
            <p className="text-[#334155] leading-relaxed">
              Check a call, message or link. It’s free and private.
            </p>
          </div>
          <div
            aria-hidden="true"
            className="hidden sm:flex w-14 h-14 rounded-2xl bg-[#0B2545] text-white items-center justify-center shrink-0"
          >
            <ShieldCheck className="w-8 h-8" />
          </div>
        </div>

        {/* Warm reassurance strip */}
        <div className="rounded-xl bg-[#FEF9E7] border border-[#F3D078] px-4 py-3 flex items-start gap-3 text-[#5C3D00]">
          <ShieldAlert
            className="w-6 h-6 shrink-0 mt-0.5 text-[#A65A00]"
            aria-hidden="true"
          />
          <p className="font-bold leading-snug text-[0.95rem]">
            If someone is on the line with you right now: HANG UP. Real police
            never arrest anyone over a video call.
          </p>
        </div>

        {/* Clear Home Menu */}
        {showHeroAndUrgentActions && onNavigate && (
          <nav aria-label="Home quick menu" className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  const prefersReduced = window.matchMedia?.(
                    "(prefers-reduced-motion: reduce)"
                  ).matches;
                  textareaRef.current?.scrollIntoView({
                    behavior: prefersReduced ? "auto" : "smooth",
                    block: "center",
                  });
                  textareaRef.current?.focus();
                }}
                className="min-h-[64px] px-4 py-3 rounded-xl bg-white hover:bg-[#EFF6FF] text-[#0F1F2E] border-2 border-[#0B4F9E] font-bold flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-lg bg-[#DBEAFE] text-[#0B4F9E] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="leading-snug">Check a call or message</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("emergency")}
                className="min-h-[64px] px-4 py-3 rounded-xl bg-[#C0261C] hover:bg-[#991B1B] text-white font-bold flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-lg bg-white/15 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="leading-snug">
                  I already sent money or shared an OTP
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("live")}
                className="min-h-[64px] px-4 py-3 rounded-xl bg-[#0B2545] hover:bg-[#133866] text-white font-bold flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="leading-snug">I’m on a call right now</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("real-company")}
                className="min-h-[64px] px-4 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-lg bg-[#F4F7F9] text-[#0B2545] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="leading-snug">Call the real company</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("evidence")}
                className="min-h-[64px] px-4 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-lg bg-[#F4F7F9] text-[#0B2545] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="leading-snug">Save scam details</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("learn")}
                className="min-h-[64px] px-4 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1F2E] border border-[#CBD5E1] font-bold flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-lg bg-[#F4F7F9] text-[#0B6E4F] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="leading-snug">Learn</span>
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* Two-Column Checker + Warning Signs Checklist */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left column: Input Card */}
        <div className="lg:col-span-7 rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="scam-message-input"
              className="font-bold text-[#0F1F2E]"
            >
              What is the caller saying? Type or paste it here.
            </label>
            {hasAnyInput && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[44px] px-3 rounded-xl text-[0.85rem] font-bold text-[#334155] hover:bg-[#F4F7F9] flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <textarea
            ref={textareaRef}
            id="scam-message-input"
            rows={5}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onPaste={handlePasteImage}
            placeholder="Example: They said I am under arrest and must pay money to clear my name."
            className="w-full rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] p-4 text-[#0F1F2E] leading-relaxed resize-y"
          />

          {liveSensitivePreview && (
            <div
              role="status"
              className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#0F1F2E] font-bold text-[0.9rem]"
            >
              {CHECK_SCREEN_COPY.sensitiveMaskedNotice}
            </div>
          )}

          {/* Speak instead & Add screenshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`min-h-[52px] px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
                isListening
                  ? "bg-[#C0261C] border-[#C0261C] text-white"
                  : "bg-[#F8FAFC] border-[#D8E1EA] text-[#0F1F2E] hover:bg-[#EFF6FF]"
              }`}
            >
              {isListening ? (
                <MicOff className="w-5 h-5 shrink-0" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5 text-[#0B4F9E] shrink-0" aria-hidden="true" />
              )}
              <span>
                {isListening
                  ? CHECK_SCREEN_COPY.listeningLabel
                  : CHECK_SCREEN_COPY.speakButton}
              </span>
            </button>

            <label className="min-h-[52px] px-4 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F1F2E] border border-[#D8E1EA] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Camera className="w-5 h-5 text-[#0B4F9E] shrink-0" aria-hidden="true" />
              <span>{CHECK_SCREEN_COPY.screenshotButton}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
                aria-label={CHECK_SCREEN_COPY.screenshotButton}
              />
            </label>
          </div>

          {speechNotice && (
            <p
              role="status"
              className="rounded-xl border border-[#D8E1EA] bg-[#F8FAFC] px-4 py-3 text-[#0F1F2E] text-[0.9rem]"
            >
              {speechNotice}
            </p>
          )}

          {imageFile && (
            <div className="rounded-xl border border-[#0B4F9E] bg-[#EFF6FF] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-bold text-[#0F1F2E] text-[0.9rem] break-all">
                  Screenshot added: {imageFile.name}
                </span>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white border border-[#C0261C] text-[#C0261C] font-bold text-[0.85rem] cursor-pointer"
                >
                  Remove
                </button>
              </div>
              {imagePreviewUrl && (
                <div className="space-y-1.5">
                  <img
                    src={imagePreviewUrl}
                    alt="Selected screenshot preview"
                    className="max-h-40 rounded-lg border border-[#CBD5E1] object-contain bg-white"
                  />
                  <p className="text-[0.8rem] text-[#334155]">
                    Shown only while checking. Never saved on your phone or server.
                  </p>
                </div>
              )}
            </div>
          )}

          {imagePreviewError && (
            <p
              role="status"
              className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#0F1F2E] font-bold text-[0.9rem]"
            >
              {imagePreviewError}
            </p>
          )}

          {/* Check a link */}
          <div className="space-y-2 pt-1">
            <label
              htmlFor="scam-link-input"
              className="flex items-center gap-2 font-bold text-[#0F1F2E] text-[0.95rem]"
            >
              <Link2 className="w-4 h-4 text-[#0B4F9E] shrink-0" aria-hidden="true" />
              <span>{CHECK_SCREEN_COPY.linkLabel}</span>
            </label>
            <input
              id="scam-link-input"
              type="text"
              inputMode="url"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder={CHECK_SCREEN_COPY.linkPlaceholder}
              className="w-full min-h-[52px] rounded-xl border border-[#D8E1EA] focus:border-[#0B4F9E] bg-[#F8FAFC] px-4 py-2.5 text-[#0F1F2E]"
            />
            <p className="text-[0.8rem] text-[#334155]">
              {CHECK_SCREEN_COPY.linkSafeNote1}{" "}
              <span className="font-bold">{CHECK_SCREEN_COPY.linkSafeNote2}</span>
            </p>

            {liveLinkPreview && liveLinkPreview.reasons.length > 0 && (
              <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2.5 text-[0.85rem] text-[#0F1F2E] space-y-1">
                <p className="font-bold">Link warning signs spotted:</p>
                <ul className="list-disc pl-5 space-y-0.5">
                  {liveLinkPreview.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Try an example chips */}
          <div className="space-y-2">
            <p className="text-[0.85rem] font-bold text-[#334155]">
              Try an example
            </p>
            <div className="flex flex-wrap gap-2.5">
              {SAMPLE_MESSAGES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setMessageText(sample.text);
                    if (sample.link) setLinkText(sample.link);
                  }}
                  className="min-h-[52px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F1F2E] border border-[#D8E1EA] text-[0.85rem] font-bold cursor-pointer transition-colors text-left"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Loading banner */}
          <div aria-live="polite">
            {isChecking && (
              <div className="rounded-xl border border-[#0B4F9E] bg-[#EFF6FF] p-4 flex items-center gap-3 text-[#0B2545] font-bold">
                <Loader2 className="w-6 h-6 animate-spin shrink-0" aria-hidden="true" />
                <span>{CHECK_SCREEN_COPY.loadingText}</span>
              </div>
            )}
          </div>

          {/* Primary Check Now button */}
          <button
            type="submit"
            disabled={!hasAnyInput || isChecking}
            className="w-full min-h-[60px] px-6 py-3.5 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] disabled:bg-[#CBD5E1] disabled:text-[#475569] disabled:cursor-not-allowed text-white text-[1.1rem] font-bold cursor-pointer transition-colors"
          >
            {isChecking ? CHECK_SCREEN_COPY.loadingText : "Check Now"}
          </button>

          {/* Privacy & Learn link */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[0.8rem] text-[#334155]">
            <span className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Your messages stay on your phone, except for the check itself.</span>
            </span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("learn")}
                className="font-bold text-[#0F1F2E] underline underline-offset-4 cursor-pointer min-h-[44px]"
              >
                Learn the common scams
              </button>
            )}
          </div>
        </div>

        {/* Right column: Tappable Warning Signs Checklist */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-bold text-[#0F1F2E]">
              Or tap any warning signs you see
            </h2>
            {selectedSigns.length > 0 && (
              <span className="text-[0.85rem] font-bold text-[#0B4F9E] tabular-nums">
                {selectedSigns.length} tapped
              </span>
            )}
          </div>

          <div className="space-y-3">
            {WARNING_SIGNS.map((sign) => {
              const selected = selectedSigns.includes(sign.id);
              return (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() => toggleSign(sign.id)}
                  aria-pressed={selected}
                  className={`w-full min-h-[60px] p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    selected
                      ? "bg-[#EFF6FF] border-[#1D4ED8] text-[#0F1F2E]"
                      : "bg-white border-[#D8E1EA] text-[#0F1F2E] hover:border-[#94A3B8]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        selected
                          ? "bg-[#DBEAFE] text-[#1D4ED8]"
                          : "bg-[#F4F7F9] text-[#334155]"
                      }`}
                    >
                      <WarningIcon kind={sign.icon} />
                    </span>
                    <span className="font-bold text-[0.95rem] leading-snug">
                      {sign.label}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected
                        ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                        : "bg-white border-[#CBD5E1]"
                    }`}
                  >
                    {selected && <Check className="w-4 h-4 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedSigns.length > 0 && (
            <div
              aria-live="polite"
              className="rounded-2xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 font-bold text-[#0F1F2E]">
                <span>Warning signs spotted</span>
                <span className="tabular-nums">{tappedRiskScore} / 100</span>
              </div>
              <p className="text-[0.85rem] text-[#0F1F2E]">
                Tap <strong>Check Now</strong> to get your full step-by-step
                result, or tick 3 signs if you are on a call right now.
              </p>
            </div>
          )}

          <div className="pt-1">
            <CallCoachPanel />
          </div>
        </div>
      </form>
    </div>
  );
}
