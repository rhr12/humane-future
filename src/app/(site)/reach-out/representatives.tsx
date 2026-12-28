import Link from "next/link";
import { CopyButton } from "@/components/client";
import { PlacePicker } from "@/components/rep-finder";
import { DateText, External, Section } from "@/components/ui";
import type { Legislator } from "@/generated/prisma/client";
import { publicDb } from "@/lib/db";
import { congressOn, today } from "@/lib/format";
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

export async function Representatives({ state, county }: { state?: string; county?: string }) {
  const db = publicDb();
  const st = state && STATES[state] ? state : undefined;
  const [counties, senators, sources] = await Promise.all([
    st ? db.countyDistrict.findMany({ where: { state: st }, distinct: ["countyFips"], orderBy: { countyName: "asc" } }) : [],
    st ? db.legislator.findMany({ where: { state: st, chamber: "senate" }, orderBy: { name: "asc" } }) : [],
    db.dataSource.findMany(),
  ]);
  const place = counties.find((c) => c.countyFips === county);
  const districts = place ? (await db.countyDistrict.findMany({ where: { countyFips: place.countyFips }, orderBy: { district: "asc" } })).map((d) => d.district) : [];
  const house = place ? await db.legislator.findMany({ where: { state: st, chamber: "house", district: { in: districts } }, orderBy: { district: "asc" } }) : [];
  const vacant = districts.filter((d) => !house.some((h) => h.district === d));
  const people = sources.find((s) => s.key === "legislators"), map = sources.find((s) => s.key === "county-districts");
  // District lines or members may have changed since the data was loaded.
  const outdated = !!map && Number(map.detail) < congressOn(today());

  return (
    <Section id="representatives" title="Find your senators and representatives" intro="Choose where you live to see who represents you in Congress. Your choice is used only to load this page and is not recorded.">
      {people ? (
        <>
          <PlacePicker states={Object.entries(STATES)} state={st} counties={counties.map((c) => [c.countyFips, c.countyName])} county={place?.countyFips} />
          {outdated && <p className="mt-5 border-l-[3px] border-caution pl-4">District lines or members have changed since this data was prepared. Please confirm your representative with the <External href="https://www.house.gov/representatives/find-your-representative">official House lookup</External>.</p>}
          {st && (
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
          )}
          <p className="hint mt-6 max-w-[80ch]">Most congressional offices accept email only through a form on their official site, so we link to that form. Need help with what to say? <Link className="link" href="/reach-out/templates?template=letter-to-congress">Use our letter</Link> or <Link className="link" href="/reach-out/templates?template=call-congress">telephone script</Link>. Contact data: <External href={people.sourceUrl}>{people.label}</External> and <External href={map?.sourceUrl}>{map?.label}</External>, loaded <DateText date={people.retrievedAt} />.</p>
        </>
      ) : (
        <p>The directory is being updated. In the meantime, use the <External href="https://www.house.gov/representatives/find-your-representative">official House lookup</External> or the <External href="https://www.senate.gov/senators/senators-contact.htm">Senate contact list</External>.</p>
      )}
    </Section>
  );
}
