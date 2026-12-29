import { db, resetConnections } from "../../src/lib/db";
import { hashPassword } from "../../src/lib/crypto";
import { prepare } from "../setup-db";
import { TEST_USER } from "../test-env";


await prepare("humane_e2e_test", ["scripts/seed-reference.ts", "scripts/seed-demo.ts"]);
await db().user.create({ data: { username: TEST_USER.username, displayName: "Test administrator", role: "ADMIN", passwordHash: await hashPassword(TEST_USER.password) } });
await db().user.create({ data: { username: "e2e-researcher", displayName: "Test researcher", role: "RESEARCHER", passwordHash: await hashPassword(TEST_USER.password) } });
// Invented members of Congress, so tests never depend on real people or on the network.
const person = (id: string, name: string, chamber: string, district: number | null) => ({ id, name, party: "Independent", chamber, state: "CA", district, phone: "202-555-0100", contactFormUrl: "https://example.org/contact", websiteUrl: "https://example.org", termEndsAt: new Date("2099-01-03") });
await db().legislator.createMany({ data: [person("T1", "Invented Senator One", "senate", null), person("T2", "Invented Senator Two", "senate", null), person("T3", "Invented Representative A", "house", 1), person("T4", "Invented Representative B", "house", 2), person("T5", "Invented Representative C", "house", 3)] });
await db().countyDistrict.createMany({ data: [{ countyFips: "06001", district: 1, state: "CA", countyName: "Test County" }, { countyFips: "06001", district: 2, state: "CA", countyName: "Test County" }, { countyFips: "06003", district: 3, state: "CA", countyName: "Other County" }] });
await db().dataSource.createMany({ data: ["legislators", "county-districts"].map((key) => ({ key, label: key, sourceUrl: "https://example.org", detail: "999", retrievedAt: new Date() })) });
await db().resource.create({ data: { slug: "e2e-ai-checked", title: "AI-checked test resource", section: "VOLUNTEER", provider: "Test", description: "Waiting for a group approval.", url: "https://example.org/ai", status: "IN_REVIEW", aiCheckedOn: new Date("2026-12-29") } });
for (const n of ["one", "two"]) await db().evidence.create({ data: { slug: `e2e-check-${n}`, title: `Check source ${n}`, author: "Test", summary: "Waiting for a person.", category: "CORPORATE_POLICY", nature: "CORPORATE_CLAIM", sourceUrl: `https://example.org/${n}`, status: "IN_REVIEW" } });
await db().internalNote.create({ data: { entityType: "evidence", entityId: (await db().evidence.findUniqueOrThrow({ where: { slug: "e2e-check-one" } })).id, body: "PRIVATENOTE Find the first sentence." } });
await resetConnections();
