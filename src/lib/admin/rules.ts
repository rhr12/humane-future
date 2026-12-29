import { db } from "@/lib/db";

/** What must be true before a record may be public. Returns plain-language problems. */
export async function publicationProblems(model: string, id: string): Promise<string[]> {
  const c = db();
  const out: string[] = [];
  const need = (ok: unknown, message: string) => {
    if (!ok) out.push(message);
  };
  switch (model) {
    case "brand": {
      const b = await c.brand.findUniqueOrThrow({ where: { id }, include: { certifications: true, evidence: true, findings: { include: { evidence: true } }, statements: true, investigations: true, company: { include: { statements: true } } } });
      need((b.classificationJustification?.trim().length ?? 0) >= 20, "Write a justification for the classification (at least 20 characters).");
      need(b.lastVerifiedAt, "Enter the date the sources were last verified.");
      const cited = new Map([...b.evidence, ...b.findings.flatMap((f) => (f.evidence ? [f.evidence] : []))].map((e) => [e.id, e]));
      for (const e of cited.values()) need(e.status === "PUBLISHED", `Verify and publish the source “${e.title}” first.`);
      need(b.categories.length, "Choose at least one category.");
      if (b.companyId) need(b.company?.status === "PUBLISHED", "Publish the parent company first, or remove it.");
      if (b.classification === "VERIFIED_CRUELTY_FREE") need(b.certifications.some((x) => x.state === "CERTIFIED" && x.verifiedAt && x.listingUrl), "“Independently certified cruelty-free” needs a current certification with a directory link and check date.");
      if (b.classification === "CONFLICTING_EVIDENCE") need(b.evidence.filter((e) => e.status === "PUBLISHED").length >= 2, "“Conflicting evidence” needs at least two published sources, and a justification that says what each one states.");
      if (b.classification === "CLAIMS_CRUELTY_FREE" || b.classification === "REGULATORY_EXCEPTIONS") need(b.statements.length + (b.company?.statements.length ?? 0), "This classification needs a recorded company statement with its source.");
      if (b.classification === "CONFIRMED_TESTING") {
        need(b.findings.some((x) => x.finding === "TESTING_DOCUMENTED" && x.evidenceId), "“Documented animal testing” needs a finding of documented testing that links to its source.");
        need(b.evidence.some((e) => e.status === "PUBLISHED" && e.publishedOn && (e.nature === "OFFICIAL_RECORD" || e.nature === "CORPORATE_CLAIM")), "“Documented animal testing” needs a published primary source with its date: an official record or the company’s own disclosure.");
        need(b.investigations.some((i) => i.substantiveReplies > 0 || (i.firstContactAt && Date.now() - i.firstContactAt.getTime() >= 30 * 86_400_000)), "Give the company a chance to reply first. Link an investigation that records its answer, or a message sent at least 30 days ago.");
      }
      if (b.classification === "UNDER_INVESTIGATION") need(b.investigations.length, "“Under investigation” needs a linked investigation.");
      break;
    }
    case "company": {
      const x = await c.company.findUniqueOrThrow({ where: { id }, include: { statements: true } });
      need(x.statements.every((s) => s.accessedAt), "Enter the date each company statement was read.");
      break;
    }
    case "certification": {
      const x = await c.certification.findUniqueOrThrow({ where: { id } });
      need(x.verifiedAt && x.websiteUrl, "Enter the program's website and the date its requirements were verified.");
      break;
    }
    case "evidence": {
      const e = await c.evidence.findUniqueOrThrow({ where: { id } });
      need(e.sourceUrl || e.fileId, "Add a source link or an approved document.");
      need(e.verifiedAt, "Enter the date the source was verified.");
      break;
    }
    case "product": {
      const p = await c.product.findUniqueOrThrow({ where: { id }, include: { brand: true } });
      need(p.brand.status === "PUBLISHED", "Publish the brand first.");
      need(p.policyCheckedAt, "Enter the date the policy was checked.");
      if (p.priceCents !== null) need(p.priceCheckedAt, "Enter the date the price was checked.");
      if (p.brand.classification === "VERIFIED_CRUELTY_FREE") need(p.qualification, "Explain why the product qualifies as an alternative.");
      break;
    }
    case "contact": {
      const x = await c.contact.findUniqueOrThrow({ where: { id } });
      need(x.phone || x.email || x.formUrl || x.websiteUrl, "Add at least one way to make contact.");
      need((x.verifiedAt || x.aiCheckedOn) && x.sourceUrl, "Record where the organization publishes these details, and when you checked.");
      break;
    }
    case "petition": {
      const p = await c.petition.findUniqueOrThrow({ where: { id } });
      need(p.verifiedAt || p.aiCheckedOn, "Enter the date the petition page was verified.");
      if (p.signatureCount !== null) need(p.signatureCheckedAt, "Enter the date the signature count was checked.");
      break;
    }
    case "campaign": {
      const x = await c.campaign.findUniqueOrThrow({ where: { id } });
      if (x.sourceUrl) need(x.verifiedAt, "Enter the date the source was verified.");
      if (x.type === "LEGISLATIVE") need(x.sourceUrl && x.verifiedAt, "Legislative campaigns need an official source and a verification date.");
      break;
    }
    case "statePolicy": {
      const s = await c.statePolicy.findUniqueOrThrow({ where: { id } });
      need((s.verifiedAt || s.aiCheckedOn) && s.reviewDueAt, "Enter the verification date and the next review date.");
      need(s.sourceUrl, "Link to the source.");
      if (s.policyType !== "NONE_FOUND") need(s.citation, "Add the legal or policy citation.");
      break;
    }
    case "article": {
      const a = await c.article.findUniqueOrThrow({ where: { id }, include: { evidence: true, corrections: true } });
      if (a.type !== "OPINION" && a.type !== "CAMPAIGN_UPDATE") need(a.evidence.length, "Link at least one source from the evidence library.");
      for (const e of a.evidence) need(e.status === "PUBLISHED", `Verify and publish the source “${e.title}” first.`);
      if (a.imagePath) need(a.imageAlt, "Describe the image for people who cannot see it.");
      if (a.retracted) need(a.corrections.some((x) => x.kind === "RETRACTION"), "Add a retraction notice under Corrections.");
      break;
    }
    case "resource": {
      const r = await c.resource.findUniqueOrThrow({ where: { id } });
      need(r.verifiedAt || r.aiCheckedOn, "Enter the date the link was verified.");
      break;
    }
  }
  return out;
}
