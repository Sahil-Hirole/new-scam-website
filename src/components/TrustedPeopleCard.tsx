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
    <section className="rounded-2xl border border-[#D8E1EA] bg-white p-5 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <h3 className="text-[22px] font-bold tracking-tight text-[#0F1F2E]">
            {TRUSTED_PERSON_COPY.title}
          </h3>
          <p className="text-[#334155] font-bold">
            {TRUSTED_PERSON_COPY.subtitle}
          </p>
        </div>

        {onManageTrusted && (
          <button
            type="button"
            onClick={onManageTrusted}
            className="min-h-[52px] px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0B4F9E] border border-[#D8E1EA] font-bold text-[0.9rem] cursor-pointer transition-colors"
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
                className="min-h-[56px] px-5 py-3 rounded-xl bg-[#0B4F9E] hover:bg-[#093C7A] text-white font-bold flex items-center justify-center gap-2.5 text-center transition-colors"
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
        <p className="text-[#334155] text-[0.95rem]">
          {TRUSTED_PERSON_COPY.addPrompt}
        </p>
      )}
    </section>
  );
}
