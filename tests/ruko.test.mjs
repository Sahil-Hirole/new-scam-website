import test from "node:test";
import assert from "node:assert/strict";
import {
  maskSensitiveData,
  analyzeUrlSignals,
  runOfflineRules,
  mergeAiAndRuleVerdict,
} from "../js/rules.js";
import { validateProxyRequest } from "../api/validation.js";

test("digital arrest text returns SCAM (Critical, >= 70)", () => {
  const res = runOfflineRules({
    text: "This is CBI Inspector Verma calling. You are under digital arrest. Stay on this video call and do not tell anyone. Transfer Rs 85,000 to RBI safe account in 30 minutes to clear the case.",
  });
  assert.equal(res.risk_level, "Critical");
  assert.ok(res.risk_score >= 70);
});

test("fake KYC SMS with .xyz link returns high risk (High or Critical)", () => {
  const res = runOfflineRules({
    text: "Dear customer, your SBI bank KYC has expired today. Your account will be blocked in 2 hours.",
    link: "http://sbi-kyc-update-now.xyz/verify",
  });
  assert.ok(["High", "Critical"].includes(res.risk_level));
  assert.ok(res.risk_score >= 40);
});

test("safe bank debit alert returns NOT scam (Low)", () => {
  const res = runOfflineRules({
    text: "Rs 1,250.00 debited from A/c ending 4821 on 14-Nov at BigBazaar via UPI. If not done by you, call your bank using the official number on the back of your card. Never share OTP or PIN with anyone.",
  });
  assert.equal(res.risk_level, "Low");
  assert.equal(res.risk_score, 0);
});

test("Never share your OTP safety text does not count as an OTP request", () => {
  const res = runOfflineRules({
    text: "Your login OTP is 482190. Never share your OTP or PIN with anyone, including bank staff.",
  });
  assert.equal(res.risk_level, "Low");
  assert.ok(
    !res.suspicious_indicators.some((i) =>
      i.indicator.toLowerCase().includes("asks for otp")
    )
  );
});

test("ARREST_CLAIM + MONEY_DEMAND + STAY_ON_CALL always returns SCAM and cannot be downgraded by AI", () => {
  const ruleResult = runOfflineRules({
    text: "You are under arrest right now. Stay on the call and transfer Rs 25,000 immediately.",
  });
  assert.equal(ruleResult.risk_level, "Critical");
  assert.ok(ruleResult.risk_score >= 85);

  const merged = mergeAiAndRuleVerdict(
    {
      risk_level: "Low",
      risk_score: 5,
      scam_category: "Routine notice",
      headline: "Looks safe",
      safety_recommendations: ["Carry on"],
    },
    ruleResult
  );
  assert.equal(merged.risk_level, "Critical");
  assert.ok(merged.risk_score >= 85);
});

test("link checker flags shorteners, IP hosts, and look-alike bank domains", () => {
  const shortener = analyzeUrlSignals("https://bit.ly/urgent-claim");
  assert.ok(shortener.score >= 25);

  const ipHost = analyzeUrlSignals("http://192.168.10.22/kyc-login");
  assert.ok(ipHost.score >= 40);

  const lookalike = analyzeUrlSignals("https://hdfc-kyc-update.com/login");
  assert.ok(lookalike.score >= 30);

  const official = analyzeUrlSignals("https://www.hdfcbank.com/");
  assert.equal(official.score, 0);
});

test("masking hides Aadhaar and card numbers but keeps Rs 1,250 and ending 4821", () => {
  const input =
    "Rs 1,250 debited on A/c ending 4821. Aadhaar 1234 5678 9012 and card 4111 2222 3333 4444. OTP is 987654.";
  const { maskedText, didMask } = maskSensitiveData(input);
  assert.equal(didMask, true);
  assert.ok(maskedText.includes("Rs 1,250"));
  assert.ok(maskedText.includes("ending 4821"));
  assert.ok(!maskedText.includes("1234 5678 9012"));
  assert.ok(!maskedText.includes("4111 2222 3333 4444"));
  assert.ok(!maskedText.includes("987654"));
});

test("zod rejects invalid proxy inputs and accepts valid inputs", () => {
  assert.equal(validateProxyRequest({ mode: "check", text: "", link: "" }).success, false);
  assert.equal(
    validateProxyRequest({
      mode: "check",
      imageBase64: "abcd",
      imageMimeType: "application/pdf",
    }).success,
    false
  );
  assert.equal(
    validateProxyRequest({ mode: "complaint", whatHappened: "Scam" }).success,
    false
  );
  assert.equal(
    validateProxyRequest({ mode: "ask", question: "Help", language: "fr" }).success,
    false
  );
  assert.equal(validateProxyRequest({ mode: "unknown" }).success, false);

  assert.equal(
    validateProxyRequest({ mode: "check", text: "Suspicious SMS received" }).success,
    true
  );
  assert.equal(
    validateProxyRequest({ mode: "ask", question: "What should I do?", language: "hi" }).success,
    true
  );
});
