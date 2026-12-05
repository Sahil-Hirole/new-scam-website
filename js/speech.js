// Web Speech API wrappers (Read aloud, sequential step highlighting, Voice input) with friendly fallbacks.

let activeSequenceCancel = null;

export function speakText(text, lang = "en-IN", onState) {
  stopSpeaking();
  if (!("speechSynthesis" in window) || !text) {
    if (onState) onState(false, "Read aloud is not supported on this browser.");
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = lang;
    utterance.rate = 0.94;
    utterance.pitch = 1;

    utterance.onstart = () => onState && onState(true);
    utterance.onend = () => onState && onState(false);
    utterance.onerror = () => onState && onState(false);

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    if (onState) onState(false, "Could not start voice reading.");
    return false;
  }
}

export function speakSequence(steps = [], { lang = "en-IN", onStepStart, onEnd } = {}) {
  stopSpeaking();
  const cleanSteps = steps.filter((s) => String(s || "").trim().length > 0);
  if (!cleanSteps.length) {
    if (onEnd) onEnd();
    return false;
  }

  if (!("speechSynthesis" in window)) {
    // Visual highlight fallback even when browser speech synthesis is absent
    let cancelled = false;
    let idx = 0;
    let timer = null;
    activeSequenceCancel = () => {
      cancelled = true;
      clearTimeout(timer);
    };
    const nextFallback = () => {
      if (cancelled || idx >= cleanSteps.length) {
        activeSequenceCancel = null;
        if (onEnd) onEnd();
        return;
      }
      if (onStepStart) onStepStart(idx);
      idx += 1;
      timer = setTimeout(nextFallback, 2400);
    };
    nextFallback();
    return false;
  }

  let cancelled = false;
  let idx = 0;

  activeSequenceCancel = () => {
    cancelled = true;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  };

  function speakNext() {
    if (cancelled || idx >= cleanSteps.length) {
      activeSequenceCancel = null;
      if (onEnd) onEnd();
      return;
    }

    const currentIdx = idx;
    if (onStepStart) onStepStart(currentIdx);

    try {
      const u = new SpeechSynthesisUtterance(String(cleanSteps[currentIdx]));
      u.lang = lang;
      u.rate = 0.94;
      u.pitch = 1;
      u.onend = () => {
        idx += 1;
        speakNext();
      };
      u.onerror = () => {
        idx += 1;
        speakNext();
      };
      window.speechSynthesis.speak(u);
    } catch {
      activeSequenceCancel = null;
      if (onEnd) onEnd();
    }
  }

  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
  speakNext();
  return true;
}

export function stopSpeaking() {
  if (typeof activeSequenceCancel === "function") {
    const cancel = activeSequenceCancel;
    activeSequenceCancel = null;
    cancel();
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function startVoiceInput({ lang = "en-IN", onResult, onStatus }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    if (onStatus) {
      onStatus("Voice typing is not supported on this browser. Please type or paste the message instead.");
    }
    return null;
  }

  try {
    const rec = new SpeechRec();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    if (onStatus) onStatus("Listening... speak clearly now.");

    rec.onresult = (event) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || "";
      if (transcript && onResult) {
        onResult(transcript);
      }
      if (onStatus) onStatus("Voice added.");
    };

    rec.onerror = () => {
      if (onStatus) {
        onStatus("Could not hear clearly. Please try again or type the message.");
      }
    };

    rec.onend = () => {
      // leave final status intact
    };

    rec.start();
    return rec;
  } catch {
    if (onStatus) {
      onStatus("Voice typing could not start. Please type or paste the message.");
    }
    return null;
  }
}
