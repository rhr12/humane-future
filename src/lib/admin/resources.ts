import type { Permission } from "@/lib/auth/permissions";
import * as L from "@/lib/labels";

type Base = { name: string; label: string; help?: string; required?: boolean; half?: boolean };
export type Field =
  | (Base & { type: "text" | "slug" | "url" | "email" | "date" | "int" | "money" | "bool" })
  | (Base & { type: "textarea" | "markdown"; rows?: number })
  | (Base & { type: "select" | "multiselect"; options: [string, string][]; initial?: string })
  | (Base & { type: "relation" | "relations"; to: string });

/** Records that make no claim about a company, so an AI check may stand in for a person's. The page says which it was. */
export const AI_CHECKABLE = ["contacts", "resources", "petitions", "state-policies"];

export type Resource = {
  key: string;
  /** Prisma delegate name. */
  model: string;
  one: string;
  many: string;
  title: string;
  /** Has draft → review → published states. */
  publishable: boolean;
  fields: Field[];
  columns: string[];
  search: string[];
  parent?: { resource: string; field: string };
  children?: string[];
  read?: Permission;
  write?: Permission;
  remove?: Permission;
  publicPath?: (row: Record<string, unknown>) => string;
  orderBy?: object;
  hint?: string;
};

const f = {
  text: (name: string, label: string, o: Partial<Base> = {}): Field => ({ type: "text", name, label, ...o }),
  slug: (from: string): Field => ({ type: "slug", name: "slug", label: "Web address name", help: `Lowercase letters, numbers and hyphens. Leave blank to create it from the ${from}.`, half: true }),
  area: (name: string, label: string, o: Partial<Base> & { rows?: number } = {}): Field => ({ type: "textarea", name, label, rows: 3, ...o }),
  md: (name: string, label: string, o: Partial<Base> = {}): Field => ({ type: "markdown", name, label, rows: 12, help: "Markdown formatting is supported.", ...o }),
  url: (name: string, label: string, o: Partial<Base> = {}): Field => ({ type: "url", name, label, ...o }),
  date: (name: string, label: string, o: Partial<Base> = {}): Field => ({ type: "date", name, label, half: true, ...o }),
  int: (name: string, label: string, o: Partial<Base> = {}): Field => ({ type: "int", name, label, half: true, ...o }),
  bool: (name: string, label: string, help?: string): Field => ({ type: "bool", name, label, help }),
  pick: (name: string, label: string, map: Record<string, string | { label: string }>, initial?: string, o: Partial<Base> = {}): Field => ({ type: "select", name, label, options: L.labelsOf(map), initial, required: true, half: true, ...o }),
  many: (name: string, label: string, map: Record<string, string | { label: string }>): Field => ({ type: "multiselect", name, label, options: L.labelsOf(map), required: true }),
  rel: (name: string, label: string, to: string, o: Partial<Base> = {}): Field => ({ type: "relation", name, label, to, half: true, ...o }),
  rels: (name: string, label: string, to: string): Field => ({ type: "relations", name, label, to }),
};
const demo = f.bool("isDemo", "Demonstration record", "Tick only for invented examples. These are never shown in production.");
const DIRECTION = { OUTBOUND: "From us", INBOUND: "To us" };
const CHANNEL = { EMAIL: "Email", WEB_FORM: "Web form", PHONE: "Phone", POST: "Post" };

const list: Resource[] = [
  {
    key: "brands", model: "brand", one: "Brand", many: "Brands", title: "name", publishable: true, columns: ["classification", "lastVerifiedAt"], search: ["name", "overview"], publicPath: (r) => `/brands/${r.slug}`,
    children: ["findings", "brand-certifications", "statements", "policy-changes", "brand-alternatives", "products"],
    fields: [
      f.text("name", "Name", { required: true, half: true }), f.slug("name"), f.rel("companyId", "Parent company", "companies"), f.text("countryOfOrigin", "Country of origin", { half: true }),
      f.many("categories", "Categories", L.CATEGORY), f.url("websiteUrl", "Official website"), f.area("overview", "Overview"),
      f.pick("classification", "Classification", L.CLASSIFICATION, "UNVERIFIED"),
      f.area("classificationJustification", "Justification for the classification", { help: "Required before publishing. Say which source supports it. Never cite missing information as evidence of testing." }),
      f.area("animalTestingPolicy", "Animal-testing policy", { rows: 4 }), f.area("regulatoryExceptions", "Regulatory exceptions"), f.area("marketPolicies", "International market policies"),
      f.pick("veganStatus", "Vegan status", L.VEGAN, "UNKNOWN"), f.area("veganNotes", "Vegan notes", { rows: 2 }),
      f.date("lastVerifiedAt", "Last verified", { help: "The date a person opened every source." }), f.date("reviewDueAt", "Review due"),
      f.rels("evidence", "Supporting evidence", "evidence"), f.rels("investigations", "Investigations", "investigations"), f.rel("logoFileId", "Logo", "public-files", { help: "Upload and approve the image under Files first." }), f.bool("featured", "Feature on the homepage"), demo,
    ],
  },
  { key: "companies", model: "company", one: "Company", many: "Companies", title: "name", publishable: true, columns: ["country"], search: ["name"], publicPath: (r) => `/companies/${r.slug}`, children: ["statements", "policy-changes"], fields: [f.text("name", "Name", { required: true, half: true }), f.slug("name"), f.text("country", "Country", { half: true }), f.url("websiteUrl", "Official website"), f.area("description", "Description"), demo] },
  {
    key: "investigations", model: "investigation", one: "Investigation", many: "Investigations", title: "title", publishable: true, columns: ["stage", "responseStatus", "nextFollowUpAt"], search: ["title", "summary"], publicPath: (r) => `/accountability/${r.slug}`,
    children: ["correspondence", "follow-ups", "questions", "events", "scores"], hint: "Response status, reply counts and response times are calculated from the correspondence you record.",
    fields: [
      f.text("title", "Title", { required: true }), f.slug("title"), f.rel("companyId", "Company", "companies"), f.pick("stage", "Status", L.STAGE, "PLANNED"), f.date("openedAt", "Opened"), f.date("closedAt", "Closed"),
      f.area("summary", "Summary", { required: true }), f.md("background", "Background", { }), f.md("findings", "Findings", { help: "Only what the sources support. Markdown formatting is supported." }), f.area("followUpPlan", "What happens next (public)"),
      f.rels("brands", "Brands involved", "brands"), f.rels("evidence", "Supporting documents", "evidence"), f.bool("featured", "Feature on the homepage"), demo,
    ],
  },
  {
    key: "evidence", model: "evidence", one: "Source", many: "Evidence library", title: "title", publishable: true, columns: ["nature", "category", "verifiedAt"], search: ["title", "author", "summary"], publicPath: (r) => `/evidence/${r.slug}`,
    fields: [
      f.text("title", "Title", { required: true }), f.slug("title"), f.text("author", "Author or organization", { required: true, half: true }), f.date("publishedOn", "Publication date", { help: "Leave blank if the source does not state one." }),
      f.pick("nature", "Kind of statement", L.NATURE), f.pick("category", "Category", L.EVIDENCE_CATEGORY), f.area("summary", "Summary", { required: true, rows: 4 }), f.url("sourceUrl", "Source link"),
      f.rel("fileId", "Attached document", "public-files", { help: "Only approved, redacted copies appear here." }), f.date("verifiedAt", "Verified"), f.date("reviewDueAt", "Review due"),
      f.rels("brands", "Relevant brands", "brands"), f.rels("investigations", "Relevant investigations", "investigations"), demo,
    ],
  },
  {
    key: "articles", model: "article", one: "Article", many: "Articles", title: "title", publishable: true, columns: ["type", "publishedAt"], search: ["title", "summary", "body"], publicPath: (r) => `/news/${r.slug}`,
    fields: [
      f.text("title", "Title", { required: true }), f.slug("title"), f.pick("type", "Topic", L.ARTICLE_TYPE), f.area("summary", "Summary", { required: true }), { ...f.md("body", "Article"), required: true } as Field, f.text("byline", "Byline", { half: true, required: true, help: "Use a team name to protect contributors’ privacy." }),
      f.url("imagePath", "Image path", { help: "For example /images/frog-leaf.jpg" }), f.text("imageAlt", "Image description", { help: "Describe the photo for people who cannot see it." }), f.rel("investigationId", "Investigation", "investigations"), f.rels("evidence", "Sources", "evidence"),
      f.bool("featured", "Feature"), f.bool("retracted", "Retracted", "Keeps the article online with a retraction notice. Add a correction that explains why."), demo,
    ],
  },
  { key: "corrections", model: "correction", one: "Correction", many: "Corrections", title: "title", publishable: true, columns: ["kind", "issuedAt"], search: ["title", "description"], publicPath: () => "/news/corrections", fields: [f.text("title", "Title", { required: true }), f.pick("kind", "Kind", L.CORRECTION_KIND, "CORRECTION"), f.date("issuedAt", "Issued", { required: true }), f.area("description", "What changed and why", { required: true, rows: 4 }), f.rel("articleId", "Article", "articles"), f.rel("brandId", "Brand", "brands"), f.rel("investigationId", "Investigation", "investigations"), demo] },
  {
    key: "products", model: "product", one: "Product", many: "Products", title: "name", publishable: true, columns: ["productType", "priceCheckedAt"], search: ["name", "productType"], parent: { resource: "brands", field: "brandId" }, publicPath: (r) => `/alternatives?q=${encodeURIComponent(String(r.name))}`,
    fields: [
      f.text("name", "Name", { required: true, half: true }), f.slug("name"), f.rel("brandId", "Brand", "brands", { required: true }), f.pick("category", "Category", L.CATEGORY), f.text("productType", "Product type", { required: true, half: true, help: "Use the same wording for comparable products, for example “Gentle cleanser”." }), f.pick("veganStatus", "Vegan status", L.VEGAN, "UNKNOWN"),
      { type: "money", name: "priceCents", label: "Price", half: true }, f.text("currency", "Currency", { half: true, required: true, help: "Three letters, such as USD." }), f.text("size", "Size", { half: true }), f.date("priceCheckedAt", "Price checked"), f.date("policyCheckedAt", "Policy checked"),
      f.url("productUrl", "Official product page"), f.area("ingredients", "Ingredients", { help: "Separate with commas, in label order." }), f.area("qualification", "Why it qualifies"), f.area("description", "Description"), demo,
    ],
  },
  { key: "certifications", model: "certification", one: "Certification program", many: "Certification programs", title: "name", publishable: true, columns: ["organization", "verifiedAt"], search: ["name", "organization"], fields: [f.text("name", "Name", { required: true, half: true }), f.slug("name"), f.text("organization", "Organization", { required: true }), f.url("websiteUrl", "Website"), f.area("criteria", "Requirements", { required: true }), f.area("auditRequirement", "Audits"), f.date("verifiedAt", "Verified"), demo] },
  { key: "contacts", model: "contact", one: "Contact", many: "Contact directory", title: "organization", publishable: true, columns: ["category", "verifiedAt"], search: ["organization", "purpose", "department"], publicPath: (r) => `/reach-out#${r.slug}`, hint: "Public organizational details only. Never enter an individual’s number or address.", fields: [f.text("organization", "Organization", { required: true, half: true }), f.slug("organization"), f.text("department", "Department", { half: true }), f.pick("category", "Type", L.CONTACT_CATEGORY), f.area("purpose", "When to contact them", { required: true, rows: 2 }), f.text("phone", "Telephone", { half: true }), f.text("phoneNote", "Telephone note", { half: true }), { type: "email", name: "email", label: "Organizational email", half: true }, f.text("hours", "Hours", { half: true }), f.url("formUrl", "Contact form"), f.url("websiteUrl", "Website"), f.text("jurisdiction", "Area covered", { half: true }), f.url("sourceUrl", "Where these details are published"), f.date("verifiedAt", "Verified"), demo] },
  { key: "petitions", model: "petition", one: "Petition", many: "Petitions", title: "title", publishable: true, columns: ["organizer", "campaignStatus", "verifiedAt"], search: ["title", "organizer"], publicPath: (r) => `/petitions#${r.slug}`, fields: [f.text("title", "Title", { required: true }), f.slug("title"), f.text("organizer", "Organizer", { required: true, half: true }), f.pick("campaignStatus", "Status", L.CAMPAIGN_STATUS, "ACTIVE"), f.area("description", "Description", { required: true }), { ...f.url("petitionUrl", "Official petition page"), required: true } as Field, f.int("signatureCount", "Signature count", { help: "Only if the organizer publishes it." }), f.date("signatureCheckedAt", "Count checked"), f.int("signatureGoal", "Goal"), f.date("deadline", "Deadline"), f.text("eligibility", "Who can take part", { required: true }), f.date("verifiedAt", "Verified"), f.bool("featured", "Feature on the homepage"), demo] },
  { key: "campaigns", model: "campaign", one: "Campaign", many: "Campaigns", title: "title", publishable: true, columns: ["type", "campaignStatus"], search: ["title", "summary"], publicPath: (r) => `/action/${r.slug}`, fields: [f.text("title", "Title", { required: true }), f.slug("title"), f.pick("type", "Type", L.CAMPAIGN_TYPE), f.pick("campaignStatus", "Status", L.CAMPAIGN_STATUS, "ACTIVE"), f.text("organizer", "Organizer", { required: true, half: true }), f.text("jurisdiction", "Where", { half: true }), f.area("summary", "Summary", { required: true }), f.md("body", "Details"), f.text("goal", "Goal"), f.text("actionLabel", "Button text", { half: true }), f.url("actionUrl", "Button link"), f.url("sourceUrl", "Source"), f.date("startedAt", "Started"), f.date("verifiedAt", "Verified"), demo] },
  { key: "templates", model: "messageTemplate", one: "Template", many: "Letters and scripts", title: "title", publishable: true, columns: ["kind", "audience"], search: ["title", "body"], publicPath: (r) => `/reach-out/templates?template=${r.slug}`, fields: [f.text("title", "Title", { required: true }), f.slug("title"), f.pick("kind", "Kind", L.TEMPLATE_KIND), f.text("audience", "Audience", { required: true, half: true }), f.area("description", "Description", { required: true, rows: 2 }), f.text("subject", "Subject"), f.area("body", "Text", { required: true, rows: 14, help: "Write blanks as {{Your name}}. Each becomes a field for the visitor." }), f.int("position", "Order"), demo] },
  { key: "resources", model: "resource", one: "Resource", many: "Resources", title: "title", publishable: true, columns: ["section", "provider"], search: ["title", "provider", "description"], fields: [f.text("title", "Title", { required: true }), f.slug("title"), f.pick("section", "Section", L.RESOURCE_SECTION), f.text("provider", "Provider", { required: true, half: true }), f.area("description", "Description", { required: true }), { ...f.url("url", "Link"), required: true } as Field, f.text("cost", "Cost", { half: true }), f.text("audience", "Audience", { half: true }), f.int("position", "Order"), f.date("verifiedAt", "Verified"), f.bool("isDownload", "This is a file download"), demo] },
  { key: "state-policies", model: "statePolicy", one: "State policy", many: "State dissection policies", title: "jurisdiction", publishable: true, columns: ["policyType", "verifiedAt", "reviewDueAt"], search: ["jurisdiction", "citation", "summary"], publicPath: (r) => `/dissection/states#${r.code}`, fields: [f.text("jurisdiction", "State", { required: true, half: true }), f.text("code", "Postal code", { required: true, half: true }), f.pick("policyType", "Type", L.STATE_POLICY), f.text("citation", "Citation"), f.area("summary", "Summary", { required: true }), f.text("gradesCovered", "Who is covered"), f.text("parentalNote", "Parent’s note"), f.text("alternativeRequired", "Alternative offered"), f.url("sourceUrl", "Official source"), f.date("verifiedAt", "Verified"), f.date("reviewDueAt", "Review due"), demo] },
  { key: "criteria", model: "transparencyCriterion", one: "Transparency criterion", many: "Transparency criteria", title: "label", publishable: false, columns: ["maxPoints"], search: ["label"], write: "content.publish", orderBy: { position: "asc" }, hint: "Changes appear publicly at once.", fields: [f.text("key", "Key", { required: true, half: true }), f.int("position", "Order", { required: true }), f.text("label", "Label", { required: true }), f.area("description", "Description", { required: true }), f.int("maxPoints", "Maximum points", { required: true })] },

  // Records that belong to a brand, company or investigation
  { key: "findings", model: "policyFinding", one: "Testing finding", many: "Testing findings", title: "dimension", publishable: false, columns: ["finding", "summary"], search: ["summary"], parent: { resource: "brands", field: "brandId" }, fields: [f.pick("dimension", "Stage", L.DIMENSION), f.pick("finding", "Finding", L.FINDING, "UNDOCUMENTED"), f.area("summary", "What the sources say", { required: true }), f.rel("evidenceId", "Source", "evidence")] },
  { key: "brand-certifications", model: "brandCertification", one: "Certification", many: "Certifications", title: "state", publishable: false, columns: ["certificationId", "verifiedAt"], search: ["notes"], parent: { resource: "brands", field: "brandId" }, fields: [f.rel("certificationId", "Program", "certifications", { required: true }), f.pick("state", "Status", L.CERT_STATE), f.url("listingUrl", "Directory listing"), f.date("verifiedAt", "Checked"), f.area("notes", "Notes", { rows: 2 })] },
  { key: "statements", model: "corporateStatement", one: "Company statement", many: "Company statements", title: "text", publishable: false, columns: ["accessedAt"], search: ["text"], parent: { resource: "brands", field: "brandId" }, fields: [f.area("text", "Statement", { required: true, rows: 4 }), f.bool("isVerbatim", "This is an exact quotation"), { ...f.url("sourceUrl", "Source"), required: true } as Field, f.date("statedAt", "Dated"), f.date("accessedAt", "Read on")] },
  { key: "policy-changes", model: "policyChange", one: "Policy change", many: "Policy and ownership changes", title: "title", publishable: false, columns: ["occurredAt"], search: ["title"], parent: { resource: "brands", field: "brandId" }, fields: [f.text("title", "Title", { required: true }), f.date("occurredAt", "Date", { required: true }), f.area("description", "Description", { required: true }), f.url("sourceUrl", "Source")] },
  { key: "brand-alternatives", model: "brandAlternative", one: "Recommended alternative", many: "Recommended alternatives", title: "rationale", publishable: false, columns: ["alternativeId"], search: ["rationale"], parent: { resource: "brands", field: "brandId" }, fields: [f.rel("alternativeId", "Alternative brand", "brands", { required: true }), f.area("rationale", "Why it is a good match", { required: true, rows: 2 })] },
  { key: "questions", model: "investigationQuestion", one: "Question", many: "Questions", title: "question", publishable: false, columns: ["state"], search: ["question"], parent: { resource: "investigations", field: "investigationId" }, orderBy: { position: "asc" }, fields: [f.area("question", "Question", { required: true, rows: 2 }), f.pick("state", "Status", L.QUESTION, "UNANSWERED"), f.int("position", "Order"), f.area("answer", "Summary of the answer")] },
  { key: "events", model: "investigationEvent", one: "Timeline event", many: "Timeline", title: "title", publishable: false, columns: ["occurredAt"], search: ["title"], parent: { resource: "investigations", field: "investigationId" }, orderBy: { occurredAt: "asc" }, fields: [f.text("title", "Title", { required: true }), f.date("occurredAt", "Date", { required: true }), f.area("description", "Description", { rows: 2 })] },
  { key: "scores", model: "transparencyScore", one: "Transparency score", many: "Transparency scores", title: "rationale", publishable: false, columns: ["criterionId", "points"], search: ["rationale"], parent: { resource: "investigations", field: "investigationId" }, fields: [f.rel("criterionId", "Criterion", "criteria", { required: true }), f.int("points", "Points", { required: true }), f.area("rationale", "Reason", { required: true })] },

  // Private records
  { key: "correspondence", model: "correspondence", one: "Message", many: "Correspondence", title: "subject", publishable: false, columns: ["direction", "kind", "occurredAt", "redactionState"], search: ["subject", "body", "counterpart"], parent: { resource: "investigations", field: "investigationId" }, orderBy: { occurredAt: "desc" }, read: "correspondence.read", write: "correspondence.write", remove: "redaction.approve", hint: "Private. Nothing here is public until a redacted copy is approved.", fields: [f.rel("investigationId", "Investigation", "investigations", { required: true }), f.pick("direction", "Direction", DIRECTION), f.pick("kind", "Kind", L.MESSAGE_KIND, undefined, { help: "Mark a reply “substantive” only if it addresses your questions." }), f.pick("channel", "Channel", CHANNEL, "EMAIL"), f.date("occurredAt", "Date", { required: true }), f.text("counterpart", "Department or person (private)", { half: true }), f.text("subject", "Subject", { required: true }), f.area("body", "Full text (private)", { required: true, rows: 12 })] },
  { key: "follow-ups", model: "followUp", one: "Follow-up", many: "Follow-ups", title: "title", publishable: false, columns: ["dueAt", "completedAt"], search: ["title"], parent: { resource: "investigations", field: "investigationId" }, orderBy: { dueAt: "asc" }, read: "correspondence.read", write: "correspondence.write", remove: "correspondence.write", hint: "Reminders only. The system never contacts anyone by itself.", fields: [f.text("title", "Reminder", { required: true }), f.rel("investigationId", "Investigation", "investigations"), f.date("dueAt", "Due", { required: true }), f.date("completedAt", "Completed")] },
];

export const RESOURCES: Record<string, Resource> = Object.fromEntries(list.map((r) => [r.key, r]));
export const getResource = (key: string) => (Object.hasOwn(RESOURCES, key) ? RESOURCES[key] : undefined);
export const permissionsFor = (r: Resource) => ({
  read: r.read ?? ("content.read" as Permission),
  write: r.write ?? ("content.write" as Permission),
  remove: r.remove ?? ("content.delete" as Permission),
});
