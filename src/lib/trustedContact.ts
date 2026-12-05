export interface TrustedContact {
  name: string;
  phone: string;
  safeWord: string;
}

const TRUSTED_CONTACT_KEY = "scam-check-trusted-contact-v1";

export function loadTrustedContact(): TrustedContact {
  try {
    const raw = window.localStorage.getItem(TRUSTED_CONTACT_KEY);
    if (!raw) return { name: "", phone: "", safeWord: "" };
    const parsed = JSON.parse(raw) as Partial<TrustedContact>;
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      safeWord: typeof parsed.safeWord === "string" ? parsed.safeWord : "",
    };
  } catch {
    return { name: "", phone: "", safeWord: "" };
  }
}

export function saveTrustedContact(contact: TrustedContact): void {
  try {
    window.localStorage.setItem(
      TRUSTED_CONTACT_KEY,
      JSON.stringify({
        name: contact.name.trim().slice(0, 60),
        phone: contact.phone.trim().slice(0, 24),
        safeWord: contact.safeWord.trim().slice(0, 40),
      })
    );
  } catch {
    // App continues working if localStorage is unavailable
  }
}

export function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^+\d]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}
