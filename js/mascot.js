// Inline SVG illustrations for Ruko owl mascot and scam cards (zero external image dependencies).

export function getOwlSvg(expression = "calm", size = 72, label = "Ruko the owl") {
  const aria = label
    ? `role="img" aria-label="${label}"`
    : `aria-hidden="true"`;

  let eyes = `
    <circle cx="38" cy="44" r="9" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.5"/>
    <circle cx="62" cy="44" r="9" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.5"/>
    <circle cx="39" cy="44" r="4.2" fill="#1E1B4B"/>
    <circle cx="61" cy="44" r="4.2" fill="#1E1B4B"/>
    <circle cx="40.5" cy="42.5" r="1.4" fill="#FFFFFF"/>
    <circle cx="62.5" cy="42.5" r="1.4" fill="#FFFFFF"/>
  `;
  let brows = "";
  let badge = `<circle cx="50" cy="74" r="9" fill="#0FB5AE" stroke="#1E1B4B" stroke-width="2"/>
               <path d="M46 74l3 3 5-6" stroke="#FFFFFF" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  let bodyColor = "#4338CA";
  let bellyColor = "#EDE9FE";

  if (expression === "alert") {
    bodyColor = "#B91C1C";
    bellyColor = "#FFE8EC";
    brows = `
      <path d="M29 33l15 5" stroke="#FFB020" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M71 33l-15 5" stroke="#FFB020" stroke-width="3.2" stroke-linecap="round"/>
    `;
    eyes = `
      <circle cx="38" cy="45" r="9.5" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.5"/>
      <circle cx="62" cy="45" r="9.5" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.5"/>
      <circle cx="38" cy="45" r="4.5" fill="#1E1B4B"/>
      <circle cx="62" cy="45" r="4.5" fill="#1E1B4B"/>
    `;
    badge = `<circle cx="50" cy="74" r="10" fill="#FFB020" stroke="#1E1B4B" stroke-width="2"/>
             <path d="M50 68v7" stroke="#1E1B4B" stroke-width="2.8" stroke-linecap="round"/>
             <circle cx="50" cy="79" r="1.7" fill="#1E1B4B"/>`;
  } else if (expression === "happy") {
    bodyColor = "#0D736E";
    bellyColor = "#D9F7EE";
    eyes = `
      <path d="M31 46c2-5 12-5 14 0" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M55 46c2-5 12-5 14 0" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round"/>
    `;
    badge = `<circle cx="50" cy="74" r="9" fill="#1E9E6A" stroke="#FFFFFF" stroke-width="2"/>
             <path d="M45 74l4 4 7-7" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" ${aria} xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="52" r="42" fill="${bellyColor}" opacity="0.55"/>
      <path d="M26 24l12 10h24l12-10-4 20c5 7 7 17 5 27-3 12-13 18-25 18s-22-6-25-18c-2-10 0-20 5-27l-4-20z" fill="${bodyColor}" stroke="#1E1B4B" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="50" cy="67" rx="20" ry="18" fill="${bellyColor}" stroke="#1E1B4B" stroke-width="2.2"/>
      ${brows}
      ${eyes}
      <polygon points="50,49 45,56 55,56" fill="#FFB020" stroke="#1E1B4B" stroke-width="2" stroke-linejoin="round"/>
      ${badge}
      <path d="M34 89h9M57 89h9" stroke="#FFB020" stroke-width="3.5" stroke-linecap="round"/>
    </svg>
  `;
}

export function getHeroSceneSvg() {
  return `
    <svg viewBox="0 0 360 250" width="100%" height="auto" role="img" aria-label="Ruko the owl holding up a calm pause hand next to a fake police video call on a phone" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="8" width="344" height="234" rx="24" fill="#FFFAF0" stroke="#1E1B4B" stroke-width="3"/>
      <circle cx="282" cy="64" r="44" fill="#D9F7EE"/>
      <circle cx="96" cy="184" r="38" fill="#EDE9FE"/>

      <!-- Phone showing fake police video call -->
      <rect x="34" y="28" width="126" height="194" rx="20" fill="#1E1B4B"/>
      <rect x="42" y="42" width="110" height="156" rx="12" fill="#FFE8EC"/>
      <rect x="42" y="42" width="110" height="28" rx="8" fill="#D92D45"/>
      <text x="97" y="61" text-anchor="middle" fill="#FFFFFF" font-family="Baloo 2, sans-serif" font-size="13" font-weight="700">FAKE POLICE</text>
      <circle cx="97" cy="108" r="24" fill="#FDE68A" stroke="#1E1B4B" stroke-width="2.5"/>
      <path d="M77 92h40l-4-10H81z" fill="#1E1B4B"/>
      <path d="M68 164c4-18 18-26 29-26s25 8 29 26" fill="#312E81" stroke="#1E1B4B" stroke-width="2.5"/>
      <rect x="52" y="170" width="90" height="20" rx="10" fill="#D92D45"/>
      <text x="97" y="184" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="10" font-weight="700">PAY NOW!</text>

      <!-- Red diagonal stop bar over phone -->
      <line x1="30" y1="196" x2="164" y2="54" stroke="#D92D45" stroke-width="8" stroke-linecap="round"/>

      <!-- Calm hand + Pause Shield -->
      <rect x="182" y="34" width="146" height="58" rx="18" fill="#0FB5AE" stroke="#1E1B4B" stroke-width="3"/>
      <text x="255" y="61" text-anchor="middle" fill="#FFFFFF" font-family="Baloo 2, sans-serif" font-size="20" font-weight="800">RUKO!</text>
      <text x="255" y="80" text-anchor="middle" fill="#1E1B4B" font-family="sans-serif" font-size="12" font-weight="700">Pause for 60s</text>

      <!-- Friendly Owl blocking scam -->
      <g transform="translate(205, 102)">
        <path d="M18 14l14 12h36l14-12-5 24c6 9 8 20 5 33-4 15-16 22-32 22s-28-7-32-22c-3-13-1-24 5-33l-5-24z" fill="#4338CA" stroke="#1E1B4B" stroke-width="3"/>
        <ellipse cx="50" cy="64" rx="24" ry="21" fill="#D9F7EE" stroke="#1E1B4B" stroke-width="2.2"/>
        <circle cx="37" cy="39" r="9.5" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.5"/>
        <circle cx="63" cy="39" r="9.5" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.5"/>
        <circle cx="38" cy="39" r="4.2" fill="#1E1B4B"/>
        <circle cx="62" cy="39" r="4.2" fill="#1E1B4B"/>
        <polygon points="50,45 45,52 55,52" fill="#FFB020" stroke="#1E1B4B" stroke-width="2"/>
        <path d="M44 70l5 5 9-10" stroke="#0A7470" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>
  `;
}

export function getScamIconSvg(id) {
  const icons = {
    digital_arrest: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="32" rx="8" fill="#FFE8EC" stroke="#1E1B4B" stroke-width="2.5"/><circle cx="24" cy="22" r="7" fill="#FFB020" stroke="#1E1B4B" stroke-width="2"/><path d="M14 36c2-6 18-6 20 0" fill="#1E1B4B"/><path d="M35 12l-6 6" stroke="#D92D45" stroke-width="3" stroke-linecap="round"/></svg>`,
    kyc: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="12" width="36" height="24" rx="6" fill="#FFF3D1" stroke="#1E1B4B" stroke-width="2.5"/><rect x="11" y="18" width="12" height="8" rx="2" fill="#FFB020" stroke="#1E1B4B" stroke-width="1.8"/><path d="M27 20h10M27 26h8" stroke="#1E1B4B" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    courier: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="14" width="32" height="24" rx="6" fill="#EDE9FE" stroke="#1E1B4B" stroke-width="2.5"/><path d="M8 21h32M24 14v24" stroke="#1E1B4B" stroke-width="2.4"/></svg>`,
    job: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="15" width="32" height="23" rx="6" fill="#D9F7EE" stroke="#1E1B4B" stroke-width="2.5"/><path d="M18 15v-4h12v4" fill="none" stroke="#1E1B4B" stroke-width="2.5"/><circle cx="24" cy="27" r="4" fill="#FFB020" stroke="#1E1B4B" stroke-width="2"/></svg>`,
    investment: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="32" rx="8" fill="#FFF3D1" stroke="#1E1B4B" stroke-width="2.5"/><path d="M12 31l8-8 6 5 10-12" fill="none" stroke="#D92D45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cloned_voice: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="18" y="8" width="12" height="20" rx="6" fill="#EDE9FE" stroke="#1E1B4B" stroke-width="2.5"/><path d="M12 22a12 12 0 0 0 24 0M24 34v6M17 40h14" fill="none" stroke="#1E1B4B" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    fake_qr: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="8" width="32" height="32" rx="6" fill="#FFE8EC" stroke="#1E1B4B" stroke-width="2.5"/><rect x="13" y="13" width="8" height="8" fill="#1E1B4B"/><rect x="27" y="13" width="8" height="8" fill="#1E1B4B"/><rect x="13" y="27" width="8" height="8" fill="#1E1B4B"/><rect x="27" y="27" width="8" height="8" fill="#D92D45"/></svg>`,
    lottery: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16" fill="#FFF3D1" stroke="#1E1B4B" stroke-width="2.5"/><path d="M24 14l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFB020" stroke="#1E1B4B" stroke-width="2"/></svg>`,
    otp: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="18" width="28" height="20" rx="6" fill="#FFE8EC" stroke="#1E1B4B" stroke-width="2.5"/><path d="M16 18v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#1E1B4B" stroke-width="2.5"/><circle cx="24" cy="28" r="3" fill="#D92D45"/></svg>`,
    customer_care: `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10h6l3 7-4 3a14 14 0 0 0 9 9l3-4 7 3v6a4 4 0 0 1-4 4C20 38 10 28 10 14a4 4 0 0 1 4-4z" fill="#D9F7EE" stroke="#1E1B4B" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
  };
  return icons[id] || icons.digital_arrest;
}

export function getStoryStageSvg(index) {
  const stageColors = ["#FFF3D1", "#EDE9FE", "#FFE8EC", "#D9F7EE"];
  const labels = ["1. Hook", "2. Trust", "3. Pressure", "4. Ask"];
  const bg = stageColors[index % 4];
  const label = labels[index % 4];
  const shapes = [
    `<circle cx="48" cy="28" r="11" fill="#FFB020" stroke="#1E1B4B" stroke-width="2"/><path d="M32 22l10 6-10 6z" fill="#1E1B4B"/>`,
    `<rect x="28" y="16" width="40" height="24" rx="6" fill="#3B6CF6" stroke="#1E1B4B" stroke-width="2"/><path d="M40 28l6 6 12-12" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    `<circle cx="48" cy="28" r="13" fill="#FF5A4F" stroke="#1E1B4B" stroke-width="2"/><path d="M48 20v9l6 4" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    `<rect x="26" y="15" width="44" height="26" rx="8" fill="#1E9E6A" stroke="#1E1B4B" stroke-width="2"/><text x="48" y="33" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="14" font-weight="800">₹ / OTP</text>`,
  ];

  return `
    <svg width="96" height="56" viewBox="0 0 96 56" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="92" height="52" rx="14" fill="${bg}" stroke="#1E1B4B" stroke-width="2.2"/>
      ${shapes[index % 4]}
    </svg>
  `;
}

export function getEmptyStateSvg(title = "Nothing saved yet") {
  return `
    <svg width="110" height="84" viewBox="0 0 110 84" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="14" width="90" height="58" rx="16" fill="#EDE9FE" stroke="#1E1B4B" stroke-width="2.5"/>
      <path d="M26 36h58M26 48h38" stroke="#1E1B4B" stroke-width="3" stroke-linecap="round"/>
      <circle cx="84" cy="20" r="12" fill="#0FB5AE" stroke="#1E1B4B" stroke-width="2.2"/>
      <path d="M79 20l4 4 6-7" stroke="#FFFFFF" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </svg>
  `;
}
