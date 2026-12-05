import { maskSensitiveData } from "./rules";
import type { TrustedPerson } from "../types";

const TRUSTED_PEOPLE_KEY = "scam-check-trusted-people-v2";
const LEGACY_TRUSTED_CONTACT_KEY = "scam-check-trusted-contact-v1";
export const MAX_TRUSTED_PEOPLE = 2;

function sanitizePerson(input: Partial<TrustedPerson>, index: number): TrustedPerson {
  const safeName = maskSensitiveData(
    typeof input.name === "string" ? input.name : ""
  ).maskedText
    .trim()
    .slice(0, 60);
  const safePhone =
    typeof input.phone === "string"
      ? input.phone.replace(/[^+\d\s-]/g, "").trim().slice(0, 24)
      : "";
  const safeRelationship = maskSensitiveData(
    typeof input.relationship === "string" ? input.relationship : ""
  ).maskedText
    .trim()
    .slice(0, 40);

  return {
    id:
      typeof input.id === "string" && input.id.trim()
        ? input.id.trim()
        : `trusted-${index + 1}`,
    name: safeName,
    phone: safePhone,
    relationship: safeRelationship,
  };
}

export function loadTrustedPeople(): TrustedPerson[] {
  try {
    const raw = window.localStorage.getItem(TRUSTED_PEOPLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .slice(0, MAX_TRUSTED_PEOPLE)
          .map((item, idx) => sanitizePerson((item ?? {}) as Partial<TrustedPerson>, idx))
          .filter((p) => Boolean(p.name || p.phone || p.relationship));
      }
    }

    // Migrate name/phone only from legacy single-contact storage (never migrate safeWord)
    const legacyRaw = window.localStorage.getItem(LEGACY_TRUSTED_CONTACT_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { name?: string; phone?: string };
      window.localStorage.removeItem(LEGACY_TRUSTED_CONTACT_KEY);
      const migrated = sanitizePerson(
        { id: "trusted-1", name: legacy.name ?? "", phone: legacy.phone ?? "", relationship: "" },
        0
      );
      if (migrated.name || migrated.phone) {
        saveTrustedPeople([migrated]);
        return [migrated];
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveTrustedPeople(people: TrustedPerson[]): TrustedPerson[] {
  const cleaned = people
    .slice(0, MAX_TRUSTED_PEOPLE)
    .map((p, idx) => sanitizePerson(p, idx))
    .filter((p) => Boolean(p.name || p.phone || p.relationship));

  try {
    window.localStorage.setItem(TRUSTED_PEOPLE_KEY, JSON.stringify(cleaned));
    window.localStorage.removeItem(LEGACY_TRUSTED_CONTACT_KEY);
  } catch {
    // App continues working if localStorage is unavailable
  }

  return cleaned;
}

export function loadPrimaryTrustedPerson(): TrustedPerson | null {
  const list = loadTrustedPeople();
  return list.find((p) => Boolean(sanitizeTelHref(p.phone))) ?? list[0] ?? null;
}

export function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^+\d]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}
