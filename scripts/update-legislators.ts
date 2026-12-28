/**
 * Refresh the "Find your representatives" data from public-domain sources:
 *   - unitedstates/congress-legislators (CC0) for official office contacts
 *   - US Census Bureau county / congressional district relationship files
 * Run monthly, and always after a new Congress is seated (early January of odd years).
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import { congressOn } from "../src/lib/format";

const PEOPLE = "https://unitedstates.github.io/congress-legislators/legislators-current.json";
const congressToday = congressOn(new Date());
const mapUrl = (n: number) =>
  `https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd${n}20_county20_natl.txt`;

const FIPS: Record<string, string> = Object.fromEntries(
  "01AL 02AK 04AZ 05AR 06CA 08CO 09CT 10DE 11DC 12FL 13GA 15HI 16ID 17IL 18IN 19IA 20KS 21KY 22LA 23ME 24MD 25MA 26MI 27MN 28MS 29MO 30MT 31NE 32NV 33NH 34NJ 35NM 36NY 37NC 38ND 39OH 40OK 41OR 42PA 44RI 45SC 46SD 47TN 48TX 49UT 50VT 51VA 53WA 54WV 55WI 56WY 60AS 66GU 69MP 72PR 78VI"
    .split(" ")
    .map((s) => [s.slice(0, 2), s.slice(2)]),
);

type Person = {
  id: { bioguide: string };
  name: { official_full?: string; first: string; last: string };
  terms: {
    type: "sen" | "rep"; end: string; state: string; district?: number; party: string;
    phone?: string; contact_form?: string; url?: string; office?: string;
  }[];
};

async function get(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

const people = (await (await get(PEOPLE)).json()) as Person[];
let mapCongress = congressToday;
let raw: string | null = null;
while (!raw && mapCongress >= 119) {
  raw = await get(mapUrl(mapCongress)).then((r) => r.text(), () => null);
  if (!raw) mapCongress--;
}
if (!raw) throw new Error("No Census county file could be downloaded.");

const legislators = people.map((p) => {
  const t = p.terms.at(-1)!;
  return {
    id: p.id.bioguide,
    name: p.name.official_full ?? `${p.name.first} ${p.name.last}`,
    party: t.party,
    chamber: t.type === "sen" ? "senate" : "house",
    state: t.state,
    district: t.type === "rep" ? (t.district ?? 0) : null,
    phone: t.phone, contactFormUrl: t.contact_form, websiteUrl: t.url, office: t.office,
    termEndsAt: new Date(t.end),
  };
});

const [header, ...lines] = raw.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
const columns = header!.split("|");
const at = (name: string) => columns.findIndex((c) => c.startsWith(name));
const [cd, county, countyName, land] = [at("GEOID_CD"), at("GEOID_COUNTY"), at("NAMELSAD_COUNTY"), at("AREALAND_PART")];
const counties = lines.flatMap((line) => {
  const f = line.split("|");
  const code = f[cd]!.slice(2);
  const state = FIPS[f[cd]!.slice(0, 2)];
  // Skip water-only slivers and "no district" areas.
  if (!state || !f[county] || code === "ZZ" || Number(f[land]) === 0) return [];
  const n = Number(code);
  return [{ countyFips: f[county]!, countyName: f[countyName]!, state, district: n === 98 ? 0 : n }];
});

if (legislators.length < 500 || counties.length < 3000) throw new Error("Downloaded data looks incomplete; nothing was changed.");

const now = new Date();
await db().$transaction([
  db().legislator.deleteMany(),
  db().legislator.createMany({ data: legislators }),
  db().countyDistrict.deleteMany(),
  db().countyDistrict.createMany({ data: counties, skipDuplicates: true }),
  ...[
    { key: "legislators", label: "congress-legislators project (public domain)", sourceUrl: "https://github.com/unitedstates/congress-legislators", detail: String(congressToday), retrievedAt: now },
    { key: "county-districts", label: "U.S. Census Bureau relationship file", sourceUrl: mapUrl(mapCongress), detail: String(mapCongress), retrievedAt: now },
  ].map((d) => db().dataSource.upsert({ where: { key: d.key }, create: d, update: d })),
]);
console.log(`Loaded ${legislators.length} members and ${counties.length} county-district pairs (district map: ${mapCongress}th Congress).`);
await db().$disconnect();
