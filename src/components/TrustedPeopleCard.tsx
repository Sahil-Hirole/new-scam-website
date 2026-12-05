import { TRUSTED_PERSON_COPY } from "../constants";
import { loadTrustedPeople, sanitizeTelHref } from "../lib/trustedContact";
import { PhoneIcon } from "./Icons";

interface TrustedPeopleCardProps {
  onManageTrusted?: () => void;
}

export function TrustedPeopleCard({ onManageTrusted }: TrustedPeopleCardProps) {
  const people = loadTrustedPeople();
  const callable = people.filter((p) => Boolean(sanitizeTelHref(p.phone)));

  return (
    <section className="fs-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <h3
            className="text-[22px] font-extrabold tracking-tight"
            style={{ color: "var(--ink)" }}
          >
            {TRUSTED_PERSON_COPY.title}
          </h3>
          <p className="font-bold" style={{ color: "var(--ink-2)" }}>
            {TRUSTED_PERSON_COPY.subtitle}
          </p>
        </div>

        {onManageTrusted && (
          <button
            type="button"
            onClick={onManageTrusted}
            className="fs-btn-secondary px-4 py-2 text-[0.9rem] cursor-pointer"
          >
            {callable.length > 0 ? "Edit" : "Add trusted person"}
          </button>
        )}
      </div>

      {callable.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {callable.map((person) => {
            const telHref = sanitizeTelHref(person.phone);
            const titleText = person.name.trim() || "Trusted person";
            const roleSuffix = person.relationship.trim()
              ? ` (${person.relationship.trim()})`
              : "";
            return (
              <a
                key={person.id}
                href={telHref}
                className="fs-btn-primary px-5 py-3 flex items-center justify-center gap-2.5 text-center"
              >
                <PhoneIcon className="w-5 h-5 shrink-0" />
                <span>
                  Call {titleText}
                  {roleSuffix}
                </span>
              </a>
            );
          })}
        </div>
      ) : (
        <p className="text-[0.95rem]" style={{ color: "var(--ink-2)" }}>
          {TRUSTED_PERSON_COPY.addPrompt}
        </p>
      )}
    </section>
  );
}
