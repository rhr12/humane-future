import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { ClassificationMark, Crumbs, DateText, External, PageHeader } from "@/components/ui";
import { ABOUT, forStaticSite, PHOTOS, thirdParties } from "@/content/about";
import type { Classification } from "@/generated/prisma/enums";
import { env } from "@/lib/env";
import { CLASSIFICATION } from "@/lib/labels";
import { STATIC } from "@/lib/static-site";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = slug === "photo-credits" ? { title: "Photo credits", intro: "The photographers whose work appears on this site." } : Object.hasOwn(ABOUT, slug) ? ABOUT[slug] : undefined;
  return p ? { title: p.title, description: p.intro } : {};
}
export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  if (slug === "photo-credits")
    return (
      <>
        <Crumbs items={[["About", "/about"]]} />
        <PageHeader title="Photo credits"><p>Thank you to these photographers. Each image is used under the <External href="https://creativecommons.org/licenses/by/2.0/">Creative Commons Attribution 2.0</External> license and has been resized or cropped.</p></PageHeader>
        <ul className="wrap grid gap-x-10 gap-y-9 py-10 sm:grid-cols-2 lg:grid-cols-3">
          {PHOTOS.map((p) => <li key={p.file}><div className="relative aspect-[3/2] overflow-hidden rounded-[3px]"><Image src={`/images/${p.file}.jpg`} alt={p.what} fill sizes="(min-width: 64rem) 24rem, 50vw" className="object-cover" /></div><p className="mt-3"><External href={p.url}>{p.title}</External> by {p.author}</p><p className="hint">{p.what}</p></li>)}
        </ul>
      </>
    );
  const page = Object.hasOwn(ABOUT, slug) ? ABOUT[slug] : undefined;
  if (!page) notFound();
  const text = STATIC ? forStaticSite(page.body, !!env.cloudflareAnalyticsToken) : page.body;
  const [before, after] = text.replace("{{THIRD_PARTIES}}", thirdParties(STATIC || env.trustProxy === "cloudflare", !!env.cloudflareAnalyticsToken)).split("{{CLASSIFICATIONS}}");
  return (
    <>
      <Crumbs items={[["About", "/about"]]} />
      <PageHeader title={page.title}><p>{page.intro}</p></PageHeader>
      <div className="wrap grid gap-x-16 gap-y-12 py-12 lg:grid-cols-[minmax(0,44rem)_1fr]">
        <div>
          <Markdown>{before!}</Markdown>
          {after && <><dl className="rule-list my-9">{(Object.keys(CLASSIFICATION) as Classification[]).map((k) => <div key={k} className="py-5"><dt><ClassificationMark value={k} className="text-[1.125rem]" /></dt><dd className="mt-1.5">{CLASSIFICATION[k].standard}</dd></div>)}</dl><Markdown>{after}</Markdown></>}
          <p className="hint mt-12 border-t border-line pt-4">Last reviewed <DateText date={new Date(page.reviewed)} /></p>
        </div>
        <nav aria-label="Standards and policies" className="lg:justify-self-end"><h2 className="font-sans text-[1rem] font-semibold tracking-normal">Standards and policies</h2><ul className="mt-2">{Object.entries(ABOUT).map(([s, p]) => <li key={s}><Link href={`/about/${s}`} aria-current={s === slug ? "page" : undefined} className="inline-block py-1.5 text-link underline-offset-4 hover:underline aria-[current=page]:font-bold">{p.title}</Link></li>)}</ul></nav>
      </div>
    </>
  );
}
