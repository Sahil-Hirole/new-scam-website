// Frontend API client for /api/gemini-proxy with masking, strict validation, retry, and offline fallback.

import {
  maskSensitiveData,
  runOfflineRules,
  mergeAiAndRuleVerdict,
  buildOfflineStorySteps,
  buildOfflineComplaint,
  buildOfflineAskReply,
} from "./rules.js";

function normalizeCheckResult(aiData, fallback) {
  return mergeAiAndRuleVerdict(aiData, fallback);
}

async function postProxy(payload) {
  const res = await fetch("/api/gemini-proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function checkScam({ text = "", link = "", imageBase64 = "", imageMimeType = "", extraScore = 0 }) {
  const safeTextInfo = maskSensitiveData(text);
  const safeLinkInfo = maskSensitiveData(link);
  const didMask = safeTextInfo.didMask || safeLinkInfo.didMask;

  const fallback = runOfflineRules({
    text: safeTextInfo.maskedText,
    link: safeLinkInfo.maskedText,
    extraScore,
  });

  // Try Gemini proxy with 1 retry if malformed
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const data = await postProxy({
        mode: "check",
        text: safeTextInfo.maskedText,
        link: safeLinkInfo.maskedText,
        imageBase64,
        imageMimeType,
      });
      const merged = normalizeCheckResult(data.result, fallback);
      if (merged) {
        return { result: merged, didMask, usedFallback: false, sourceText: safeTextInfo.maskedText };
      }
    } catch {
      // Retry once, then fall back cleanly
    }
  }

  return {
    result: fallback,
    didMask,
    usedFallback: true,
    sourceText: safeTextInfo.maskedText,
  };
}

export async function buildStoryReplay({ text = "" }) {
  const safeTextInfo = maskSensitiveData(text);
  const fallbackRules = runOfflineRules({ text: safeTextInfo.maskedText });
  const offline = buildOfflineStorySteps(
    safeTextInfo.maskedText,
    fallbackRules.scam_category,
    fallbackRules.risk_score
  );

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const data = await postProxy({
        mode: "story",
        text: safeTextInfo.maskedText,
      });
      const story = data.story;
      if (story && Array.isArray(story.story_steps) && story.story_steps.length === 4) {
        return {
          story: {
            scam_category: story.scam_category || fallbackRules.scam_category,
            summary: story.summary || fallbackRules.headline,
            stop_step_index:
              typeof story.stop_step_index === "number"
                ? Math.max(0, Math.min(3, story.stop_step_index))
                : offline.stop_step_index,
            story_steps: story.story_steps,
          },
          didMask: safeTextInfo.didMask,
          usedFallback: false,
        };
      }
    } catch {
      // retry once
    }
  }

  return {
    story: {
      scam_category: fallbackRules.scam_category,
      summary: "Quick check using known scam signs. Watch how the trick builds step by step.",
      stop_step_index: offline.stop_step_index,
      story_steps: offline.steps,
    },
    didMask: safeTextInfo.didMask,
    usedFallback: true,
  };
}

export async function createComplaintSummary(fields) {
  const cleaned = {
    whatHappened: maskSensitiveData(fields.whatHappened).maskedText.trim(),
    whenHappened: maskSensitiveData(fields.whenHappened).maskedText.trim(),
    amountSent: maskSensitiveData(fields.amountSent).maskedText.trim(),
    howContacted: maskSensitiveData(fields.howContacted).maskedText.trim(),
    transactionId: maskSensitiveData(fields.transactionId).maskedText.trim(),
  };

  const didMask = Object.keys(fields).some(
    (k) => maskSensitiveData(fields[k]).didMask
  );

  try {
    const data = await postProxy({ mode: "complaint", ...cleaned });
    if (typeof data.summary === "string" && data.summary.trim()) {
      return { summary: data.summary.trim(), didMask, usedFallback: false };
    }
  } catch {
    // fallback below
  }

  return {
    summary: buildOfflineComplaint(cleaned),
    didMask,
    usedFallback: true,
  };
}

export async function askRukoQuestion({ question = "", language = "en", history = [] }) {
  const safeQ = maskSensitiveData(question);
  try {
    const data = await postProxy({
      mode: "ask",
      question: safeQ.maskedText,
      language,
      history: history.slice(-6),
    });
    if (typeof data.reply === "string" && data.reply.trim()) {
      return { reply: data.reply.trim(), didMask: safeQ.didMask, usedFallback: false };
    }
  } catch {
    // fallback below
  }

  return {
    reply: buildOfflineAskReply(safeQ.maskedText, language),
    didMask: safeQ.didMask,
    usedFallback: true,
  };
}
