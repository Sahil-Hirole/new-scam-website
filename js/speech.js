// Web Speech API wrappers (Read aloud + Voice input) with friendly fallbacks.

export function speakText(text, lang = "en-IN", onState) {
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

export function stopSpeaking() {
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
