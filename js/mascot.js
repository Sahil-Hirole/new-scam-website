// Inline SVG illustrations for Saathi shield mascot, hero scene, scam cards, tracker steps, and empty states.
// Zero external image URLs or animation libraries.

export function getSaathiSvg(expression = "calm", size = 72, label = "Saathi the shield mascot") {
  const aria = label
    ? `role="img" aria-label="${label}"`
    : `aria-hidden="true"`;

  let shieldFill = "#4263EB";
  let shieldInner = "#F3F0FF";
  let cheekFill = "#F5A6C8";
  let brows = "";
  let eyes = `
    <circle cx="38" cy="44" r="5" fill="#171B35"/>
    <circle cx="62" cy="44" r="5" fill="#171B35"/>
    <circle cx="39.5" cy="42.3" r="1.7" fill="#FFFFFF"/>
    <circle cx="63.5" cy="42.3" r="1.7" fill="#FFFFFF"/>
  `;
  let mouth = `<path d="M40 57c4 5 16 5 20 0" fill="none" stroke="#171B35" stroke-width="3.2" stroke-linecap="round"/>`;
  let extra = `
    <circle cx="50" cy="74" r="8.5" fill="#43C6D9" stroke="#171B35" stroke-width="2.2"/>
    <path d="M46 74l3 3 5-6" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `;

  if (expression === "alert") {
    shieldFill = "#FF8066";
    shieldInner = "#FFF9FC";
    cheekFill = "#E39A12";
    // Raised eyebrows for alert / suspicious expression
    brows = `
      <path d="M30 33c3-4 10-4 13-1" fill="none" stroke="#171B35" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M70 32c-3-4-10-4-13-1" fill="none" stroke="#171B35" stroke-width="3.2" stroke-linecap="round"/>
    `;
    eyes = `
      <circle cx="38" cy="45" r="5.5" fill="#171B35"/>
      <circle cx="62" cy="45" r="5.5" fill="#171B35"/>
      <circle cx="39.5" cy="43.5" r="1.7" fill="#FFFFFF"/>
      <circle cx="63.5" cy="43.5" r="1.7" fill="#FFFFFF"/>
    `;
    mouth = `<ellipse cx="50" cy="58" rx="5.5" ry="4" fill="#171B35"/>`;
    extra = `
      <circle cx="50" cy="75" r="9" fill="#E39A12" stroke="#171B35" stroke-width="2.2"/>
      <path d="M50 70v5.5" stroke="#171B35" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="50" cy="79.5" r="1.5" fill="#171B35"/>
    `;
  } else if (expression === "happy") {
    shieldFill = "#1E9E6A";
    shieldInner = "#FFF9FC";
    cheekFill = "#F5A6C8";
    brows = `
      <path d="M32 34c3-2 7-2 10 0" fill="none" stroke="#171B35" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M58 34c3-2 7-2 10 0" fill="none" stroke="#171B35" stroke-width="2.6" stroke-linecap="round"/>
    `;
    eyes = `
      <path d="M32 45c2.5-4.5 9.5-4.5 12 0" fill="none" stroke="#171B35" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M56 45c2.5-4.5 9.5-4.5 12 0" fill="none" stroke="#171B35" stroke-width="3.2" stroke-linecap="round"/>
    `;
    mouth = `<path d="M38 55c5 7 19 7 24 0" fill="none" stroke="#171B35" stroke-width="3.4" stroke-linecap="round"/>`;
    // Thumbs up gesture on right side of shield
    extra = `
      <g transform="translate(69, 44)">
        <rect x="0" y="10" width="18" height="15" rx="5" fill="#43C6D9" stroke="#171B35" stroke-width="2.2"/>
        <path d="M6 10V3c0-2.5 4.5-2.5 4.5 0v7" fill="#43C6D9" stroke="#171B35" stroke-width="2.2" stroke-linejoin="round"/>
      </g>
      <circle cx="50" cy="74" r="8.5" fill="#4263EB" stroke="#171B35" stroke-width="2.2"/>
      <path d="M46 74l3 3 5-6" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" ${aria} xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="44" fill="#F3F0FF" opacity="0.65"/>
      <path d="M50 10L82 21v27c0 22-14 35-32 42-18-7-32-20-32-42V21L50 10z" fill="${shieldFill}" stroke="#171B35" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M50 18L75 26.5V48c0 17-10.5 27.5-25 33.5C35.5 75.5 25 65 25 48V26.5L50 18z" fill="${shieldInner}" stroke="#171B35" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="31" cy="52" r="4" fill="${cheekFill}" opacity="0.75"/>
      <circle cx="69" cy="52" r="4" fill="${cheekFill}" opacity="0.75"/>
      ${brows}
      ${eyes}
      ${mouth}
      ${extra}
    </svg>
  `;
}

// Keep getOwlSvg exported for backwards compatibility across all modules
export function getOwlSvg(expression = "calm", size = 72, label = "Saathi the shield mascot") {
  return getSaathiSvg(expression, size, label);
}

export function getVerdictIconSvg(riskLevel = "Medium") {
  if (riskLevel === "Critical" || riskLevel === "High") {
    return `
      <span class="verdict-icon-tile is-danger" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M12 8v5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="12" cy="16.5" r="1.4" fill="#FFFFFF"/>
        </svg>
      </span>
    `;
  }
  if (riskLevel === "Low") {
    return `
      <span class="verdict-icon-tile is-safe" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2l8 3v6c0 5.5-3.4 9.6-8 11-4.6-1.4-8-5.5-8-11V5l8-3z" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M8.5 12l2.5 2.5 4.8-5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
    `;
  }
  return `
    <span class="verdict-icon-tile is-amber" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 3L21 19H3L12 3z" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M12 9.5v4.5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="12" cy="16.5" r="1.3" fill="#FFFFFF"/>
      </svg>
    </span>
  `;
}

export function getHeroPatternSvg() {
  return `
    <svg class="hero-deco-svg" viewBox="0 0 420 220" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <circle cx="48" cy="42" r="36" fill="#F5A6C8" opacity="0.28"/>
      <circle cx="378" cy="168" r="52" fill="#43C6D9" opacity="0.22"/>
      <circle cx="295" cy="36" r="24" fill="#8957E5" opacity="0.18"/>
      <circle cx="140" cy="186" r="18" fill="#FF8066" opacity="0.22"/>
      <g fill="#171B35" opacity="0.10">
        <circle cx="210" cy="24" r="3"/>
        <circle cx="228" cy="24" r="3"/>
        <circle cx="246" cy="24" r="3"/>
        <circle cx="210" cy="42" r="3"/>
        <circle cx="228" cy="42" r="3"/>
        <circle cx="246" cy="42" r="3"/>
        <circle cx="34" cy="150" r="3"/>
        <circle cx="52" cy="150" r="3"/>
        <circle cx="34" cy="168" r="3"/>
        <circle cx="52" cy="168" r="3"/>
      </g>
    </svg>
  `;
}

export function getHeroSceneSvg() {
  return `
    <svg viewBox="0 0 380 265" width="100%" height="auto" role="img" aria-label="Phone showing a fake Police CBI video call with a red warning badge, a hand about to share an OTP, and Saathi shield mascot blocking it" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="heroCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF9FC"/>
          <stop offset="100%" stop-color="#F3F0FF"/>
        </linearGradient>
        <linearGradient id="saathiShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4263EB"/>
          <stop offset="100%" stop-color="#8957E5"/>
        </linearGradient>
      </defs>

      <rect x="6" y="6" width="368" height="253" rx="26" fill="url(#heroCardGrad)" stroke="#171B35" stroke-width="3"/>

      <!-- Soft floating circles -->
      <circle class="hero-float-a" cx="315" cy="54" r="32" fill="#F5A6C8" opacity="0.45"/>
      <circle class="hero-float-b" cx="62" cy="212" r="26" fill="#43C6D9" opacity="0.35"/>
      <circle cx="204" cy="42" r="14" fill="#8957E5" opacity="0.22"/>

      <!-- Phone showing fake Police / CBI video call -->
      <rect x="26" y="24" width="142" height="202" rx="22" fill="#171B35"/>
      <rect x="34" y="36" width="126" height="174" rx="14" fill="#FFF9FC"/>

      <!-- Red warning header inside phone -->
      <rect x="34" y="36" width="126" height="32" rx="10" fill="#D92D45"/>
      <text x="97" y="56" text-anchor="middle" fill="#FFFFFF" font-family="Baloo 2, sans-serif" font-size="13" font-weight="800">FAKE POLICE / CBI</text>

      <!-- Red warning badge overlapping top-left corner of phone -->
      <g class="hero-float-a">
        <circle cx="164" cy="34" r="16" fill="#D92D45" stroke="#171B35" stroke-width="2.5"/>
        <path d="M164 26v8" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        <circle cx="164" cy="39.5" r="1.8" fill="#FFFFFF"/>
      </g>

      <!-- Caller silhouette inside video call -->
      <circle cx="97" cy="100" r="22" fill="#FFDFB8" stroke="#171B35" stroke-width="2.4"/>
      <path d="M77 84h40l-4-11H81z" fill="#171B35"/>
      <path d="M68 150c5-16 17-23 29-23s24 7 29 23" fill="#4263EB" stroke="#171B35" stroke-width="2.4"/>

      <!-- OTP bubble inside screen -->
      <rect x="44" y="158" width="106" height="40" rx="12" fill="#FFE8EC" stroke="#D92D45" stroke-width="2"/>
      <text x="97" y="174" text-anchor="middle" fill="#171B35" font-family="sans-serif" font-size="10" font-weight="800">SHARE OTP?</text>
      <text x="97" y="190" text-anchor="middle" fill="#D92D45" font-family="monospace" font-size="12" font-weight="800">4 8 2 9</text>

      <!-- Hand about to tap/share OTP -->
      <g transform="translate(88, 196)">
        <path d="M18 46c-8 0-14-6-14-14V18c0-3 5-3 5 0v9h4V8c0-3.5 6-3.5 6 0v17h4V14c0-3 5-3 5 0v12h4V19c0-3 5-3 5 0v14c0 8-7 13-19 13z" fill="#FFBE98" stroke="#171B35" stroke-width="2.4" stroke-linejoin="round"/>
      </g>

      <!-- Blocking barrier wave between scam phone/hand and Saathi -->
      <path d="M186 58c-12 48-12 102 0 150" fill="none" stroke="#43C6D9" stroke-width="6" stroke-linecap="round" stroke-dasharray="10 8"/>
      <line x1="158" y1="186" x2="194" y2="152" stroke="#D92D45" stroke-width="6.5" stroke-linecap="round"/>

      <!-- Saathi calm shield blocking the scam -->
      <g class="hero-float-b" transform="translate(206, 52)">
        <rect x="8" y="-26" width="136" height="44" rx="16" fill="#1E9E6A" stroke="#171B35" stroke-width="2.6"/>
        <text x="76" y="-8" text-anchor="middle" fill="#FFFFFF" font-family="Baloo 2, sans-serif" font-size="16" font-weight="800">RUKO! PAUSE</text>
        <text x="76" y="8" text-anchor="middle" fill="#FFF9FC" font-family="sans-serif" font-size="11" font-weight="700">Saathi stops the rush</text>

        <!-- Shield body -->
        <path d="M74 28L124 44v42c0 34-22 54-50 66-28-12-50-32-50-66V44l50-16z" fill="url(#saathiShieldGrad)" stroke="#171B35" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M74 40L113 53v33c0 26-16 42-39 51-23-9-39-25-39-51V53l39-13z" fill="#FFF9FC" stroke="#171B35" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- Friendly face -->
        <circle cx="48" cy="86" r="5" fill="#F5A6C8"/>
        <circle cx="100" cy="86" r="5" fill="#F5A6C8"/>
        <circle cx="58" cy="76" r="5.5" fill="#171B35"/>
        <circle cx="90" cy="76" r="5.5" fill="#171B35"/>
        <circle cx="59.5" cy="74" r="1.8" fill="#FFFFFF"/>
        <circle cx="91.5" cy="74" r="1.8" fill="#FFFFFF"/>
        <path d="M62 93c6 7 18 7 24 0" fill="none" stroke="#171B35" stroke-width="3.5" stroke-linecap="round"/>

        <!-- Raised stop hand on left side of Saathi -->
        <g transform="translate(-14, 72)">
          <rect x="0" y="6" width="24" height="28" rx="9" fill="#43C6D9" stroke="#171B35" stroke-width="2.5"/>
          <path d="M6 12v12M12 10v14M18 12v12" stroke="#171B35" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      </g>
    </svg>
  `;
}

export function getScamIconSvg(id) {
  // Flat scene card: Phone + speech bubble + 1 unmistakable symbol per scam type
  const scenes = {
    digital_arrest: {
      bg: "#FFE8EC",
      bubble: "CBI!",
      bubbleFill: "#D92D45",
      symbol: `<circle cx="44" cy="40" r="12" fill="#FF8066" stroke="#171B35" stroke-width="2.2"/><path d="M44 34v7" stroke="#171B35" stroke-width="2.6" stroke-linecap="round"/><circle cx="44" cy="45" r="1.4" fill="#171B35"/>`,
    },
    kyc: {
      bg: "#FFF3D1",
      bubble: "KYC!",
      bubbleFill: "#E39A12",
      symbol: `<rect x="31" y="32" width="26" height="17" rx="4" fill="#4263EB" stroke="#171B35" stroke-width="2.2"/><rect x="35" y="37" width="8" height="5" rx="1.5" fill="#FFF9FC"/>`,
    },
    courier: {
      bg: "#F3F0FF",
      bubble: "PARCEL",
      bubbleFill: "#8957E5",
      symbol: `<rect x="32" y="30" width="24" height="20" rx="4" fill="#FF8066" stroke="#171B35" stroke-width="2.2"/><path d="M32 37h24M44 30v20" stroke="#171B35" stroke-width="2"/>`,
    },
    job: {
      bg: "#E3F8FB",
      bubble: "₹5000",
      bubbleFill: "#1E9E6A",
      symbol: `<rect x="32" y="33" width="24" height="17" rx="4" fill="#43C6D9" stroke="#171B35" stroke-width="2.2"/><path d="M39 33v-3.5h10V33" fill="none" stroke="#171B35" stroke-width="2.2"/>`,
    },
    investment: {
      bg: "#F3F0FF",
      bubble: "2X!",
      bubbleFill: "#8957E5",
      symbol: `<rect x="31" y="30" width="26" height="20" rx="4" fill="#FFF9FC" stroke="#171B35" stroke-width="2.2"/><path d="M34 45l6-5 5 3 8-9" fill="none" stroke="#D92D45" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    },
    cloned_voice: {
      bg: "#FCE7F3",
      bubble: "HELP!",
      bubbleFill: "#E84D91",
      symbol: `<rect x="39" y="29" width="10" height="16" rx="5" fill="#F5A6C8" stroke="#171B35" stroke-width="2.2"/><path d="M34 40a10 10 0 0 0 20 0M44 50v4" fill="none" stroke="#171B35" stroke-width="2.2" stroke-linecap="round"/>`,
    },
    fake_qr: {
      bg: "#FFE8EC",
      bubble: "SCAN",
      bubbleFill: "#D92D45",
      symbol: `<rect x="32" y="29" width="24" height="24" rx="4" fill="#FFF9FC" stroke="#171B35" stroke-width="2.2"/><rect x="36" y="33" width="6" height="6" fill="#171B35"/><rect x="46" y="33" width="6" height="6" fill="#171B35"/><rect x="36" y="43" width="6" height="6" fill="#171B35"/><rect x="46" y="43" width="6" height="6" fill="#D92D45"/>`,
    },
    lottery: {
      bg: "#FFF3D1",
      bubble: "WIN!",
      bubbleFill: "#E39A12",
      symbol: `<path d="M44 28l3.5 7 7.5 1-5.5 5.2 1.3 7.5-6.8-3.6-6.8 3.6 1.3-7.5-5.5-5.2 7.5-1z" fill="#E39A12" stroke="#171B35" stroke-width="2" stroke-linejoin="round"/>`,
    },
    otp: {
      bg: "#FFE8EC",
      bubble: "OTP?",
      bubbleFill: "#D92D45",
      symbol: `<rect x="34" y="36" width="20" height="15" rx="4" fill="#FF8066" stroke="#171B35" stroke-width="2.2"/><path d="M38 36v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#171B35" stroke-width="2.2"/>`,
    },
    customer_care: {
      bg: "#E3F8FB",
      bubble: "CALL?",
      bubbleFill: "#4263EB",
      symbol: `<path d="M37 31h5l2 5-3 2.5a10 10 0 0 0 7 7L50.5 42l5 2v5a3 3 0 0 1-3 3C41 52 34 45 34 34a3 3 0 0 1 3-3z" fill="#43C6D9" stroke="#171B35" stroke-width="2" stroke-linejoin="round"/>`,
    },
  };

  const s = scenes[id] || scenes.digital_arrest;
  return `
    <svg width="68" height="62" viewBox="0 0 68 62" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="64" height="58" rx="14" fill="${s.bg}" stroke="#171B35" stroke-width="2.2"/>
      <!-- Phone outline on left -->
      <rect x="8" y="16" width="22" height="38" rx="5" fill="#171B35"/>
      <rect x="11" y="21" width="16" height="27" rx="3" fill="#FFF9FC"/>
      <circle cx="19" cy="51" r="1.5" fill="#FFF9FC"/>
      <!-- Speech bubble top -->
      <rect x="20" y="7" width="40" height="17" rx="8" fill="${s.bubbleFill}" stroke="#171B35" stroke-width="1.8"/>
      <text x="40" y="18.5" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="8.5" font-weight="800">${s.bubble}</text>
      <!-- Symbol bottom-right -->
      ${s.symbol}
    </svg>
  `;
}

export function getTrackerStepSvg(stepId) {
  const icons = {
    call_1930: `<circle cx="24" cy="24" r="20" fill="#D9F7EE" stroke="#171B35" stroke-width="2.2"/><path d="M16 14h5l2 5-3 2.5a11 11 0 0 0 6.5 6.5L29 25l5 2v5a3 3 0 0 1-3 3C19 35 13 29 13 17a3 3 0 0 1 3-3z" fill="#1E9E6A" stroke="#171B35" stroke-width="2"/>`,
    cybercrime_portal: `<circle cx="24" cy="24" r="20" fill="#F3F0FF" stroke="#171B35" stroke-width="2.2"/><rect x="12" y="15" width="24" height="17" rx="3" fill="#4263EB" stroke="#171B35" stroke-width="2"/><path d="M18 35h12" stroke="#171B35" stroke-width="2.4" stroke-linecap="round"/>`,
    call_bank: `<circle cx="24" cy="24" r="20" fill="#FCE7F3" stroke="#171B35" stroke-width="2.2"/><path d="M24 12l12 7H12l12-7zM14 21v10M21 21v10M27 21v10M34 21v10M12 33h24" fill="#E84D91" stroke="#171B35" stroke-width="2" stroke-linecap="round"/>`,
    change_pins: `<circle cx="24" cy="24" r="20" fill="#FFF3D1" stroke="#171B35" stroke-width="2.2"/><rect x="14" y="21" width="20" height="14" rx="4" fill="#E39A12" stroke="#171B35" stroke-width="2"/><path d="M18 21v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#171B35" stroke-width="2"/>`,
    save_evidence: `<circle cx="24" cy="24" r="20" fill="#E3F8FB" stroke="#171B35" stroke-width="2.2"/><rect x="14" y="13" width="20" height="22" rx="4" fill="#43C6D9" stroke="#171B35" stroke-width="2"/><path d="M19 20h10M19 25h10M19 30h6" stroke="#171B35" stroke-width="2" stroke-linecap="round"/>`,
    follow_up: `<circle cx="24" cy="24" r="20" fill="#F3F0FF" stroke="#171B35" stroke-width="2.2"/><path d="M15 15h18v18H15z" fill="#8957E5" stroke="#171B35" stroke-width="2"/><path d="M19 24l3.5 3.5 6.5-7" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    rbi_cms: `<circle cx="24" cy="24" r="20" fill="#FFE8EC" stroke="#171B35" stroke-width="2.2"/><path d="M24 12l10 4v7c0 6-4.2 10.5-10 13-5.8-2.5-10-7-10-13v-7l10-4z" fill="#FF8066" stroke="#171B35" stroke-width="2"/><path d="M20 24l3 3 5-6" fill="none" stroke="#171B35" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  return `
    <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      ${icons[stepId] || icons.call_1930}
    </svg>
  `;
}

export function getStoryStageSvg(index) {
  const stageColors = ["#FFF3D1", "#F3F0FF", "#FFE8EC", "#E3F8FB"];
  const labels = ["1. Hook", "2. Trust", "3. Pressure", "4. Ask"];
  const bg = stageColors[index % 4];
  const label = labels[index % 4];
  const shapes = [
    `<circle cx="48" cy="28" r="11" fill="#E39A12" stroke="#171B35" stroke-width="2"/><path d="M32 22l10 6-10 6z" fill="#171B35"/>`,
    `<rect x="28" y="16" width="40" height="24" rx="6" fill="#4263EB" stroke="#171B35" stroke-width="2"/><path d="M40 28l6 6 12-12" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    `<circle cx="48" cy="28" r="13" fill="#FF8066" stroke="#171B35" stroke-width="2"/><path d="M48 20v9l6 4" stroke="#171B35" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    `<rect x="26" y="15" width="44" height="26" rx="8" fill="#1E9E6A" stroke="#171B35" stroke-width="2"/><text x="48" y="33" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="14" font-weight="800">₹ / OTP</text>`,
  ];

  return `
    <svg width="96" height="56" viewBox="0 0 96 56" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="92" height="52" rx="14" fill="${bg}" stroke="#171B35" stroke-width="2.2"/>
      ${shapes[index % 4]}
    </svg>
  `;
}

export function getEmptyStateSvg(title = "Nothing saved yet") {
  return `
    <svg width="136" height="92" viewBox="0 0 136 92" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="14" width="92" height="62" rx="16" fill="#F3F0FF" stroke="#171B35" stroke-width="2.4"/>
      <path d="M22 38h48M22 50h34" stroke="#4263EB" stroke-width="3" stroke-linecap="round"/>
      <circle cx="30" cy="26" r="4" fill="#F5A6C8"/>
      <circle cx="42" cy="26" r="4" fill="#43C6D9"/>
      <!-- Saathi calm shield resting beside card -->
      <g transform="translate(76, 18)">
        <path d="M26 4L48 12v18c0 14-9 22-22 27-13-5-22-13-22-27V12L26 4z" fill="#4263EB" stroke="#171B35" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M26 10L42 16v14c0 10-6.5 16.5-16 20-9.5-3.5-16-10-16-20V16l16-6z" fill="#FFF9FC" stroke="#171B35" stroke-width="1.6"/>
        <circle cx="20" cy="26" r="2.6" fill="#171B35"/>
        <circle cx="32" cy="26" r="2.6" fill="#171B35"/>
        <path d="M21 33c3 3 7 3 10 0" fill="none" stroke="#171B35" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    </svg>
  `;
}
