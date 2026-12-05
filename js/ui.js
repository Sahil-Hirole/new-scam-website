// Shared UI chrome: scroll-shrinking header, mobile drawer, 60-second Ruko Pause modal,
// floating Call 1930 + Ruko dock, hero pattern injection, scroll reveal, footer, and toasts.

import { NAV_PAGES } from "./config.js";
import { getSaathiSvg, getHeroPatternSvg } from "./mascot.js";
import { getPreferences, savePreferences, getTrustedContacts } from "./storage.js";
import { speakText, stopSpeaking } from "./speech.js";

let toastTimer = null;

export function showToast(message) {
  let toast = document.getElementById("ruko-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "ruko-toast";
    toast.className = "toast-pill";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

export async function copyToClipboard(text, successMsg = "Copied to clipboard.") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
    return true;
  } catch {
    showToast("Copy did not work here. Please select the text and copy.");
    return false;
  }
}

export function launchConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const wrap = document.createElement("div");
  wrap.className = "confetti-burst";
  wrap.setAttribute("aria-hidden", "true");
  const colors = ["#4263EB", "#8957E5", "#F5A6C8", "#43C6D9", "#FF8066", "#1E9E6A", "#E39A12"];
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${8 + Math.random() * 84}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    wrap.appendChild(piece);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 1500);
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function activateFocusTrap(modalEl, onEscapeClose) {
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const getFocusable = () =>
    Array.from(modalEl.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (el) => !el.hasAttribute("hidden") && el.offsetParent !== null
    );

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (onEscapeClose) onEscapeClose();
      return;
    }
    if (e.key !== "Tab") return;
    const focusables = getFocusable();
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  document.addEventListener("keydown", handleKeyDown);
  const initial = getFocusable()[0];
  if (initial) initial.focus();

  return function releaseFocusTrap() {
    document.removeEventListener("keydown", handleKeyDown);
    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus();
    }
  };
}

function applyPreferencesToDom(prefs) {
  document.documentElement.setAttribute("data-text-size", prefs.textSize);
  document.documentElement.setAttribute(
    "data-high-contrast",
    prefs.highContrast ? "true" : "false"
  );
  document.documentElement.setAttribute(
    "data-simple-mode",
    prefs.simpleMode ? "true" : "false"
  );
  document.querySelectorAll("[data-size-choice]").forEach((btn) => {
    btn.setAttribute(
      "aria-pressed",
      btn.getAttribute("data-size-choice") === prefs.textSize ? "true" : "false"
    );
  });
  document.querySelectorAll("[data-contrast-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", prefs.highContrast ? "true" : "false");
  });
  document.querySelectorAll("[data-simple-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", prefs.simpleMode ? "true" : "false");
  });
}

function renderPauseModal() {
  if (document.getElementById("ruko-pause-modal")) return;

  const modal = document.createElement("div");
  modal.id = "ruko-pause-modal";
  modal.className = "pause-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "pause-modal-title");
  modal.hidden = true;

  modal.innerHTML = `
    <div class="pause-dialog">
      <div class="pause-header">
        <div>
          <h2 id="pause-modal-title">Ruko. Take 60 seconds.</h2>
          <p>Scams work by rushing you. Breathe slowly before you decide.</p>
        </div>
        <button type="button" class="btn btn-outline" id="pause-close-btn" aria-label="Close Pause screen" style="min-height:52px; padding:8px 16px;">Close</button>
      </div>
      <div class="pause-body">
        <div class="breathe-stage">
          <div class="breathe-circle" aria-hidden="true">
            ${getSaathiSvg("calm", 78, "")}
          </div>
          <p id="pause-breath-cue" style="font-weight:700; margin:0;">Breathe in slowly... breathe out slowly...</p>
          <p class="tabular-nums" style="margin:0; font-weight:700; color:var(--teal-dark);">
            Pause timer: <span id="pause-seconds">60</span>s
          </p>
        </div>

        <div class="stack-sm" id="pause-questions">
          <div class="pause-question-card">
            <strong>1. Are they rushing you?</strong>
            <div class="yes-no-row">
              <button type="button" class="yn-btn" data-pq="0" data-choice="yes" aria-pressed="false">Yes</button>
              <button type="button" class="yn-btn" data-pq="0" data-choice="no" aria-pressed="false">No</button>
            </div>
          </div>
          <div class="pause-question-card">
            <strong>2. Are they asking for money, OTP or a PIN?</strong>
            <div class="yes-no-row">
              <button type="button" class="yn-btn" data-pq="1" data-choice="yes" aria-pressed="false">Yes</button>
              <button type="button" class="yn-btn" data-pq="1" data-choice="no" aria-pressed="false">No</button>
            </div>
          </div>
          <div class="pause-question-card">
            <strong>3. Did they say don't tell anyone?</strong>
            <div class="yes-no-row">
              <button type="button" class="yn-btn" data-pq="2" data-choice="yes" aria-pressed="false">Yes</button>
              <button type="button" class="yn-btn" data-pq="2" data-choice="no" aria-pressed="false">No</button>
            </div>
          </div>
        </div>

        <div id="pause-result-box" class="card section-gap" hidden></div>

        <div class="row-wrap section-gap">
          <button type="button" class="btn btn-outline" id="pause-read-btn">Read aloud</button>
          <a href="check.html" class="btn btn-primary">Check a message</a>
          <a href="call.html" class="btn btn-outline">I'm on a call</a>
          <a href="circle.html" class="btn btn-family" id="pause-trust-link">Call someone you trust</a>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  let timerId = null;
  let breathId = null;
  let remaining = 60;
  const answers = [null, null, null];

  const secondsEl = modal.querySelector("#pause-seconds");
  const breathCueEl = modal.querySelector("#pause-breath-cue");
  const resultBox = modal.querySelector("#pause-result-box");
  const trustLink = modal.querySelector("#pause-trust-link");

  function refreshTrustLink() {
    const contacts = getTrustedContacts();
    if (contacts.length > 0 && contacts[0].phone) {
      trustLink.textContent = `Call ${contacts[0].name || "trusted person"}`;
      trustLink.setAttribute("href", `tel:${contacts[0].phone.replace(/[^\d+]/g, "")}`);
    } else {
      trustLink.textContent = "Call someone you trust";
      trustLink.setAttribute("href", "circle.html");
    }
  }

  function updatePauseResult() {
    const yesCount = answers.filter((a) => a === "yes").length;
    const answeredCount = answers.filter((a) => a !== null).length;

    if (yesCount >= 2) {
      resultBox.hidden = false;
      resultBox.className = "card section-gap verdict-card-high";
      resultBox.innerHTML = `
        <h3>Very likely a scam.</h3>
        <p><strong>Do not pay. Do not share OTP. Call 1930.</strong></p>
        <div class="row-wrap">
          <a href="tel:1930" class="btn btn-safe btn-pulse-1930">Call 1930</a>
          <a href="rescue.html" class="btn btn-outline">Open Rescue Plan</a>
        </div>
      `;
    } else if (answeredCount >= 1) {
      resultBox.hidden = false;
      resultBox.className = "card section-gap card-mint";
      resultBox.innerHTML = `
        <h3>Slow down. Verify before you pay.</h3>
        <p>Never send money or share an OTP while someone is rushing you. Check with a family member or use Check It.</p>
      `;
    } else {
      resultBox.hidden = true;
    }
  }

  modal.querySelectorAll(".yn-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-pq"));
      const choice = btn.getAttribute("data-choice");
      answers[idx] = choice;
      modal.querySelectorAll(`.yn-btn[data-pq="${idx}"]`).forEach((sib) => {
        sib.setAttribute("aria-pressed", sib === btn ? "true" : "false");
      });
      updatePauseResult();
    });
  });

  modal.querySelector("#pause-read-btn").addEventListener("click", () => {
    speakText(
      "Ruko. Pause for 60 seconds. Scams work by rushing you. Breathe in slowly, and breathe out slowly. Ask yourself: are they rushing you? Are they asking for money, OTP or a PIN? Did they say do not tell anyone? If yes, hang up and call 1930."
    );
  });

  let releaseTrap = null;

  function closeModal() {
    modal.hidden = true;
    clearInterval(timerId);
    clearInterval(breathId);
    stopSpeaking();
    if (releaseTrap) {
      releaseTrap();
      releaseTrap = null;
    }
  }

  modal.querySelector("#pause-close-btn").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  window.openRukoPause = function openRukoPause() {
    remaining = 60;
    secondsEl.textContent = "60";
    refreshTrustLink();
    modal.hidden = false;

    clearInterval(timerId);
    clearInterval(breathId);
    let inhale = true;
    breathCueEl.textContent = "Breathe in slowly (4 seconds)...";
    breathId = setInterval(() => {
      inhale = !inhale;
      breathCueEl.textContent = inhale
        ? "Breathe in slowly (4 seconds)..."
        : "Breathe out slowly (4 seconds)...";
    }, 4000);

    timerId = setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      secondsEl.textContent = String(remaining);
      if (remaining === 0) {
        clearInterval(timerId);
        breathCueEl.textContent = "60 seconds done. Now check calmly.";
      }
    }, 1000);

    if (releaseTrap) releaseTrap();
    releaseTrap = activateFocusTrap(modal, closeModal);
  };
}

export function openPauseModal() {
  if (typeof window.openRukoPause === "function") {
    window.openRukoPause();
  }
}

function attachButtonRipple() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "btn-ripple";
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${(e.clientX || rect.left + rect.width / 2) - rect.left - size / 2}px`;
    ripple.style.top = `${(e.clientY || rect.top + rect.height / 2) - rect.top - size / 2}px`;
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 550);
  });
}

function decorateHeroContainers() {
  const heroBox = document.querySelector(".hero-box");
  if (heroBox && !heroBox.querySelector(".hero-deco-svg")) {
    heroBox.insertAdjacentHTML("afterbegin", getHeroPatternSvg());
  }

  const firstSection = document.querySelector("#main-content .container > section:first-child");
  if (firstSection && !firstSection.classList.contains("hero-box")) {
    firstSection.classList.add("hero-subpage");
    if (!firstSection.querySelector(".hero-deco-svg")) {
      firstSection.insertAdjacentHTML("afterbegin", getHeroPatternSvg());
    }
  }
}

function initScrollRevealAndStickyHeader(headerEl) {
  if (headerEl) {
    const syncScroll = () => {
      headerEl.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", syncScroll, { passive: true });
    syncScroll();
  }

  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) {
    return;
  }

  document.documentElement.classList.add("js-reveal-ready");
  const sections = Array.from(document.querySelectorAll("#main-content .section-gap"));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  sections.forEach((sec) => {
    const rect = sec.getBoundingClientRect();
    sec.classList.add("reveal-section");
    if (rect.top < window.innerHeight * 0.92) {
      sec.classList.add("is-visible");
    } else {
      observer.observe(sec);
    }
  });
}

export function initSharedChrome(activePageId) {
  const prefs = getPreferences();
  applyPreferencesToDom(prefs);

  // Skip link
  if (!document.querySelector(".skip-link")) {
    const skip = document.createElement("a");
    skip.href = "#main-content";
    skip.className = "skip-link";
    skip.textContent = "Skip to main content";
    document.body.prepend(skip);
  }

  const headerMount = document.getElementById("site-header");
  if (headerMount) {
    const desktopLinks = NAV_PAGES.map(
      (p) =>
        `<a class="nav-link ${p.id === activePageId ? "is-active" : ""}" href="${p.href}">${p.label}</a>`
    ).join("");

    const mobileLinks = NAV_PAGES.map(
      (p) =>
        `<a class="mobile-nav-link ${p.id === activePageId ? "is-active" : ""}" href="${p.href}">${p.label}</a>`
    ).join("");

    headerMount.className = "site-header";
    headerMount.innerHTML = `
      <div class="container">
        <div class="header-bar">
          <a href="index.html" class="brand-link" aria-label="Ruko Home">
            ${getSaathiSvg("calm", 44, "")}
            <span class="brand-wordmark">
              <span class="brand-title">Ruko</span>
              <span class="brand-sub">Pause. Check. Stay safe.</span>
            </span>
          </a>

          <nav class="desktop-nav" aria-label="Main pages">
            ${desktopLinks}
          </nav>

          <div class="header-actions">
            <div class="a11y-strip" role="group" aria-label="Text size, contrast, and simple mode">
              <button type="button" class="a11y-btn" data-size-choice="A-" aria-pressed="false" aria-label="Smaller text size">A-</button>
              <button type="button" class="a11y-btn" data-size-choice="A" aria-pressed="true" aria-label="Normal text size">A</button>
              <button type="button" class="a11y-btn" data-size-choice="A+" aria-pressed="false" aria-label="Larger text size">A+</button>
              <button type="button" class="a11y-btn" data-contrast-toggle="true" aria-pressed="false" aria-label="High contrast mode">Contrast</button>
              <button type="button" class="a11y-btn" data-simple-toggle="true" aria-pressed="false" aria-label="Simple reading mode">Simple</button>
            </div>
            <button type="button" class="header-ruko-btn" data-open-pause="true">RUKO</button>
            <a href="tel:1930" class="header-call-btn">Call 1930</a>
            <button type="button" class="menu-toggle-btn" id="mobile-menu-btn" aria-expanded="false" aria-controls="mobile-nav-drawer">Menu</button>
          </div>
        </div>
      </div>

      <div id="mobile-nav-drawer" class="mobile-drawer" hidden>
        <div class="container">
          <nav class="mobile-nav-grid" aria-label="Mobile menu">
            ${mobileLinks}
          </nav>
          <div class="mobile-a11y-row">
            <span style="font-weight:700; font-size:0.9rem;">Text size:</span>
            <button type="button" class="a11y-btn" data-size-choice="A-" aria-pressed="false" aria-label="Smaller text size">A-</button>
            <button type="button" class="a11y-btn" data-size-choice="A" aria-pressed="true" aria-label="Normal text size">A</button>
            <button type="button" class="a11y-btn" data-size-choice="A+" aria-pressed="false" aria-label="Larger text size">A+</button>
            <button type="button" class="a11y-btn" data-contrast-toggle="true" aria-pressed="false">High contrast</button>
            <button type="button" class="a11y-btn" data-simple-toggle="true" aria-pressed="false">Simple mode</button>
          </div>
        </div>
      </div>
    `;

    const menuBtn = headerMount.querySelector("#mobile-menu-btn");
    const drawer = headerMount.querySelector("#mobile-nav-drawer");
    menuBtn.addEventListener("click", () => {
      const nextOpen = drawer.hidden;
      drawer.hidden = !nextOpen;
      menuBtn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    });
  }

  const footerMount = document.getElementById("site-footer");
  if (footerMount) {
    const footerNav = NAV_PAGES.map(
      (p) => `<li><a href="${p.href}">${p.label}</a></li>`
    ).join("");

    footerMount.className = "site-footer";
    footerMount.innerHTML = `
      <div class="container footer-grid">
        <div>
          <div class="row-wrap" style="margin-bottom:10px;">
            ${getSaathiSvg("happy", 56, "")}
            <div>
              <h2 style="margin:0;">Ruko</h2>
              <p style="margin:0; font-size:0.95rem;">Pause. Check. Stay safe. Guided by Saathi.</p>
            </div>
          </div>
          <p style="font-size:0.9rem;">
            Ruko gives guidance, not a legal verdict. AI can be wrong. If you lost money, call 1930 now.
          </p>
        </div>
        <div>
          <h3>Pages</h3>
          <ul class="footer-links">${footerNav}</ul>
        </div>
        <div>
          <h3>Official India Help</h3>
          <p style="margin-bottom:8px;">National Cybercrime Helpline: <a href="tel:1930"><strong>1930</strong></a></p>
          <p style="margin-bottom:8px;">Report online: <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer"><strong>cybercrime.gov.in</strong></a></p>
          <p style="margin-bottom:0;">RBI Complaints: <a href="https://cms.rbi.org.in" target="_blank" rel="noopener noreferrer"><strong>cms.rbi.org.in</strong></a></p>
        </div>
      </div>
    `;
  }

  // Floating Call 1930 (mobile) + Ruko Pause button
  if (!document.querySelector(".floating-ruko-wrap")) {
    const floatWrap = document.createElement("div");
    floatWrap.className = "floating-ruko-wrap";
    floatWrap.innerHTML = `
      <a href="tel:1930" class="floating-call-btn" aria-label="Call 1930 cybercrime helpline">
        <span>Call 1930</span>
      </a>
      <button type="button" class="floating-ruko-btn" data-open-pause="true" aria-label="Press Ruko to pause for 60 seconds">
        <span>RUKO</span>
      </button>
    `;
    document.body.appendChild(floatWrap);
  }

  renderPauseModal();
  applyPreferencesToDom(prefs);
  decorateHeroContainers();
  initScrollRevealAndStickyHeader(headerMount);

  // Bind text size + high contrast + simple mode buttons across header and drawer
  document.querySelectorAll("[data-size-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const size = btn.getAttribute("data-size-choice");
      const next = savePreferences({ textSize: size });
      applyPreferencesToDom(next);
    });
  });

  document.querySelectorAll("[data-contrast-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = getPreferences();
      const next = savePreferences({ highContrast: !current.highContrast });
      applyPreferencesToDom(next);
    });
  });

  document.querySelectorAll("[data-simple-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = getPreferences();
      const next = savePreferences({ simpleMode: !current.simpleMode });
      applyPreferencesToDom(next);
    });
  });

  document.querySelectorAll("[data-open-pause]").forEach((btn) => {
    btn.addEventListener("click", () => openPauseModal());
  });

  attachButtonRipple();
  registerOfflineWorkerAndStatus();
}

function registerOfflineWorkerAndStatus() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted previews
      });
    });
  }

  const updateOfflineBadge = () => {
    let badge = document.getElementById("ruko-offline-banner");
    if (!navigator.onLine) {
      if (!badge) {
        badge = document.createElement("div");
        badge.id = "ruko-offline-banner";
        badge.setAttribute("role", "status");
        badge.className = "urgent-banner";
        badge.style.margin = "12px auto 0";
        badge.style.maxWidth = "1112px";
        badge.textContent = "You are offline — offline scam rules and saved tools still work.";
        document.getElementById("main-content")?.prepend(badge);
      }
    } else if (badge) {
      badge.remove();
    }
  };

  window.addEventListener("online", updateOfflineBadge);
  window.addEventListener("offline", updateOfflineBadge);
  updateOfflineBadge();

  let deferredInstall = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e;
    const footer = document.querySelector(".footer-grid > div:last-child");
    if (footer && !document.getElementById("pwa-install-btn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "pwa-install-btn";
      btn.className = "btn btn-saffron";
      btn.style.marginTop = "12px";
      btn.textContent = "Install Ruko app";
      btn.addEventListener("click", async () => {
        if (!deferredInstall) return;
        await deferredInstall.prompt();
        await deferredInstall.userChoice;
        deferredInstall = null;
        btn.remove();
      });
      footer.appendChild(btn);
    }
  });
}
