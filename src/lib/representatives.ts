import type { Legislator } from "@/generated/prisma/client";
import { publicDb } from "./db";

export type County = [fips: string, name: string, districts: number[]];
export type Delegation = { counties: County[]; members: Legislator[] };

/** Everyone who represents one state in Congress, and which districts each county falls in. */
export async function delegation(state: string): Promise<Delegation> {
  const db = publicDb();
  const [rows, members] = await Promise.all([
    db.countyDistrict.findMany({ where: { state }, orderBy: [{ countyName: "asc" }, { district: "asc" }] }),
    db.legislator.findMany({ where: { state }, orderBy: [{ chamber: "desc" }, { district: "asc" }, { name: "asc" }] }),
  ]);
  const counties = new Map<string, County>();
  for (const r of rows) (counties.get(r.countyFips) ?? counties.set(r.countyFips, [r.countyFips, r.countyName, []]).get(r.countyFips)!)[2].push(r.district);
  return { counties: [...counties.values()], members };
}
