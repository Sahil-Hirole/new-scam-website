# Scam Check

**Spot it. Stop it. Before it costs anything.**

## The problem

Phone and online scams in India often catch elderly parents, first-time smartphone users, students, and job seekers off guard. Scammers use fake authority (police, CBI, ED, NCB, RBI, TRAI, courts), panic, strict secrecy, and urgent deadlines so the person pays or shares an OTP before talking to anyone they trust.

Scam Check is a calm, mobile-first emergency helper designed for someone who is scared or rushed right now. It explains things in simple, everyday English with large text, clear steps, and zero clutter.

## How it works

1. **Live Call Mode ("I'm on a call right now")**
   Asks one simple Yes/No question at a time with a live risk meter. As soon as danger signs hit 70 or more, it fills the screen with a clear red **HANG UP.** alert, four immediate steps, a one-tap **Call 1930** button, and **Read aloud** voice guidance in Indian English (`en-IN`).
2. **Message, Link & Screenshot Check**
   Runs an offline rule engine first (detecting digital arrest, fake authority, OTP/PIN requests, secrecy demands, safe-account transfers, KYC expiry threats, courier/customs scams, easy-money traps, cloned-voice patterns, and risky URL text without opening the link), masks sensitive Aadhaar/card/OTP/PIN/CVV numbers before sending, and uses Gemini (`gemini-2.5-flash`) for deeper structured analysis.
   If the phone is offline or Gemini is unavailable, Scam Check automatically shows the rule-based check with `"Quick check using known scam signs."`
3. **Emergency Mode ("I already shared an OTP or sent money")**
   Gives five calm, numbered recovery steps, a **Call 1930 now** link, and a 5-question **Complaint helper** that writes a ready-to-copy note for 1930, `cybercrime.gov.in`, or a bank.
4. **Protect Your Family & Learn the Scams**
   Includes a family safe-word guide for cloned-voice calls, one-tap WhatsApp sharing, six common scam guides, and a 5-question "Scam or Not?" quiz.

## Running locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Add your Gemini API key in `.env` (or AI Studio Secrets) using `.env.example` as a guide:
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   ```
3. Start the development server on port 3000:
   ```bash
   npm run dev
   ```

## Building and deploying

1. Type-check and build the production bundle:
   ```bash
   npm run lint
   npm run build
   ```
2. Start the production server:
   ```bash
   NODE_ENV=production npm start
   ```
