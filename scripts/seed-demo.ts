/**
 * Fictional demonstration data. Every company, person and event here is invented, every row is
 * flagged isDemo, links use reserved example domains, and phone numbers use the 555-01xx range.
 * Refuses to run in production.
 */
import "dotenv/config";
import { env } from "../src/lib/env";
import { db } from "../src/lib/db";
import { recalculateMetrics } from "../src/lib/metrics";

if (env.isProduction) {
  console.error("Demonstration data cannot be loaded when APP_ENV=production.");
  process.exit(1);
}
const c = db();
for (const m of [c.correction, c.article, c.product, c.petition, c.campaign, c.contact, c.resource, c.statePolicy, c.investigation, c.brand, c.company, c.evidence, c.certification]) {
  await (m as typeof c.brand).deleteMany({ where: { isDemo: true } });
}
if (process.argv.includes("--clear")) {
  console.log("Demonstration data removed.");
  process.exit(0);
}

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const live = { status: "PUBLISHED" as const, isDemo: true, publishedAt: new Date() };
const ex = (p: string) => `https://example.org/${p}`;

const cert = await c.certification.create({ data: { ...live, slug: "demo-clear-meadow-standard", name: "Clear Meadow Standard", organization: "Clear Meadow Assurance (fictional)", websiteUrl: ex("clear-meadow"), criteria: "Fictional standard covering finished products, ingredients and suppliers, with a fixed cut-off date.", auditRequirement: "Independent audit every three years", verifiedAt: d("2026-11-04") } });
const mk = (slug: string, name: string, country: string, description: string) => c.company.create({ data: { ...live, slug: `demo-${slug}`, name, country, description, websiteUrl: ex(slug) } });
const [fernhollow, larkspur, brindle] = await Promise.all([
  mk("fernhollow-group", "Fernhollow Group", "Canada", "An invented personal care company used to demonstrate this website."),
  mk("larkspur-laboratories", "Larkspur Laboratories", "France", "An invented skincare manufacturer used to demonstrate this website."),
  mk("brindle-home", "Brindle Home", "United States", "An invented household products company used to demonstrate this website."),
]);
const mkE = (slug: string, title: string, author: string, category: "CORPORATE_POLICY" | "PEER_REVIEWED_STUDY" | "GOVERNMENT_PUBLICATION" | "WELFARE_REPORT", nature: "CORPORATE_CLAIM" | "SCIENTIFIC" | "OFFICIAL_RECORD" | "ADVOCACY_POSITION", publishedOn: string, summary: string) =>
  c.evidence.create({ data: { ...live, slug: `demo-${slug}`, title, author, category, nature, publishedOn: d(publishedOn), summary, sourceUrl: ex(slug), verifiedAt: d("2026-11-10"), reviewDueAt: d("2027-11-10") } });
const [polA, polB, study, notice, report] = await Promise.all([
  mkE("larkspur-policy", "Larkspur Laboratories: position on animal testing", "Larkspur Laboratories", "CORPORATE_POLICY", "CORPORATE_CLAIM", "2026-03-02", "Invented policy in which the company opposes animal testing but allows for tests required by authorities in some markets."),
  mkE("brindle-disclosure", "Brindle Home annual safety disclosure", "Brindle Home", "CORPORATE_POLICY", "CORPORATE_CLAIM", "2026-01-20", "Invented disclosure stating that two surfactants were tested on animals by a contract laboratory in 2025."),
  mkE("reconstructed-skin", "Reconstructed tissue as a model for skin irritation", "Invented Journal of Model Systems", "PEER_REVIEWED_STUDY", "SCIENTIFIC", "2025-06-14", "Invented study used to show how scientific evidence is displayed."),
  mkE("agency-notice", "Notice on accepted non-animal methods", "Office of Invented Standards", "GOVERNMENT_PUBLICATION", "OFFICIAL_RECORD", "2026-05-30", "Invented agency notice listing accepted non-animal methods, including alternatives to dissection in teaching."),
  mkE("kinder-shelves", "Kinder Shelves: a retail survey", "Hazel Coast Animal Alliance", "WELFARE_REPORT", "ADVOCACY_POSITION", "2025-10-08", "Invented survey report by a fictional campaigning organization."),
]);

type Cl = "VERIFIED_CRUELTY_FREE" | "CLAIMS_CRUELTY_FREE" | "UNVERIFIED" | "REGULATORY_EXCEPTIONS" | "CONFLICTING_EVIDENCE" | "CONFIRMED_TESTING" | "UNDER_INVESTIGATION";
type Cat = "SKINCARE" | "COSMETICS" | "HAIRCARE" | "PERSONAL_HYGIENE" | "HOUSEHOLD_CLEANING" | "FASHION" | "OTHER";
type F = "COMPANY_PROHIBITS" | "VERIFIED_NOT_TESTED" | "ALLOWED_WHERE_REQUIRED" | "TESTING_DOCUMENTED" | "UNDOCUMENTED";
const DIM = ["FINISHED_PRODUCT", "INGREDIENT", "SUPPLIER", "THIRD_PARTY"] as const;
const brand = (slug: string, name: string, companyId: string | null, categories: Cat[], classification: Cl, why: string, f: [F, F, F, F], extra: object = {}) =>
  c.brand.create({
    data: {
      ...live, slug: `demo-${slug}`, name, companyId, categories, classification, classificationJustification: why, countryOfOrigin: "Canada", websiteUrl: ex(slug),
      lastVerifiedAt: d("2026-11-12"), reviewDueAt: d("2027-11-12"),
      findings: { create: DIM.map((dimension, i) => ({ dimension, finding: f[i]!, summary: { COMPANY_PROHIBITS: "The company's invented policy says this is not permitted.", VERIFIED_NOT_TESTED: "Covered by the fictional Clear Meadow Standard.", ALLOWED_WHERE_REQUIRED: "The invented policy allows this where an authority requires it.", TESTING_DOCUMENTED: "Described in the company's invented annual disclosure.", UNDOCUMENTED: "We found no statement on this point." }[f[i]!] })) },
      ...extra,
    },
  });
const V: [F, F, F, F] = ["VERIFIED_NOT_TESTED", "VERIFIED_NOT_TESTED", "VERIFIED_NOT_TESTED", "VERIFIED_NOT_TESTED"];
const certified = { certifications: { create: { certificationId: cert.id, state: "CERTIFIED" as const, listingUrl: ex("clear-meadow/directory"), verifiedAt: d("2026-11-12") } } };
const okWhy = "Listed in the fictional Clear Meadow directory on 12 November 2026. The standard covers finished products, ingredients and suppliers.";
const [moss, tidewell, pebble] = [
  await brand("moss-and-meadow", "Moss & Meadow", fernhollow.id, ["SKINCARE", "COSMETICS"], "VERIFIED_CRUELTY_FREE", okWhy, V, { ...certified, veganStatus: "FULLY_VEGAN", featured: true }),
  await brand("tidewell", "Tidewell", fernhollow.id, ["HAIRCARE", "PERSONAL_HYGIENE"], "VERIFIED_CRUELTY_FREE", okWhy, V, { ...certified, veganStatus: "SOME_VEGAN" }),
  await brand("pebble-and-pine", "Pebble & Pine", null, ["HOUSEHOLD_CLEANING"], "VERIFIED_CRUELTY_FREE", okWhy, V, { ...certified, veganStatus: "FULLY_VEGAN" }),
  await brand("sorrel-thread", "Sorrel Thread", null, ["FASHION"], "VERIFIED_CRUELTY_FREE", okWhy, V, { ...certified, veganStatus: "FULLY_VEGAN" }),
  await brand("wrenfield", "Wrenfield", null, ["SKINCARE"], "CLAIMS_CRUELTY_FREE", "The company's invented FAQ says it never tests on animals. We found no independent certification.", ["COMPANY_PROHIBITS", "COMPANY_PROHIBITS", "UNDOCUMENTED", "UNDOCUMENTED"], { veganStatus: "FULLY_VEGAN" }),
];
const larkskin = await brand("larkspur-derm", "Larkspur Derm", larkspur.id, ["SKINCARE", "HAIRCARE"], "REGULATORY_EXCEPTIONS", "The company's invented policy opposes animal testing but permits it where a regulator requires it.", ["ALLOWED_WHERE_REQUIRED", "ALLOWED_WHERE_REQUIRED", "UNDOCUMENTED", "ALLOWED_WHERE_REQUIRED"], {
  countryOfOrigin: "France", animalTestingPolicy: "The invented policy says the company does not test on animals unless an authority requires it.", regulatoryExceptions: "Permits testing required by law in unnamed markets.", evidence: { connect: { id: polA.id } },
  statements: { create: { text: "We do not test our products on animals, except where the law requires it.", isVerbatim: true, sourceUrl: ex("larkspur-policy"), statedAt: d("2026-03-02"), accessedAt: d("2026-11-10") } },
  alternatives: { create: { alternativeId: moss.id, rationale: "Certified, and offers a fragrance-free cleanser of the same type." } },
});
const brindleClean = await brand("brindle-bright", "Brindle Bright", brindle.id, ["HOUSEHOLD_CLEANING"], "CONFIRMED_TESTING", "The company's own invented 2025 safety disclosure states that two ingredients were tested on animals by a contract laboratory.", ["COMPANY_PROHIBITS", "TESTING_DOCUMENTED", "UNDOCUMENTED", "TESTING_DOCUMENTED"], {
  countryOfOrigin: "United States", evidence: { connect: { id: polB.id } }, alternatives: { create: { alternativeId: pebble.id, rationale: "Certified household cleaner in the same category." } },
});
await brand("quillow", "Quillow", null, ["PERSONAL_HYGIENE", "OTHER"], "UNVERIFIED", "We have not found a public policy. This is not evidence of animal testing.", ["UNDOCUMENTED", "UNDOCUMENTED", "UNDOCUMENTED", "UNDOCUMENTED"]);
await brand("fennel-row", "Fennel Row", null, ["COSMETICS"], "CONFLICTING_EVIDENCE", "The company's invented policy says that it never tests. An invented agency filing lists a test on one of its ingredients.", ["COMPANY_PROHIBITS", "UNDOCUMENTED", "UNDOCUMENTED", "UNDOCUMENTED"], { evidence: { connect: [{ id: polA.id }, { id: polB.id }] } });
const osprey = await brand("osprey-lane", "Osprey Lane", larkspur.id, ["COSMETICS"], "UNDER_INVESTIGATION", "Two invented company pages describe supplier testing differently. We have asked which is current.", ["COMPANY_PROHIBITS", "UNDOCUMENTED", "UNDOCUMENTED", "UNDOCUMENTED"], { countryOfOrigin: "France" });
await c.policyChange.create({ data: { companyId: larkspur.id, occurredAt: d("2026-03-02"), title: "Policy reworded", description: "The invented policy replaced “never” with “except where the law requires it”.", sourceUrl: ex("larkspur-policy") } });

const ingredients = { cleanser: "Water, Glycerin, Coco-Glucoside, Oat Kernel Extract, Citric Acid", cleanser2: "Water, Glycerin, Sodium Cocoyl Isethionate, Panthenol, Citric Acid", shampoo: "Water, Coco-Glucoside, Glycerin, Rosemary Leaf Extract", spray: "Water, Decyl Glucoside, Citric Acid, Lemon Peel Oil" };
const product = (slug: string, name: string, brandId: string, category: Cat, productType: string, priceCents: number, size: string, ing: string, ok = true) =>
  c.product.create({ data: { ...live, slug: `demo-${slug}`, name, brandId, category, productType, priceCents, size, ingredients: ing, veganStatus: ok ? "FULLY_VEGAN" : "UNKNOWN", priceCheckedAt: d("2026-11-15"), policyCheckedAt: d("2026-11-12"), productUrl: ex(slug), qualification: ok ? "The brand was listed in the fictional Clear Meadow directory when we checked." : null } });
await product("oat-cleanser", "Oat Gentle Cleanser", moss.id, "SKINCARE", "Gentle cleanser", 1400, "8 fl oz", ingredients.cleanser);
await product("daily-cleanser", "Daily Milk Cleanser", moss.id, "SKINCARE", "Gentle cleanser", 1850, "6 fl oz", ingredients.cleanser2);
await product("rosemary-shampoo", "Rosemary Shampoo", tidewell.id, "HAIRCARE", "Shampoo", 1200, "12 fl oz", ingredients.shampoo);
await product("kitchen-spray", "Lemon Kitchen Spray", pebble.id, "HOUSEHOLD_CLEANING", "Kitchen spray", 650, "16 fl oz", ingredients.spray);
await product("larkspur-cleanser", "Derm Cleansing Lotion", larkskin.id, "SKINCARE", "Gentle cleanser", 1600, "8 fl oz", ingredients.cleanser2, false);
await product("brindle-spray", "Bright Kitchen Spray", brindleClean.id, "HOUSEHOLD_CLEANING", "Kitchen spray", 499, "24 fl oz", ingredients.spray, false);

const criteria = await c.transparencyCriterion.findMany({ orderBy: { position: "asc" } });
const inv = await c.investigation.create({
  data: {
    ...live, slug: "demo-larkspur-market-exceptions", title: "Where does Larkspur’s exception apply?", summary: "The company’s policy allows animal testing where the law requires it. We asked which markets and products that covers.", companyId: larkspur.id, stage: "IN_DIALOGUE", openedAt: d("2026-09-01"), featured: true,
    background: "This investigation is **invented** to show how the tracker works.\n\nThe fictional policy does not say which markets are affected, or whether ingredients are included.", followUpPlan: "We have asked for the supplier standard mentioned in the company’s reply, and will write once more in January.",
    brands: { connect: [{ id: larkskin.id }, { id: osprey.id }] }, evidence: { connect: { id: polA.id } },
    questions: { create: [
      { position: 0, question: "In which markets has an authority required testing since 2023?", state: "ANSWERED", answer: "The company named one market and said the requirement ended there in 2025." },
      { position: 1, question: "Does the exception include ingredients?", state: "PARTIALLY_ANSWERED", answer: "The reply described finished products only." },
      { position: 2, question: "Will you publish your supplier standard?", state: "UNANSWERED" }] },
    events: { create: [
      { occurredAt: d("2026-09-01"), title: "Investigation opened", description: "Opened after the policy wording changed." }, { occurredAt: d("2026-09-08"), title: "First inquiry sent" },
      { occurredAt: d("2026-09-08"), title: "Automatic reply received" }, { occurredAt: d("2026-10-01"), title: "Substantive reply received", description: "The company answered one of three questions in full." }] },
    scores: { create: criteria.map((k, i) => ({ criterionId: k.id, points: [2, 1, 1, 0, 2][i] ?? 1, rationale: ["A policy page is linked from the footer.", "Suppliers are not mentioned.", "Exceptions are stated, but markets are not named.", "No supporting document was provided.", "A named department replied within 30 days."][i] ?? "" })) },
    correspondence: { create: [
      { direction: "OUTBOUND", kind: "INQUIRY", occurredAt: d("2026-09-08"), subject: "Questions about your policy", body: "Invented private message.", redactionState: "APPROVED" },
      { direction: "INBOUND", kind: "AUTOMATIC_REPLY", occurredAt: d("2026-09-08"), subject: "We received your message", body: "Dear Alex Example, your case number: DEMO-12345. Write to alex@example.org or call (202) 555-0142.\n\nKind regards,\nJordan Sample" },
      { direction: "INBOUND", kind: "SUBSTANTIVE_REPLY", occurredAt: d("2026-10-01"), subject: "Re: Questions about your policy", body: "Invented private reply." }] },
    publicMessages: { create: [
      { direction: "OUTBOUND", kind: "INQUIRY", occurredAt: d("2026-09-08"), subject: "Questions about your policy", body: "Hello,\n\nWe are an independent research project. Could you tell us in which markets your exception has applied since 2023, whether it includes ingredients, and whether you will publish your supplier standard?\n\n[redacted]\nHumane Future" },
      { direction: "INBOUND", kind: "SUBSTANTIVE_REPLY", occurredAt: d("2026-10-01"), subject: "Re: Questions about your policy", body: "Hello,\n\nThank you for writing. The exception has applied to finished products in one market. That requirement ended in 2025.\n\n[redacted]" }] },
    followUps: { create: { title: "Ask again for the supplier standard", dueAt: d("2027-01-15") } },
  },
});
const inv2 = await c.investigation.create({
  data: { ...live, slug: "demo-brindle-ingredient-testing", title: "Brindle Home’s ingredient tests", summary: "The company disclosed two ingredient tests on animals. We asked whether validated alternatives were considered.", companyId: brindle.id, stage: "AWAITING_RESPONSE", openedAt: d("2026-11-20"), brands: { connect: { id: brindleClean.id } }, evidence: { connect: [{ id: polB.id }, { id: notice.id }] },
    questions: { create: [{ question: "Were non-animal methods considered before testing?", state: "UNANSWERED" }, { position: 1, question: "Are further ingredient tests planned?", state: "UNANSWERED" }] },
    events: { create: [{ occurredAt: d("2026-11-20"), title: "Investigation opened" }, { occurredAt: d("2026-12-01"), title: "First inquiry sent" }] },
    correspondence: { create: { direction: "OUTBOUND", kind: "INQUIRY", occurredAt: d("2026-12-01"), subject: "Ingredient testing", body: "Invented private message." } }, followUps: { create: { title: "First follow-up to Brindle Home", dueAt: d("2027-01-04") } } },
});
await Promise.all([recalculateMetrics(inv.id), recalculateMetrics(inv2.id)]);

const article = (slug: string, title: string, type: "INVESTIGATION" | "CORPORATE_POLICY" | "SCIENCE" | "CAMPAIGN_UPDATE", date: string, summary: string, image: [string, string] | null, extra: object = {}) =>
  c.article.create({ data: { ...live, slug: `demo-${slug}`, title, type, publishedAt: d(date), summary, imagePath: image?.[0], imageAlt: image?.[1], body: `This article is **invented** to demonstrate the layout of the website. It describes no real company or event.\n\n## What we looked at\n\nA real article would explain the question, name the primary sources and link to each one.\n\n> A quotation from a published document would appear here, with its source.\n\n## What we still don’t know\n\n- Which questions remain open\n- What would change our conclusion\n\nCompanies are always invited to respond.`, ...extra } });
const a1 = await article("larkspur-replies", "Larkspur names the market behind its testing exception", "INVESTIGATION", "2026-10-06", "The fictional company says the requirement ended last year. Two of our questions are still open.", ["/images/rabbit-portrait.jpg", "A cottontail rabbit with a blade of grass in its mouth"], { investigationId: inv.id, evidence: { connect: { id: polA.id } } });
await article("tissue-models", "What reconstructed skin can and cannot tell us", "SCIENCE", "2026-11-18", "A guide to one non-animal method, based on an invented study.", ["/images/frog-leaf.jpg", "A small frog resting on a large green leaf"], { evidence: { connect: { id: study.id } } });
await article("policy-wording", "A policy changed by six words", "CORPORATE_POLICY", "2026-09-02", "How a small edit altered what a fictional company promises.", null);
await article("retail-survey", "Shops ask suppliers for clearer labels", "CAMPAIGN_UPDATE", "2026-12-10", "An invented alliance reports progress with three fictional retailers.", null, { evidence: { connect: { id: report.id } } });
await c.correction.create({ data: { ...live, kind: "CORRECTION", issuedAt: d("2026-10-09"), title: "Date of a policy change", description: "An earlier version of this invented article gave the wrong month for the policy change. It was March 2026, not February.", articleId: a1.id } });

await c.petition.createMany({ data: [
  { ...live, slug: "demo-supplier-standards", title: "Publish supplier standards", organizer: "Hazel Coast Animal Alliance (fictional)", description: "Asks invented retailers to publish the animal-testing standards they set for suppliers.", petitionUrl: ex("petition-suppliers"), signatureCount: 4210, signatureCheckedAt: d("2026-12-12"), signatureGoal: 10000, deadline: d("2027-03-31"), eligibility: "Open worldwide.", featured: true, verifiedAt: d("2026-12-12") },
  { ...live, slug: "demo-student-choice", title: "Student choice in every classroom", organizer: "Invented Students for Science", description: "Asks a fictional education board to adopt a written dissection choice policy.", petitionUrl: ex("petition-students"), eligibility: "Residents of the fictional state only.", verifiedAt: d("2026-12-01") },
  { ...live, slug: "demo-method-funding", title: "Fund non-animal methods", organizer: "Hazel Coast Animal Alliance (fictional)", description: "Asked an invented agency to fund the validation of non-animal methods.", petitionUrl: ex("petition-funding"), signatureCount: 15022, signatureCheckedAt: d("2026-06-30"), signatureGoal: 15000, eligibility: "Open worldwide.", campaignStatus: "WON", verifiedAt: d("2026-07-01") }] });
await c.campaign.createMany({ data: [
  { ...live, slug: "demo-ask-a-supplier", title: "Ask about suppliers", type: "CORPORATE", organizer: "Humane Future (demo)", summary: "Encourages customers to ask one question about ingredients.", body: "An invented campaign page.\n\n## How to take part\n\nChoose a brand, ask one polite question and keep the reply.", goal: "100 replies", actionLabel: "Use our letter", actionUrl: "/reach-out/templates?template=company-questions" },
  { ...live, slug: "demo-humane-methods-bill", title: "The Invented Humane Methods Bill", type: "LEGISLATIVE", organizer: "Hazel Coast Animal Alliance (fictional)", summary: "A fictional bill that would favor non-animal methods where they exist.", jurisdiction: "Fictional state", actionLabel: "Find your representatives", actionUrl: "/reach-out#representatives" },
  { ...live, slug: "demo-kinder-classrooms", title: "Kinder classrooms", type: "ADVOCACY", organizer: "Invented Students for Science", summary: "Helps fictional schools borrow synthetic frog models.", actionLabel: "Visit the student center", actionUrl: "/dissection" }] });
await c.contact.createMany({ data: [
  { ...live, slug: "demo-larkspur-care", organization: "Larkspur Laboratories", department: "Customer care", category: "CORPORATE_CUSTOMER_SERVICE", purpose: "Questions about products and policies.", phone: "+1 202-555-0110", email: "care@example.org", formUrl: ex("contact"), websiteUrl: ex(""), hours: "Monday to Friday, 9 a.m. to 5 p.m. ET", verifiedAt: d("2026-12-01") },
  { ...live, slug: "demo-hazel-coast", organization: "Hazel Coast Animal Alliance", category: "ANIMAL_WELFARE_ORGANIZATION", purpose: "Campaign information and volunteering.", phone: "+1 202-555-0123", email: "hello@example.org", websiteUrl: ex(""), verifiedAt: d("2026-12-01") },
  { ...live, slug: "demo-clear-meadow", organization: "Clear Meadow Assurance", category: "CERTIFICATION_ORGANIZATION", purpose: "Checking whether a brand is certified.", email: "listings@example.org", websiteUrl: ex("clear-meadow"), verifiedAt: d("2026-12-01") }] });
await c.statePolicy.createMany({ data: [
  { ...live, code: "X1", jurisdiction: "State of Fernmoor", policyType: "STATUTE", citation: "Fernmoor Education Code § 12 (fictional)", summary: "Invented law that lets students choose an alternative and forbids any penalty.", gradesCovered: "K–12, public schools", parentalNote: "Not required", alternativeRequired: "Yes", sourceUrl: ex("fernmoor"), verifiedAt: d("2026-11-01"), reviewDueAt: d("2027-11-01") },
  { ...live, code: "X2", jurisdiction: "State of Westmere", policyType: "NONE_FOUND", summary: "Invented example of a state where no statewide policy was found. Local districts may have their own.", verifiedAt: d("2025-06-01"), reviewDueAt: d("2026-06-01") }] });
await c.resource.create({ data: { ...live, slug: "demo-synthetic-frog", title: "Reusable synthetic frog", section: "SYNTHETIC_MODEL", provider: "Invented Models Co.", description: "An invented model with removable organs.", cost: "Example price: $40", url: ex("frog"), verifiedAt: d("2026-11-01") } });
console.log("Fictional demonstration data loaded.");
await c.$disconnect();
