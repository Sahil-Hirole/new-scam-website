import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ClipboardEvent, FormEvent } from "react";
import { CallCoachPanel } from "../components/CallCoachPanel";
import {
  ArrowRightIcon,
  BookOpenIcon,
  BuildingIcon,
  CameraIcon,
  CheckIcon,
  CircleAlertIcon,
  ClockIcon,
  EyeOffIcon,
  FileTextIcon,
  KeyIcon,
  LinkIcon,
  LockIcon,
  MicIcon,
  MicOffIcon,
  PackageIcon,
  PhoneIcon,
  RupeeIcon,
  ShieldExclamationIcon,
  ShieldIcon,
  SmartphoneIcon,
  SpeakerIcon,
  SpinnerIcon,
  StopSquareIcon,
  UndoIcon,
  VideoIcon,
  WarningTriangleIcon,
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
      return <ShieldExclamationIcon className="w-6 h-6 shrink-0" />;
    case "video":
      return <VideoIcon className="w-6 h-6 shrink-0" />;
    case "secret":
      return <EyeOffIcon className="w-6 h-6 shrink-0" />;
    case "money":
      return <RupeeIcon className="w-6 h-6 shrink-0" />;
    case "otp":
      return <KeyIcon className="w-6 h-6 shrink-0" />;
    case "deadline":
      return <ClockIcon className="w-6 h-6 shrink-0" />;
    case "app":
      return <SmartphoneIcon className="w-6 h-6 shrink-0" />;
    case "parcel":
      return <PackageIcon className="w-6 h-6 shrink-0" />;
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
        className="fs-live-alert p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-4">
          <span
            className="w-16 h-16 rounded-[16px] bg-white flex items-center justify-center"
            style={{ color: "var(--red)" }}
          >
            <ShieldExclamationIcon className="w-9 h-9" />
          </span>
          <h1 className="text-[48px] sm:text-[60px] font-extrabold leading-none tracking-tight">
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
              className="rounded-[14px] px-4 py-3.5 flex items-center gap-3.5 text-[1.2rem] font-bold"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.12)" }}
            >
              <span
                className="shrink-0 w-9 h-9 rounded-full bg-white flex items-center justify-center font-extrabold tabular-nums"
                style={{ color: "var(--red)" }}
              >
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="space-y-3 pt-1">
          <a
            href={`tel:${HELPLINE_NUMBER}`}
            className="w-full min-h-[64px] px-6 py-4 rounded-[14px] bg-white text-[1.25rem] font-extrabold flex items-center justify-center gap-3 animate-alert-ring transition-colors"
            style={{ color: "var(--red)" }}
          >
            <PhoneIcon className="w-7 h-7 shrink-0" />
            <span>{LIVE_CALL_COPY.call1930Label}</span>
          </a>

          {trusted && trustedTel && (
            <a
              href={trustedTel}
              className="w-full min-h-[56px] px-5 py-3 rounded-[14px] text-white border-[1.5px] border-white font-bold flex items-center justify-center gap-2.5 transition-colors"
              style={{ backgroundColor: "var(--navy)" }}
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
              className="min-h-[56px] px-5 py-3 rounded-[14px] text-white border-[1.5px] border-white font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.14)" }}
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
                className="min-h-[56px] px-5 py-3 rounded-[14px] bg-white font-bold flex items-center justify-center gap-2.5 cursor-pointer"
                style={{ color: "var(--ink)" }}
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
                className="min-h-[56px] px-5 py-3 rounded-[14px] text-white border-[1.5px] border-white font-bold cursor-pointer transition-colors"
                style={{ backgroundColor: "rgba(255, 255, 255, 0.14)" }}
              >
                Tell us more
              </button>
            )}
          </div>

          {alertSpeechNotice && (
            <p
              className="rounded-[14px] bg-white px-4 py-3 font-bold"
              style={{ color: "var(--ink)" }}
            >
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
          className="w-full min-h-[52px] px-4 py-2.5 rounded-[14px] bg-transparent text-white border-[1.5px] border-white/80 font-bold cursor-pointer"
        >
          Clear signs and go back
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hero with subtle top-right pale-blue glow behind the page title only */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-12 -right-8 w-64 h-64 sm:w-80 sm:h-80 rounded-full blur-3xl opacity-60 -z-10"
          style={{ backgroundColor: "#DCE8FF" }}
        />

        <div className="space-y-3">
          <h1
            className="text-[40px] sm:text-[52px] font-extrabold tracking-tight leading-[1.08]"
            style={{ color: "var(--ink)" }}
          >
            Is this a scam?
          </h1>
          <p className="leading-relaxed" style={{ color: "var(--ink-2)" }}>
            Check a call, message or link. It’s free and private.
          </p>

          {/* Three small trust badges with icons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border text-[0.82rem] font-bold"
              style={{ borderColor: "var(--line)", color: "var(--ink)" }}
            >
              <CheckIcon
                className="w-4 h-4 shrink-0"
                style={{ color: "var(--green)" }}
              />
              <span>Free</span>
            </span>

            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border text-[0.82rem] font-bold"
              style={{ borderColor: "var(--line)", color: "var(--ink)" }}
            >
              <LockIcon
                className="w-4 h-4 shrink-0"
                style={{ color: "var(--navy)" }}
              />
              <span>Private</span>
            </span>

            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border text-[0.82rem] font-bold"
              style={{ borderColor: "var(--line)", color: "var(--ink)" }}
            >
              <SmartphoneIcon
                className="w-4 h-4 shrink-0"
                style={{ color: "var(--navy)" }}
              />
              <span>Works on any phone</span>
            </span>
          </div>
        </div>
      </div>

      {/* Full-width Yellow Warning Banner */}
      <div className="fs-warning-banner px-5 py-4 flex items-start gap-3.5">
        <CircleAlertIcon
          className="w-6 h-6 shrink-0 mt-0.5"
          style={{ color: "var(--yellow-ink)" }}
        />
        <p className="font-bold leading-snug">
          If someone is on the line with you right now: HANG UP. Real police
          never arrest anyone over a video call.
        </p>
      </div>

      {/* Home Action Cards */}
      {showHeroAndUrgentActions && onNavigate && (
        <nav aria-label="Home quick menu" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate("live")}
              className="fs-card-interactive min-h-[76px] p-4 text-[#0B1220] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-[12px] text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--navy)" }}
                >
                  <PhoneIcon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">
                    I’m on a call right now
                  </span>
                  <span
                    className="block text-[0.82rem] leading-snug"
                    style={{ color: "var(--ink-2)" }}
                  >
                    Quick 7-question scam check
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ink-2)" }}
              />
            </button>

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
              className="fs-card-interactive min-h-[76px] p-4 text-[#0B1220] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--icon-tile)",
                    color: "var(--navy)",
                  }}
                >
                  <ShieldIcon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">
                    Check a call or message
                  </span>
                  <span
                    className="block text-[0.82rem] leading-snug"
                    style={{ color: "var(--ink-2)" }}
                  >
                    Paste text, link, or screenshot
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ink-2)" }}
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("emergency")}
              className="min-h-[76px] p-4 rounded-[20px] border-[1.5px] flex items-center justify-between gap-3 text-left cursor-pointer transition-all"
              style={{
                backgroundColor: "var(--red-tint)",
                borderColor: "var(--red-line)",
                color: "var(--ink)",
                boxShadow: "0 6px 24px rgba(27, 47, 138, 0.06)",
              }}
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-[12px] text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--red)" }}
                >
                  <WarningTriangleIcon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">
                    I already sent money or shared an OTP
                  </span>
                  <span
                    className="block text-[0.82rem] leading-snug"
                    style={{ color: "var(--yellow-ink)" }}
                  >
                    Open the 7-step recovery tracker
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--red)" }}
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("real-company")}
              className="fs-card-interactive min-h-[76px] p-4 text-[#0B1220] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--icon-tile)",
                    color: "var(--navy)",
                  }}
                >
                  <BuildingIcon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">
                    Call the real company
                  </span>
                  <span
                    className="block text-[0.82rem] leading-snug"
                    style={{ color: "var(--ink-2)" }}
                  >
                    Reach bank or courier safely
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ink-2)" }}
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("evidence")}
              className="fs-card-interactive min-h-[76px] p-4 text-[#0B1220] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--icon-tile)",
                    color: "var(--navy)",
                  }}
                >
                  <FileTextIcon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">
                    Save scam details
                  </span>
                  <span
                    className="block text-[0.82rem] leading-snug"
                    style={{ color: "var(--ink-2)" }}
                  >
                    Private evidence note on phone
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ink-2)" }}
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("learn")}
              className="fs-card-interactive min-h-[76px] p-4 text-[#0B1220] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--icon-tile)",
                    color: "var(--green)",
                  }}
                >
                  <BookOpenIcon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">Learn</span>
                  <span
                    className="block text-[0.82rem] leading-snug"
                    style={{ color: "var(--ink-2)" }}
                  >
                    Common scams &amp; 5-step quiz
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ink-2)" }}
              />
            </button>
          </div>
        </nav>
      )}

      {/* Two-Column Checker + Warning Signs Checklist (1 col below 768px, 2 col >= 768px) */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start"
      >
        {/* Left column: Input Card */}
        <div className="md:col-span-7 fs-card space-y-5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="scam-message-input"
              className="font-bold"
              style={{ color: "var(--ink)" }}
            >
              What is the caller saying? Type or paste it here.
            </label>
            {hasAnyInput && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[52px] px-3 rounded-[14px] text-[0.85rem] font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                style={{ color: "var(--ink-2)" }}
              >
                <UndoIcon className="w-4 h-4" />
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
            className="w-full rounded-[14px] border-[1.5px] p-4 leading-relaxed resize-y"
            style={{
              backgroundColor: "var(--page)",
              borderColor: "var(--line)",
              color: "var(--ink)",
            }}
          />

          {liveSensitivePreview && (
            <div
              role="status"
              className="fs-warning-banner px-4 py-3 font-bold text-[0.9rem]"
            >
              {CHECK_SCREEN_COPY.sensitiveMaskedNotice}
            </div>
          )}

          {/* Speak instead & Add screenshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleToggleVoice}
              className={
                isListening
                  ? "fs-btn-danger px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
                  : "fs-btn-secondary px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
              }
            >
              {isListening ? (
                <MicOffIcon className="w-5 h-5 shrink-0" />
              ) : (
                <MicIcon
                  className="w-5 h-5 shrink-0"
                  style={{ color: "var(--navy)" }}
                />
              )}
              <span>
                {isListening
                  ? CHECK_SCREEN_COPY.listeningLabel
                  : CHECK_SCREEN_COPY.speakButton}
              </span>
            </button>

            <label className="fs-btn-secondary px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer">
              <CameraIcon
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--navy)" }}
              />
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
              className="rounded-[14px] border px-4 py-3 text-[0.9rem]"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--page)",
                color: "var(--ink)",
              }}
            >
              {speechNotice}
            </p>
          )}

          {imageFile && (
            <div
              className="rounded-[14px] border p-3.5 space-y-3"
              style={{
                borderColor: "var(--blue)",
                backgroundColor: "var(--blue-tint)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className="font-bold text-[0.9rem] break-all"
                  style={{ color: "var(--ink)" }}
                >
                  Screenshot added: {imageFile.name}
                </span>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="min-h-[52px] px-3.5 py-1.5 rounded-[14px] bg-white border-[1.5px] font-bold text-[0.85rem] cursor-pointer"
                  style={{
                    borderColor: "var(--red-line)",
                    color: "var(--red)",
                  }}
                >
                  Remove
                </button>
              </div>
              {imagePreviewUrl && (
                <div className="space-y-1.5">
                  <img
                    src={imagePreviewUrl}
                    alt="Selected screenshot preview"
                    className="max-h-40 rounded-[12px] border object-contain bg-white"
                    style={{ borderColor: "var(--line)" }}
                  />
                  <p className="text-[0.8rem]" style={{ color: "var(--ink-2)" }}>
                    Shown only while checking. Never saved on your phone or server.
                  </p>
                </div>
              )}
            </div>
          )}

          {imagePreviewError && (
            <p
              role="status"
              className="fs-warning-banner px-4 py-3 font-bold text-[0.9rem]"
            >
              {imagePreviewError}
            </p>
          )}

          {/* Check a link */}
          <div className="space-y-2 pt-1">
            <label
              htmlFor="scam-link-input"
              className="flex items-center gap-2 font-bold text-[0.95rem]"
              style={{ color: "var(--ink)" }}
            >
              <LinkIcon
                className="w-4 h-4 shrink-0"
                style={{ color: "var(--navy)" }}
              />
              <span>{CHECK_SCREEN_COPY.linkLabel}</span>
            </label>
            <input
              id="scam-link-input"
              type="text"
              inputMode="url"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder={CHECK_SCREEN_COPY.linkPlaceholder}
              className="w-full min-h-[52px] rounded-[14px] border-[1.5px] px-4 py-2.5"
              style={{
                backgroundColor: "var(--page)",
                borderColor: "var(--line)",
                color: "var(--ink)",
              }}
            />
            <p className="text-[0.8rem]" style={{ color: "var(--ink-2)" }}>
              {CHECK_SCREEN_COPY.linkSafeNote1}{" "}
              <span className="font-bold" style={{ color: "var(--ink)" }}>
                {CHECK_SCREEN_COPY.linkSafeNote2}
              </span>
            </p>

            {liveLinkPreview && liveLinkPreview.reasons.length > 0 && (
              <div className="fs-warning-banner px-3.5 py-2.5 text-[0.85rem] space-y-1">
                <p className="font-bold">Link warning signs spotted:</p>
                <ul className="list-disc pl-5 space-y-0.5">
                  {liveLinkPreview.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Try an example pill-shaped outlined chips */}
          <div className="space-y-2">
            <p
              className="text-[0.85rem] font-bold"
              style={{ color: "var(--ink-2)" }}
            >
              Try an example
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_MESSAGES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setMessageText(sample.text);
                    if (sample.link) setLinkText(sample.link);
                  }}
                  className="fs-chip px-4 py-2 text-[0.85rem] cursor-pointer text-left"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Loading reassuring banner */}
          <div aria-live="polite">
            {isChecking && (
              <div
                className="rounded-[14px] border p-4 flex items-center gap-3 font-bold"
                style={{
                  borderColor: "var(--blue)",
                  backgroundColor: "var(--blue-tint)",
                  color: "var(--ink)",
                }}
              >
                <SpinnerIcon
                  className="w-5 h-5 shrink-0"
                  style={{ color: "var(--navy)" }}
                />
                <span>{CHECK_SCREEN_COPY.loadingText}</span>
              </div>
            )}
          </div>

          {/* Primary Check Now button (navy, 56px high, 14px radius, #C9D3E6 disabled) */}
          <button
            type="submit"
            disabled={!hasAnyInput || isChecking}
            className="fs-btn-primary w-full px-6 py-3.5 text-[1.05rem] flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {isChecking ? (
              <>
                <SpinnerIcon className="w-5 h-5 shrink-0" />
                <span>Checking... this takes a few seconds.</span>
              </>
            ) : (
              <span>Check now</span>
            )}
          </button>

          {/* Privacy & Learn link */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[0.82rem]"
            style={{ color: "var(--ink-2)" }}
          >
            <span className="flex items-center gap-1.5">
              <LockIcon className="w-4 h-4 shrink-0" />
              <span>
                Your messages stay on your phone, except for the check itself.
              </span>
            </span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("learn")}
                className="font-bold underline underline-offset-4 cursor-pointer min-h-[52px]"
                style={{ color: "var(--navy)" }}
              >
                Learn the common scams
              </button>
            )}
          </div>
        </div>

        {/* Right column: Tappable Warning Signs Checklist (56px icon tile, --blue-tint + 2px --blue border when selected) */}
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              className="font-extrabold tracking-tight"
              style={{ color: "var(--ink)" }}
            >
              Or tap any warning signs you see
            </h2>
            {selectedSigns.length > 0 && (
              <span
                className="text-[0.85rem] font-bold tabular-nums"
                style={{ color: "var(--blue)" }}
              >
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
                  className={
                    selected
                      ? "w-full min-h-[72px] p-4 rounded-[20px] border-2 text-left flex items-center justify-between gap-3.5 cursor-pointer transition-all"
                      : "fs-card-interactive w-full min-h-[72px] p-4 text-left flex items-center justify-between gap-3.5 cursor-pointer"
                  }
                  style={
                    selected
                      ? {
                          backgroundColor: "var(--blue-tint)",
                          borderColor: "var(--blue)",
                          color: "var(--ink)",
                          boxShadow: "0 6px 24px rgba(27, 47, 138, 0.08)",
                        }
                      : { color: "var(--ink)" }
                  }
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <span
                      className="w-14 h-14 rounded-[14px] flex items-center justify-center shrink-0"
                      style={
                        selected
                          ? { backgroundColor: "var(--navy)", color: "#FFFFFF" }
                          : {
                              backgroundColor: "var(--icon-tile)",
                              color: "var(--navy)",
                            }
                      }
                    >
                      <WarningIcon kind={sign.icon} />
                    </span>
                    <span className="font-bold text-[0.95rem] leading-snug">
                      {sign.label}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0"
                    style={
                      selected
                        ? {
                            backgroundColor: "var(--blue)",
                            borderColor: "var(--blue)",
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: "#FFFFFF",
                            borderColor: "#CBD5E1",
                          }
                    }
                  >
                    {selected && <CheckIcon className="w-4 h-4" />}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedSigns.length > 0 && (
            <div
              aria-live="polite"
              className="fs-warning-banner p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span>Warning signs spotted</span>
                <span className="font-mono tabular-nums">
                  {tappedRiskScore} / 100
                </span>
              </div>
              <p className="text-[0.85rem]">
                Tap <strong>Check now</strong> to get your full step-by-step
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
