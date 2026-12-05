# Ruko — Pause. Check. Stay safe.

**"Ruko" means "stop" in Hindi.**

---

## The Problem

Scams in India no longer look like obvious spam. Fraudsters imitate trusted institutions and family members using fake police or CBI uniforms on video calls, bank KYC alerts, courier seizures, part-time task jobs, and AI-cloned voices.

### The Stage Targeted: The "Hook"
Scams succeed in the first **hook** stage by stacking four triggers:
- **Fake authority** (Police, CBI, ED, NCB, TRAI, RBI, Court, Bank)
- **Fear** (arrest warrants, blocked accounts, illegal parcels)
- **Urgency** (20-minute deadlines so you cannot think)
- **Secrecy** (*"stay on the video call"*, *"do not tell anyone"*)

Ruko interrupts that rush right at the hook with a calm 60-second **Pause**, checks the signs safely, and guides the next step.

### Who Ruko Is For
- Elderly people and seniors
- First-time smartphone users and rural families
- Students and job seekers
- Concerned family members supporting loved ones

---

## What It Does

1. **`index.html` — Home**: Huge **RUKO** 60-second Pause button, 3 clear entry cards, interactive *"Spot the red flags"* message demo, illustrated Indian scam guides, and privacy promise.
2. **`call.html` — On a Call**: Live warning-sign checklist (`70+` triggers a full-screen *"HANG UP. This is a scam."* alert with 1-tap **Call 1930**, Read aloud, vibration, and *"What should I say?"* lines).
3. **`check.html` — Check It**: Paste a message, speak (`en-IN` voice input), attach a screenshot (compressed client-side to max 1280px, never stored), or inspect a link as text only. Includes 6 sample chips, animated risk score, phrase highlights, Read aloud, Family Alert, and local history (last 30 short previews).
4. **`rescue.html` — Rescue Plan**: 7-step Fraud Recovery Tracker with progress ring and copy/spoken *"What to say"* scripts, 5-question Gemini Complaint Writer, local Evidence Note (Copy / WhatsApp / Download `.txt`), and *"Call the real company"* guide.
5. **`circle.html` — My Circle**: One-tap Family Alert builder (WhatsApp / SMS / Copy / Share), Family Safe Word offline guide, up to 2 trusted local contacts, and printable Emergency Contact Card.
6. **`story.html` — Story Replay**: Replays any message as a 4-step illustrated comic (**Hook → Trust → Pressure → Ask**) with a **STOP HERE** badge.
7. **`pay.html` — Pay Smart**: Guided Yes/No check for UPI collect requests, QR codes, fake refunds, job deposits, and payment links.
8. **`academy.html` — Scam Academy**: 10 illustrated scam cards, interactive *"What would you do?"* tips, 5-question *"Scam or Not?"* quiz, and 5 golden safety rules.
9. **`ask.html` — Ask Ruko**: Calm Q&A assistant powered by Gemini (English & Hindi options + Read aloud).

---

## How It Works (Rules First, Gemini Second)

1. **Client-side masking**: Before text leaves the browser, 12-digit Aadhaar numbers, 13–16 digit card numbers, passwords, and digits near `OTP`, `PIN`, or `CVV` are masked (while keeping currency amounts like `Rs 1,250` and account endings like `ending 4821`).
2. **Offline rules first (`js/rules.js`)**: Instant deterministic rules score digital arrest, fake authority, secrecy, safe-account traps, KYC/courier scams, and URL lookalikes/shorteners/IP hosts — working even with no internet connection via the PWA service worker (`public/sw.js`).
3. **Gemini second (`/api/gemini-proxy`)**: Sends masked inputs to `GEMINI_API_KEY` on the server (`gemini-3.5-flash`, structured JSON output).
4. **Rules can raise, never lower**: `mergeAiAndRuleVerdict` ensures offline rule triggers (such as `ARREST_CLAIM + MONEY_DEMAND + STAY_ON_CALL`) can raise a result to `Critical`, never lower it.

---

## Privacy & Limits

- **No database, no login, no logging of user content**: Server route logs record only HTTP method, route path, status code, and timing (`server.ts`). Uploaded screenshots, messages, and voice inputs are never saved on the server.
- **No link fetching**: Suspicious URLs are inspected strictly as text strings.
- **Guidance, not a legal verdict; AI can be wrong.** Ruko cannot monitor live phone calls, block bank/UPI transactions, or promise money recovery. If you shared an OTP/PIN or lost money, call **1930** and report on **cybercrime.gov.in** immediately.

### Tech Stack
- **Frontend**: Plain HTML5, CSS3 (`Baloo 2` + `Atkinson Hyperlegible`), Vanilla ES Modules (`js/*.js`), PWA Service Worker (`public/sw.js`)
- **Backend / Proxy**: Express (`server.ts`) + Vercel/Node handler (`api/gemini-proxy.js`), `@google/genai`, `zod` validation, security headers, 20 req/min/IP rate limiter
- **Build & Test**: Vite MPA bundler (`vite.config.ts`), TypeScript server (`tsc --noEmit`), Node test runner (`node --test`)

---

## Demo Script (4 Sample Messages to Try)

Try these in **Check It** (`check.html`):
1. **Digital arrest call**: *"This is CBI Inspector Verma calling from Delhi. A parcel with your Aadhaar and illegal items was caught. You are under digital arrest. Stay on this video call and do not tell anyone. Transfer Rs 85,000 to the RBI safe account in 30 minutes to clear the case."* → **`THIS IS A SCAM` (`Critical`)**
2. **Bank KYC SMS + `.xyz` link**: *"Dear customer, your SBI bank KYC has expired today. Your account will be blocked in 2 hours. Click here immediately and enter your OTP and ATM PIN to update KYC."* + `http://sbi-kyc-update-now.xyz/verify` → **`THIS IS A SCAM` (`Critical`)**
3. **Courier customs fee**: *"FedEx Customs Alert: Your parcel has a passport and drugs inside. Customs seized your package. Pay Rs 4,500 clearance fee within 1 hour on this link or police case will start."* → **`THIS IS A SCAM` (`Critical`)**
4. **Real bank debit alert**: *"Rs 1,250.00 debited from A/c ending 4821 on 14-Nov at BigBazaar via UPI. If not done by you, call your bank using the official number on the back of your card. Never share OTP or PIN with anyone."* → **`NO OBVIOUS WARNING FOUND. Still verify independently.` (`Low`)**

---

## Testing

Run the Node test suite:
```bash
npm test
```

What `tests/ruko.test.mjs` covers:
- Digital arrest text returns `Critical` (`SCAM`, `>= 70`)
- Fake KYC SMS with a `.xyz` link returns high risk (`High`/`Critical`)
- Safe bank debit alert returns `Low` (not scam)
- `"Never share your OTP"` safety advice does not trigger the OTP-request rule
- `ARREST_CLAIM + MONEY_DEMAND + STAY_ON_CALL` always returns `Critical` and cannot be downgraded by a lower AI verdict
- URL checker flags shorteners (`bit.ly`), raw IP hosts, and look-alike bank domains while allowing real domains
- Sensitive-data masking hides Aadhaar and card numbers while keeping `"Rs 1,250"` and `"ending 4821"`
- `zod` validation rejects malformed, empty, oversized, or unsupported proxy requests

---

## Deploy to Google Cloud Run

Build and run locally:
```bash
npm install
npm run build
GEMINI_API_KEY="your_key" npm start
```

Deploy directly from source to Google Cloud Run (default port `8080`, `/healthz` health check):
```bash
gcloud run deploy ruko-fraud-shield \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_gemini_api_key
```

> **Production secret tip:** For real deployments, store `GEMINI_API_KEY` in **Google Cloud Secret Manager** and mount it with `--set-secrets=GEMINI_API_KEY=gemini-api-key:latest` instead of `--set-env-vars`.

---

## Roadmap

- Native UI translations across **Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, and Kannada**
- Opt-in SMS inbox triage and call-screener integrations on mobile
- Community-verified official bank & utility helpline directory sync
