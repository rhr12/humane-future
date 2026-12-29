import type * as E from "@/generated/prisma/enums";

export type Tone = "ok" | "claim" | "neutral" | "caution" | "alert" | "info";

export const CLASSIFICATION: Record<E.Classification, { label: string; tone: Tone; icon: string; short: string; standard: string }> = {
  VERIFIED_CRUELTY_FREE: {
    label: "Independently certified cruelty-free", tone: "ok", icon: "check",
    short: "Independent certification covers finished products, ingredients and suppliers.",
    standard: "The brand holds a current certification from a recognized independent program that covers finished products, ingredients and suppliers, and we have confirmed the listing at its source.",
  },
  CLAIMS_CRUELTY_FREE: {
    label: "Company-reported cruelty-free", tone: "claim", icon: "speech",
    short: "The company says so publicly, but we have not found independent verification that meets our standard.",
    standard: "The company has publicly stated that it does not test on animals. We have located the statement, but have not confirmed a certification that meets our standard for verification. This is a description of the claim, not a judgment that it is false.",
  },
  UNVERIFIED: {
    label: "Insufficient evidence", tone: "neutral", icon: "question",
    short: "We do not yet have enough documentation to classify this brand.",
    standard: "We have not found enough reliable documentation to place the brand in any other category. Missing information is not evidence of animal testing, and neither is the absence of a certification.",
  },
  REGULATORY_EXCEPTIONS: {
    label: "Allows regulatory exceptions", tone: "caution", icon: "exception",
    short: "Company policy opposes animal testing but acknowledges exceptions where authorities require it.",
    standard: "The company's own published policy says that it does not test on animals but acknowledges exceptions, for example where a regulator requires or conducts testing.",
  },
  CONFLICTING_EVIDENCE: {
    label: "Conflicting evidence", tone: "caution", icon: "conflict",
    short: "Reliable sources contradict each other. We show both and draw no conclusion.",
    standard: "At least two sources that we checked contradict each other about whether animals are used in testing. The justification says what each source states. The label implies no conclusion about which is right.",
  },
  CONFIRMED_TESTING: {
    label: "Documented animal testing", tone: "alert", icon: "confirmed",
    short: "Primary documentation shows that animal testing is conducted or commissioned.",
    standard: "A company disclosure, regulatory filing or comparable primary document shows that the company conducts or commissions animal testing of its products or ingredients. The document is dated, and the company has had at least 30 days to reply. An allegation, a third-party list, a missing certification or an unanswered inquiry is never sufficient.",
  },
  UNDER_INVESTIGATION: {
    label: "Under investigation", tone: "info", icon: "search",
    short: "We are actively gathering documentation. This label implies no conclusion.",
    standard: "We have an open inquiry and the available documents are incomplete. The label is temporary, and implies no conclusion about the company's practices.",
  },
};

export const CATEGORY: Record<E.ProductCategory, string> = {
  SKINCARE: "Skincare", COSMETICS: "Cosmetics", HAIRCARE: "Haircare", PERSONAL_HYGIENE: "Personal hygiene",
  HOUSEHOLD_CLEANING: "Household cleaning", FASHION: "Fashion", OTHER: "Other consumer products",
};
export const VEGAN: Record<E.VeganStatus, string> = {
  FULLY_VEGAN: "Fully vegan", SOME_VEGAN: "Some vegan products", NOT_VEGAN: "Not vegan", UNKNOWN: "Not documented",
};
export const DIMENSION: Record<E.TestingDimension, string> = {
  FINISHED_PRODUCT: "Finished product testing", INGREDIENT: "Ingredient testing", SUPPLIER: "Supplier testing", THIRD_PARTY: "Third-party testing",
};
export const FINDING: Record<E.FindingStatus, { label: string; tone: Tone }> = {
  VERIFIED_NOT_TESTED: { label: "Independently verified: not tested", tone: "ok" },
  COMPANY_PROHIBITS: { label: "Company says not permitted", tone: "claim" },
  ALLOWED_WHERE_REQUIRED: { label: "Permitted where required", tone: "caution" },
  TESTING_DOCUMENTED: { label: "Testing documented", tone: "alert" },
  UNDOCUMENTED: { label: "Not documented", tone: "neutral" },
};
export const CERT_STATE: Record<E.CertificationStatus, string> = {
  CERTIFIED: "Certified", IN_PROGRESS: "Application reported", LAPSED: "Lapsed", NOT_LISTED: "Not found in directory",
};
export const EVIDENCE_CATEGORY: Record<E.EvidenceCategory, string> = {
  PEER_REVIEWED_STUDY: "Peer-reviewed study", GOVERNMENT_PUBLICATION: "Government publication", CORPORATE_POLICY: "Corporate policy",
  CERTIFICATION_REQUIREMENT: "Certification requirement", REGULATORY_DOCUMENT: "Regulatory document", WELFARE_REPORT: "Animal welfare report",
  TESTING_ALTERNATIVE: "Alternative to animal testing", LEGISLATIVE_DOCUMENT: "Legislative document", INVESTIGATION_FINDING: "Public investigation finding",
};
export const NATURE: Record<E.EvidenceNature, { label: string; tone: Tone; help: string }> = {
  SCIENTIFIC: { label: "Scientific evidence", tone: "ok", help: "Published research with described methods." },
  OFFICIAL_RECORD: { label: "Official record", tone: "info", help: "Laws, regulations and government publications." },
  CORPORATE_CLAIM: { label: "Corporate claim", tone: "caution", help: "What a company says about itself. Not independently confirmed." },
  ADVOCACY_POSITION: { label: "Advocacy position", tone: "claim", help: "The view of a campaigning organization." },
  EDITORIAL_OPINION: { label: "Editorial opinion", tone: "neutral", help: "Commentary or argument, including our own." },
};
export const STAGE: Record<E.InvestigationStage, string> = {
  PLANNED: "Planned", INQUIRY_SENT: "Inquiry sent", AWAITING_RESPONSE: "Awaiting response", IN_DIALOGUE: "In dialogue", UNDER_REVIEW: "Findings under review", CLOSED: "Closed",
};
export const RESPONSE: Record<E.ResponseStatus, { label: string; tone: Tone }> = {
  NOT_YET_CONTACTED: { label: "Not yet contacted", tone: "neutral" },
  NO_RESPONSE_RECEIVED: { label: "No response received", tone: "neutral" },
  AUTOMATIC_ONLY: { label: "Automatic reply only", tone: "neutral" },
  PARTIAL_RESPONSE: { label: "Partial response", tone: "caution" },
  SUBSTANTIVE_RESPONSE: { label: "Substantive response", tone: "ok" },
};
export const QUESTION: Record<E.QuestionStatus, { label: string; tone: Tone }> = {
  ANSWERED: { label: "Answered", tone: "ok" }, PARTIALLY_ANSWERED: { label: "Partly answered", tone: "caution" }, UNANSWERED: { label: "Not yet answered", tone: "neutral" },
};
export const MESSAGE_KIND: Record<E.MessageKind, string> = {
  INQUIRY: "Inquiry", FOLLOW_UP: "Follow-up", AUTOMATIC_REPLY: "Automatic reply", SUBSTANTIVE_REPLY: "Substantive reply", OTHER: "Other",
};
export const CONTACT_CATEGORY: Record<E.ContactCategory, string> = {
  CORPORATE_CUSTOMER_SERVICE: "Corporate customer service", CORPORATE_SUSTAINABILITY: "Corporate sustainability",
  ANIMAL_WELFARE_ORGANIZATION: "Animal welfare organizations", CERTIFICATION_ORGANIZATION: "Certification organizations",
  GOVERNMENT_AGENCY: "Government agencies", ELECTED_REPRESENTATIVES: "Elected representatives",
  EDUCATIONAL_INSTITUTION: "Educational institutions", LEGISLATIVE_ADVOCACY: "Legislative advocacy",
};
export const TEMPLATE_KIND: Record<E.TemplateKind, string> = {
  EMAIL: "Email", PHONE_SCRIPT: "Telephone script", LETTER: "Letter", TEACHER_EMAIL: "Email to a teacher", PARENT_MESSAGE: "Message for parents", SCHOOL_PETITION: "School petition",
};
export const CAMPAIGN_STATUS: Record<E.CampaignStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "ok" }, UPCOMING: { label: "Upcoming", tone: "info" }, WON: { label: "Won", tone: "ok" }, CLOSED: { label: "Closed", tone: "neutral" },
};
export const CAMPAIGN_TYPE: Record<E.CampaignType, string> = {
  ADVOCACY: "Advocacy campaign", LEGISLATIVE: "Legislative initiative", CORPORATE: "Corporate accountability",
};
export const STATE_POLICY: Record<E.StatePolicyType, { label: string; tone: Tone }> = {
  STATUTE: { label: "State law", tone: "ok" }, REGULATION: { label: "Regulation", tone: "ok" }, RESOLUTION: { label: "Resolution", tone: "info" },
  DEPARTMENT_POLICY: { label: "Education department policy", tone: "info" }, NONE_FOUND: { label: "No statewide policy found", tone: "neutral" },
};
export const ARTICLE_TYPE: Record<E.ArticleType, string> = {
  INVESTIGATION: "Investigation", CORPORATE_POLICY: "Corporate policy", ANIMAL_WELFARE: "Animal welfare", LEGISLATION: "Legislation", SCIENCE: "Science", CAMPAIGN_UPDATE: "Campaign update", OPINION: "Opinion",
};
export const CORRECTION_KIND: Record<E.CorrectionKind, string> = {
  CORRECTION: "Correction", CLARIFICATION: "Clarification", RETRACTION: "Retraction", UPDATE: "Update",
};
export const RESOURCE_SECTION: Record<E.ResourceSection, string> = {
  VIRTUAL_DISSECTION: "Virtual dissection", ANATOMY_TOOL: "Interactive anatomy tools", SYNTHETIC_MODEL: "Synthetic models", DISSECTION_ALTERNATIVE: "Loans, grants and guides",
  SCHOOL_ADVOCACY: "School advocacy", VOLUNTEER: "Volunteering", YOUTH: "Youth advocacy", CAMPAIGN_MATERIAL: "Campaign materials", SOCIAL_MEDIA: "Social media",
};
export const PUBLICATION: Record<E.PublicationStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: "Draft", tone: "neutral" }, IN_REVIEW: { label: "Unreviewed research", tone: "caution" }, PUBLISHED: { label: "Published", tone: "ok" }, ARCHIVED: { label: "Archived", tone: "neutral" },
};
/** Pull plain labels out of either label map shape. */
export const labelsOf = (map: Record<string, string | { label: string }>): [string, string][] =>
  Object.entries(map).map(([k, v]) => [k, typeof v === "string" ? v : v.label]);
