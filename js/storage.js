// LocalStorage & SessionStorage helpers for Ruko.
// Never stores OTPs, PINs, card numbers, Aadhaar numbers, passwords, or uploaded screenshots.

const KEYS = {
  prefs: "ruko_prefs_v1",
  history: "ruko_check_history_v1",
  rescue: "ruko_rescue_done_v1",
  evidence: "ruko_evidence_note_v1",
  contacts: "ruko_trusted_contacts_v1",
  quiz: "ruko_academy_quiz_v1",
  storyHandoff: "ruko_story_handoff_v1",
};

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues quietly.
  }
}

export function getPreferences() {
  const data = safeReadJson(KEYS.prefs, {});
  const textSize = ["A-", "A", "A+"].includes(data.textSize) ? data.textSize : "A";
  const highContrast = Boolean(data.highContrast);
  const simpleMode = Boolean(data.simpleMode);
  return { textSize, highContrast, simpleMode };
}

export function savePreferences(prefs) {
  const current = getPreferences();
  const next = {
    textSize: ["A-", "A", "A+"].includes(prefs.textSize) ? prefs.textSize : current.textSize,
    highContrast: typeof prefs.highContrast === "boolean" ? prefs.highContrast : current.highContrast,
    simpleMode: typeof prefs.simpleMode === "boolean" ? prefs.simpleMode : current.simpleMode,
  };
  safeWriteJson(KEYS.prefs, next);
  return next;
}

export function getHistory() {
  const items = safeReadJson(KEYS.history, []);
  return Array.isArray(items) ? items : [];
}

export function addHistoryItem(entry) {
  const items = getHistory();
  const cleanPreview = String(entry.preview || "").slice(0, 300);
  const nextItem = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    preview: cleanPreview,
    risk_level: entry.risk_level || "Medium",
    risk_score: Number(entry.risk_score) || 0,
    scam_category: entry.scam_category || "Suspicious contact",
    headline: entry.headline || "",
    source: entry.source || "rules",
  };
  const next = [nextItem, ...items].slice(0, 30);
  safeWriteJson(KEYS.history, next);
  return next;
}

export function clearHistory() {
  try {
    window.localStorage.removeItem(KEYS.history);
  } catch {
    // ignore
  }
}

export function getRescueProgress() {
  const data = safeReadJson(KEYS.rescue, {});
  return data && typeof data === "object" ? data : {};
}

export function setRescueStepDone(stepId, done) {
  const current = getRescueProgress();
  current[stepId] = Boolean(done);
  safeWriteJson(KEYS.rescue, current);
  return current;
}

export function getEvidenceNote() {
  const data = safeReadJson(KEYS.evidence, {});
  return data && typeof data === "object" ? data : {};
}

export function saveEvidenceNote(noteObj) {
  safeWriteJson(KEYS.evidence, noteObj);
  return noteObj;
}

export function getTrustedContacts() {
  const list = safeReadJson(KEYS.contacts, []);
  if (!Array.isArray(list)) return [];
  return list.slice(0, 2);
}

export function saveTrustedContacts(list) {
  const clean = (Array.isArray(list) ? list : [])
    .slice(0, 2)
    .map((c) => ({
      name: String(c.name || "").trim().slice(0, 60),
      relation: String(c.relation || "").trim().slice(0, 40),
      phone: String(c.phone || "").trim().slice(0, 24),
    }))
    .filter((c) => c.name || c.phone);
  safeWriteJson(KEYS.contacts, clean);
  return clean;
}

export function getQuizProgress() {
  const data = safeReadJson(KEYS.quiz, { bestScore: 0, completed: false, lastScore: 0 });
  return data && typeof data === "object"
    ? data
    : { bestScore: 0, completed: false, lastScore: 0 };
}

export function saveQuizProgress(score, total) {
  const prev = getQuizProgress();
  const next = {
    lastScore: score,
    bestScore: Math.max(Number(prev.bestScore) || 0, score),
    total,
    completed: true,
    updatedAt: new Date().toISOString(),
  };
  safeWriteJson(KEYS.quiz, next);
  return next;
}

export function saveStoryHandoff(payload) {
  try {
    window.sessionStorage.setItem(KEYS.storyHandoff, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function readStoryHandoff() {
  try {
    const raw = window.sessionStorage.getItem(KEYS.storyHandoff);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
