import { publicDb } from "./db";
import { CLASSIFICATION } from "./labels";

/** group, address, title, description shown, further text searched, 1 for a demonstration record */
export type IndexEntry = [string, string, string, string, string, 0 | 1];

/** Everything the site search can find. Read with the public login, so only published records are possible. */
export async function searchIndex(): Promise<IndexEntry[]> {
  const db = publicDb();
  const [brands, investigations, articles, evidence, contacts, petitions] = await Promise.all([
    db.brand.findMany({ orderBy: { name: "asc" }, include: { company: true } }), db.investigation.findMany({ orderBy: { updatedAt: "desc" } }), db.article.findMany({ orderBy: { publishedAt: "desc" } }),
    db.evidence.findMany({ orderBy: { title: "asc" } }), db.contact.findMany({ orderBy: { organization: "asc" } }), db.petition.findMany({ orderBy: { title: "asc" } }),
  ]);
  const row = (g: string, href: string, title: string, text: string, more: string, demo: boolean): IndexEntry => [g, href, title, text, more, demo ? 1 : 0];
  return [
    ...brands.map((x) => row("Brands", `/brands/${x.slug}`, x.name, CLASSIFICATION[x.classification].label, x.company?.name ?? "", x.isDemo)),
    ...investigations.map((x) => row("Investigations", `/accountability/${x.slug}`, x.title, x.summary, "", x.isDemo)),
    ...articles.map((x) => row("News", `/news/${x.slug}`, x.title, x.summary, x.body, x.isDemo)),
    ...evidence.map((x) => row("Evidence", `/evidence/${x.slug}`, x.title, x.author, x.summary, x.isDemo)),
    ...contacts.map((x) => row("Contacts", `/reach-out#${x.slug}`, x.organization, x.purpose, "", x.isDemo)),
    ...petitions.map((x) => row("Petitions", `/petitions#${x.slug}`, x.title, x.organizer, x.description, x.isDemo)),
  ];
}
