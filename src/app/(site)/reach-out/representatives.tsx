import Link from "next/link";
import { DelegationView } from "@/components/delegation";
import { PlacePicker } from "@/components/rep-finder";
import { DateText, External, Section } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { congressOn, today } from "@/lib/format";
import { delegation } from "@/lib/representatives";
import { STATES } from "@/lib/states";
import { STATIC } from "@/lib/static-site";
import { StaticRepresentatives } from "@/static/representatives";

export async function Representatives({ state, county }: { state?: string; county?: string }) {
  const st = state && STATES[state] ? state : undefined;
  const [data, sources] = await Promise.all([st ? delegation(st) : null, publicDb().dataSource.findMany()]);
  const counties = data?.counties ?? [];
  const place = counties.find((c) => c[0] === county);
  const people = sources.find((s) => s.key === "legislators"), map = sources.find((s) => s.key === "county-districts");
  // District lines or members may have changed since the data was loaded.
  const outdated = !!map && Number(map.detail) < congressOn(today());

  return (
    <Section id="representatives" title="Find your senators and representatives" intro={`Choose where you live to see who represents you in Congress. ${STATIC ? "Your county never leaves your browser." : "Your choice is used only to load this page and is not recorded."}`}>
      {people ? (
        <>
          {STATIC ? <StaticRepresentatives /> : <PlacePicker states={Object.entries(STATES)} state={st} counties={counties.map((c) => [c[0], c[1]])} county={place?.[0]} />}
          {outdated && <p className="mt-5 border-l-[3px] border-caution pl-4">District lines or members have changed since this data was prepared. Please confirm your representative with the <External href="https://www.house.gov/representatives/find-your-representative">official House lookup</External>.</p>}
          {data && <DelegationView state={st!} county={place?.[0]} data={data} />}
          <p className="hint mt-6 max-w-[80ch]">Most congressional offices accept email only through a form on their official site, so we link to that form. Need help with what to say? <Link className="link" href="/reach-out/templates?template=letter-to-congress">Use our letter</Link> or <Link className="link" href="/reach-out/templates?template=call-congress">telephone script</Link>. Contact data: <External href={people.sourceUrl}>{people.label}</External> and <External href={map?.sourceUrl}>{map?.label}</External>, loaded <DateText date={people.retrievedAt} />.</p>
        </>
      ) : (
        <p>The directory is being updated. In the meantime, use the <External href="https://www.house.gov/representatives/find-your-representative">official House lookup</External> or the <External href="https://www.senate.gov/senators/senators-contact.htm">Senate contact list</External>.</p>
      )}
    </Section>
  );
}
