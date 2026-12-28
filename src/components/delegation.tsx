import { CopyButton } from "@/components/client";
import { DateText, External } from "@/components/ui";
import type { Legislator } from "@/generated/prisma/client";
import { today } from "@/lib/format";
import type { Delegation } from "@/lib/representatives";
import { STATES } from "@/lib/states";

const tel = (p: string) => `tel:+1${p.replace(/\D/g, "").slice(-10)}`;

function Member({ m }: { m: Legislator }) {
  const role = m.chamber === "senate" ? "U.S. Senator" : ["DC", "PR", "GU", "VI", "AS", "MP"].includes(m.state) ? (m.state === "PR" ? "Resident Commissioner" : "Delegate to the U.S. House") : m.district ? `U.S. Representative, District ${m.district}` : "U.S. Representative, at large";
  const form = m.contactFormUrl ?? m.websiteUrl;
  const ended = m.termEndsAt < today();
  return (
    <li className="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[1fr_auto] md:items-center">
      <div>
        <h4 className="text-[1.350rem]">{m.name}</h4>
        <p className="text-muted">{role} · {m.party}</p>
        {ended && <p className="mt-1 font-semibold text-caution">This term ended on <DateText date={m.termEndsAt} />. Check the official directory below.</p>}
      </div>
      {!ended && (
        <div className="flex flex-wrap gap-2.5">
          {m.phone && <a className="btn btn-sm" href={tel(m.phone)}>Call {m.phone}</a>}
          {form && <External href={form} className="btn btn-quiet btn-sm">{m.contactFormUrl ? "Email by official form" : "Official site and email form"}</External>}
          <CopyButton label="Copy details" text={[m.name, role, m.phone, form, m.office].filter(Boolean).join("\n")} />
        </div>
      )}
    </li>
  );
}

/** The people who represent one state, and one county in it if chosen. */
export function DelegationView({ state: st, county, data }: { state: string; county?: string; data: Delegation }) {
  const found = data.counties.find((c) => c[0] === county);
  const place = found && { countyName: found[1] };
  const districts = found?.[2] ?? [];
  const senators = data.members.filter((m) => m.chamber === "senate");
  const house = place ? data.members.filter((m) => m.chamber === "house" && districts.includes(m.district ?? 0)) : [];
  const vacant = districts.filter((d) => !house.some((h) => (h.district ?? 0) === d));
  return (
        <div className="mt-9 grid gap-10">
          <div>
            <h3 className="text-xl">Your senators</h3>
            {senators.length ? <ul className="rule-list mt-3">{senators.map((m) => <Member key={m.id} m={m} />)}</ul> : <p className="mt-2 text-muted">{STATES[st]} has no voting senators in Congress.</p>}
          </div>
          <div>
            <h3 className="text-xl">{place ? (districts.length > 1 ? `Representatives for ${place.countyName}` : "Your representative") : "Your representative"}</h3>
            {!place && <p className="mt-2 text-muted">Choose a county to see your representative.</p>}
            {place && districts.length > 1 && <p className="mt-2 max-w-[64ch] text-muted">{place.countyName} is divided between {districts.length} congressional districts, and only one of these people represents you. Enter your ZIP code in the <External href="https://www.house.gov/representatives/find-your-representative">official House lookup</External> to find out which.</p>}
            {house.length > 0 && <ul className="rule-list mt-3">{house.map((m) => <Member key={m.id} m={m} />)}</ul>}
            {vacant.length > 0 && <p className="mt-3 text-muted">No current member is listed for {vacant.map((d) => (d ? `District ${d}` : "the at-large seat")).join(", ")}. The seat may be vacant.</p>}
          </div>
        </div>
  );
}
