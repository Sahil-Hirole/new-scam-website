// Shared configuration, copy, sample scams, and educational data for Ruko.

export const NAV_PAGES = [
  { href: "index.html", label: "Home", id: "home" },
  { href: "call.html", label: "On a Call", id: "call" },
  { href: "check.html", label: "Check It", id: "check" },
  { href: "story.html", label: "Story Replay", id: "story" },
  { href: "pay.html", label: "Pay Smart", id: "pay" },
  { href: "rescue.html", label: "Rescue Plan", id: "rescue" },
  { href: "circle.html", label: "My Circle", id: "circle" },
  { href: "academy.html", label: "Scam Academy", id: "academy" },
  { href: "ask.html", label: "Ask Ruko", id: "ask" },
];

export const VERDICT_META = {
  Critical: {
    label: "THIS IS A SCAM",
    badgeClass: "verdict-critical",
    owl: "alert",
    barColor: "#D92D45",
  },
  High: {
    label: "LIKELY A SCAM",
    badgeClass: "verdict-high",
    owl: "alert",
    barColor: "#D92D45",
  },
  Medium: {
    label: "BE CAREFUL",
    badgeClass: "verdict-medium",
    owl: "alert",
    barColor: "#E39A12",
  },
  Low: {
    label: "NO OBVIOUS WARNING FOUND. Still verify independently.",
    badgeClass: "verdict-low",
    owl: "happy",
    barColor: "#1E9E6A",
  },
};

export const CALL_SIGNS = [
  {
    id: "authority",
    label: "They say they are police, CBI, court, or a bank",
    points: 25,
  },
  {
    id: "arrest",
    label: "They say I am under arrest or in trouble",
    points: 30,
  },
  {
    id: "stay_on_call",
    label: "They want me to stay on a call or video call",
    points: 20,
  },
  {
    id: "secrecy",
    label: "They told me not to tell anyone",
    points: 25,
  },
  {
    id: "otp_money",
    label: "They want an OTP, PIN, password, or money",
    points: 40,
  },
  {
    id: "deadline",
    label: "They are rushing me with a deadline",
    points: 15,
  },
  {
    id: "screen_app",
    label: "They want me to install an app or share my screen",
    points: 35,
  },
];

export const SAMPLE_MESSAGES = [
  {
    id: "digital_arrest",
    title: "Digital arrest call",
    text: "This is CBI Inspector Verma calling from Delhi. A parcel with your Aadhaar and illegal items was caught. You are under digital arrest. Stay on this video call and do not tell anyone. Transfer Rs 85,000 to the RBI safe account in 30 minutes to clear the case.",
    link: "",
  },
  {
    id: "bank_kyc",
    title: "Bank KYC SMS",
    text: "Dear customer, your SBI bank KYC has expired today. Your account will be blocked in 2 hours. Click here immediately and enter your OTP and ATM PIN to update KYC.",
    link: "http://sbi-kyc-update-now.xyz/verify",
  },
  {
    id: "courier",
    title: "Courier customs fee",
    text: "FedEx Customs Alert: Your parcel has a passport and drugs inside. Customs seized your package. Pay Rs 4,500 clearance fee within 1 hour on this link or police case will start.",
    link: "https://bit.ly/customs-clear-fee",
  },
  {
    id: "job",
    title: "Fake job offer",
    text: "Earn Rs 5,000 daily from home by liking YouTube videos! Work 1 hour a day. Guaranteed daily income. Pay Rs 999 registration fee to unlock VIP task.",
    link: "",
  },
  {
    id: "cloned_voice",
    title: "Cloned-voice message",
    text: "Beta it is Papa, I met with a small accident outside the hospital. My phone speaker is broken. Please send Rs 25,000 immediately to my friend's UPI before the doctor leaves. Do not call my old number right now.",
    link: "",
  },
  {
    id: "real_alert",
    title: "Real bank debit alert",
    text: "Rs 1,250.00 debited from A/c ending 4821 on 14-Nov at BigBazaar via UPI. If not done by you, call your bank using the official number on the back of your card. Never share OTP or PIN with anyone.",
    link: "",
  },
];

export const HOME_SCAMS = [
  {
    id: "digital_arrest",
    title: "Digital arrest",
    desc: "Fake police or CBI video calls telling you to stay on camera and pay.",
    starts: "An automated call or WhatsApp video call from someone in a police uniform.",
    theySay: "Your Aadhaar parcel has illegal items. Stay on video and do not tell anyone.",
    trick: "Fake authority and fear so you cannot stop to think.",
    action: "Hang up right away. Real police never arrest on video call.",
  },
  {
    id: "kyc",
    title: "Bank KYC",
    desc: "Urgent SMS saying your bank or SIM stops today unless you click a link.",
    starts: "An SMS with a short or strange link saying your account freezes tonight.",
    theySay: "Dear customer, click this link now and enter OTP to save your bank account.",
    trick: "A 2-hour deadline pushing you onto a fake bank website.",
    action: "Delete the SMS and open your real bank app yourself.",
  },
  {
    id: "courier",
    title: "Courier & customs",
    desc: "Calls claiming a parcel with your Aadhaar has illegal items inside.",
    starts: "A call claiming a FedEx or DHL package in your name was seized.",
    theySay: "Your parcel has passports or drugs. Pay customs clearance or face police.",
    trick: "Shocking blame so you pay fast to clear your name.",
    action: "Hang up. If you did not send a parcel, ignore it.",
  },
  {
    id: "job",
    title: "Part-time job",
    desc: "Easy daily income for clicking links, then asking for deposits.",
    starts: "A WhatsApp or Telegram message offering Rs 5,000 a day from home.",
    theySay: "They pay Rs 150 first, then ask you to deposit Rs 2,000 for VIP tasks.",
    trick: "Small early payouts to win trust before taking big deposits.",
    action: "Never pay a deposit to earn a salary. Block the group.",
  },
  {
    id: "investment",
    title: "Investment groups",
    desc: "Fake stock apps showing fake profits until you try to withdraw.",
    starts: "Being added to a VIP stock or crypto group showing huge daily profits.",
    theySay: "Put Rs 20,000 today and withdraw double next week with zero risk.",
    trick: "Fake app dashboards showing numbers that are not real money.",
    action: "Check SEBI registration before investing anywhere.",
  },
  {
    id: "cloned_voice",
    title: "Cloned voice",
    desc: "A voice sounding like family asking for urgent hospital or police money.",
    starts: "An unknown number plays a panicked voice sounding like your loved one.",
    theySay: "I had an accident outside the hospital, send Rs 25,000 to my friend's UPI now!",
    trick: "Short AI voice copies plus panic so you pay without checking.",
    action: "Hang up and call your family member on their saved number.",
  },
  {
    id: "fake_qr",
    title: "Fake QR & UPI",
    desc: "Telling you to scan a QR or enter your UPI PIN to receive money.",
    starts: "A buyer online says they are sending advance payment to your UPI.",
    theySay: "Scan this QR code and enter your UPI PIN to receive Rs 8,000.",
    trick: "Turning a payment-out screen into a fake 'receive money' step.",
    action: "Cancel right away. You never enter a UPI PIN to receive money.",
  },
];

export const RESCUE_STEPS = [
  {
    id: "call_1930",
    title: "1. Call 1930 right away",
    explain: "1930 is India's official cybercrime helpline. Quick reporting can help freeze money before it moves.",
    script: "I want to report a cyber fraud. I shared an OTP or sent money. Please guide me.",
    actionType: "tel1930",
  },
  {
    id: "cybercrime_portal",
    title: "2. Report on cybercrime.gov.in",
    explain: "File an online complaint at the official government portal and save your acknowledgement number.",
    script: "I am filing a financial cyber fraud complaint with my transaction ID and scammer details.",
    actionType: "portal",
  },
  {
    id: "call_bank",
    title: "3. Call your real bank",
    explain: "Use only the number on the back of your ATM card or your bank passbook. Never call a number from the scam.",
    script: "I think I was scammed. Please block my card, account and UPI immediately. I may have shared an OTP or sent money. Please help me stop further transactions.",
    actionType: "none",
  },
  {
    id: "change_pins",
    title: "4. Change your UPI PIN and passwords",
    explain: "Open your real UPI app and banking app directly. Change your UPI PIN, ATM PIN, and email password.",
    script: "I have changed my UPI PIN and banking login passwords on my own phone.",
    actionType: "none",
  },
  {
    id: "save_evidence",
    title: "5. Save screenshots and transaction IDs",
    explain: "Keep screenshots of chats, phone numbers, UPI IDs, and bank SMS alerts without sharing your OTP or PIN.",
    script: "I have saved the UTR number, date, time, amount, and screenshots for my complaint.",
    actionType: "evidence",
  },
  {
    id: "follow_up",
    title: "6. Keep your complaint number safe",
    explain: "Note down your 1930 complaint number and share it with your bank branch or local police station.",
    script: "My cybercrime complaint reference number is ready for bank and police follow-up.",
    actionType: "none",
  },
  {
    id: "rbi_cms",
    title: "7. Escalate to your bank or RBI CMS if needed",
    explain: "If your bank does not respond within 30 days, you can file on RBI's official portal cms.rbi.org.in.",
    script: "I want to follow up on my reported unauthorised or scam transaction with my complaint reference.",
    actionType: "rbi",
  },
];

export const OFFICIAL_COMPANIES = [
  {
    id: "bank",
    name: "Your Bank",
    steps: [
      "Look at the back of your ATM or debit card for the helpline number.",
      "Or check your printed bank passbook or official mobile banking app.",
      "Do not search customer care numbers on ads or social media.",
    ],
  },
  {
    id: "upi",
    name: "UPI App (BHIM / GPay / PhonePe / Paytm)",
    steps: [
      "Open the official app directly from your phone home screen.",
      "Tap Help or Profile inside the app to report a wrong transaction.",
      "Never install a screen-sharing app so someone else can help you.",
    ],
  },
  {
    id: "courier",
    name: "Courier Company",
    steps: [
      "Only check parcel status by typing the courier company's website yourself.",
      "Real couriers do not ask for customs fines to stop an arrest over video call.",
      "Never pay through a short link in an SMS.",
    ],
  },
  {
    id: "telecom",
    name: "Mobile Network (Jio / Airtel / Vi / BSNL)",
    steps: [
      "Use your official SIM provider app to check your SIM status.",
      "TRAI does not call people threatening to disconnect numbers in 2 hours.",
      "Check official government info at sancharsaathi.gov.in if worried.",
    ],
  },
  {
    id: "insurance",
    name: "Insurance Company",
    steps: [
      "Look at your policy paper for the company's real phone number and website.",
      "No real insurer forces you to pay a 'verification fee' to unlock a bonus.",
      "Speak to a trusted family member before buying or renewing via a call.",
    ],
  },
  {
    id: "govt",
    name: "Government / Police / Court",
    steps: [
      "Real police and courts never hold video-call trials or 'digital arrest'.",
      "Visit your nearest police station in person with a family member if worried.",
      "Dial 1930 or visit cybercrime.gov.in for cyber fraud help.",
    ],
  },
];

export const ACADEMY_CARDS = [
  {
    id: "digital_arrest",
    title: "1. Digital arrest scam",
    starts: "A video call or recorded voice claims you are under police or CBI watch.",
    theySay: "Stay on camera, do not tell anyone, and transfer money to an RBI safe account.",
    trick: "Fake police or CBI on video call say your Aadhaar is in a crime and tell you to stay on screen and pay.",
    rule: "Real police never arrest anyone on a video call or ask for money to clear a case.",
    action: "Hang up right away. Tell a family member. Call 1930 if worried.",
  },
  {
    id: "kyc",
    title: "2. Bank KYC expiry scam",
    starts: "An SMS or WhatsApp link warns your bank or SIM will shut off today.",
    theySay: "Your bank KYC expired. Click this link and type your OTP and PIN in 2 hours.",
    trick: "An SMS warns your bank account stops in 2 hours unless you click a link.",
    rule: "Banks do not ask for OTP, PIN, or full card numbers through SMS links.",
    action: "Delete the message. Open your real bank app or visit the branch.",
  },
  {
    id: "courier",
    title: "3. Courier & customs scam",
    starts: "A caller says FedEx or customs stopped a parcel booked with your phone or Aadhaar.",
    theySay: "Drugs or fake passports were found inside. Pay Rs 4,500 clearance fee right now.",
    trick: "A caller says your parcel has drugs or fake passports and asks for a fee.",
    rule: "Scammers invent scary parcels to rush you into paying before you think.",
    action: "Hang up. If you did not send a parcel, ignore it completely.",
  },
  {
    id: "job",
    title: "4. Part-time task job scam",
    starts: "A friendly message offers easy daily pay for liking videos or rating hotels.",
    theySay: "Earn Rs 5,000 daily! Send Rs 2,000 deposit first to unlock higher paid VIP tasks.",
    trick: "They pay Rs 150 first for liking videos, then demand big 'prepaid task' deposits.",
    rule: "A real job pays you for your work. You never pay deposits to earn salary.",
    action: "Stop paying at once. Block the group and do not try to win back deposits.",
  },
  {
    id: "investment",
    title: "5. WhatsApp stock & crypto scam",
    starts: "Someone adds you to a VIP trading group sharing screenshots of huge daily wins.",
    theySay: "Install our special trading app and pay a fee to withdraw your fake profits.",
    trick: "A VIP group shows fake huge profits on an app until you try to withdraw.",
    rule: "Nobody can promise guaranteed high returns every week.",
    action: "Check if an adviser is registered with SEBI before investing.",
  },
  {
    id: "lottery",
    title: "6. Lottery & prize scam",
    starts: "An SMS or call congratulates you for winning a car, phone, or cash lottery.",
    theySay: "You won Rs 25 lakh! Pay Rs 3,500 GST or delivery charge to release it.",
    trick: "They say you won a car or cash prize and ask for tax or delivery fee first.",
    rule: "If you never bought a ticket, you did not win a prize.",
    action: "Never pay a fee to claim a reward.",
  },
  {
    id: "fake_qr",
    title: "7. QR code & UPI collect scam",
    starts: "Someone buying an item online says they are sending advance payment to you.",
    theySay: "Scan this QR code or approve this UPI collect request with your PIN to get paid.",
    trick: "A buyer says scan this QR code or enter your UPI PIN to receive payment.",
    rule: "You never enter your UPI PIN or scan a QR code to RECEIVE money.",
    action: "Cancel the request right away.",
  },
  {
    id: "otp",
    title: "8. Screen-share & OTP theft",
    starts: "A caller pretends to help with a refund, electricity bill, or KYC problem.",
    theySay: "Download AnyDesk or TeamViewer and read out the 6-digit code we sent.",
    trick: "They tell you to install AnyDesk or TeamViewer or read out an OTP.",
    rule: "Anyone who sees your screen or OTP controls your bank money.",
    action: "Never install remote-control apps for callers. Uninstall them immediately.",
  },
  {
    id: "customer_care",
    title: "9. Fake customer care numbers",
    starts: "You search online for a bank, gas, or airline helpline and call the top ad.",
    theySay: "Send Rs 10 test payment or install this support app so we can fix your issue.",
    trick: "Scammers put fake helpline numbers at the top of online search results.",
    rule: "Fake helplines ask you to download apps or send test money.",
    action: "Only use numbers printed on your card, bill, or official app.",
  },
  {
    id: "cloned_voice",
    title: "10. AI cloned-voice family scam",
    starts: "An unknown number calls playing a distressed voice that sounds like family.",
    theySay: "I am in trouble at the hospital or police station — UPI money to this friend now!",
    trick: "A short voice clip sounds like your child or parent in an accident needing quick UPI money.",
    rule: "AI can copy a voice from a 5-second video. Panic makes you forget to check.",
    action: "Hang up and call your family member on their saved number or use your family safe word.",
  },
];

export const ACADEMY_QUIZ = [
  {
    id: "q1",
    prompt: "CBI on video call: you are under digital arrest. Transfer Rs 50,000 to stay safe.",
    correctAnswer: "scam",
    explain: "Real police, CBI, or courts NEVER arrest anyone on video call or ask for money to stay safe.",
  },
  {
    id: "q2",
    prompt: "Buyer on OLX sends a QR code: scan and enter your UPI PIN to receive Rs 8,000.",
    correctAnswer: "scam",
    explain: "You ONLY enter your UPI PIN to send money, never to receive money.",
  },
  {
    id: "q3",
    prompt: "Bank SMS: Rs 400 debited at grocery shop. Call the number on your card back if not you.",
    correctAnswer: "not_scam",
    explain: "This normal alert tells you what happened and points you to the official number on your card, with no link or OTP request.",
  },
  {
    id: "q4",
    prompt: "Job offer: earn Rs 5,000 daily by liking videos. Pay Rs 2,000 deposit first.",
    correctAnswer: "scam",
    explain: "Real jobs never ask you to pay a deposit to unlock earnings.",
  },
  {
    id: "q5",
    prompt: "Caller: your Aadhaar SIM will stop in 2 hours. Press 1 to speak to police.",
    correctAnswer: "scam",
    explain: "Scammers use fake deadlines and press-1 menus to scare you into staying on the line.",
  },
];

export const FIVE_SAFETY_RULES = [
  "Pause for 60 seconds whenever someone creates panic or urgency.",
  "Never share an OTP, UPI PIN, CVV, ATM PIN, or password with anyone.",
  "You never enter a UPI PIN or scan a QR code to receive money.",
  "Real police and CBI never arrest anyone over a phone or video call.",
  "Call a trusted family member on their saved number before sending urgent money.",
];

export const SYSTEM_INSTRUCTION =
  "You are Ruko, a calm assistant for non-tech-savvy people in India who may be scared right now. Always speak in simple English (Class 6 level). Never blame the user. Recognise Indian scams: digital arrest, fake police/CBI/ED/NCB/TRAI, bank KYC, courier/customs, part-time job, investment, lottery, cloned voice, fake website, QR/UPI collect, OTP theft, safe-account scams, and fake customer care. Never ask for OTP, PIN, Aadhaar, card numbers, or passwords. Never promise money recovery. Never say a message is definitely safe. Give short clear steps. Always mention 1930 and cybercrime.gov.in if fraud is likely or money was lost.";
