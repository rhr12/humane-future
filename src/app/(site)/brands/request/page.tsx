import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandRequestForm } from "@/components/forms";
import { Crumbs, PageHeader } from "@/components/ui";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Request a brand", description: "Ask us to research a brand’s animal-testing policy. No name or email needed." };

// Whether requests are open is known when the site runs, not when it is compiled.
export const dynamic = "force-dynamic";

export default function RequestBrand() {
  if (!env.brandRequests) notFound();
  return (
    <>
      <Crumbs items={[["Brands", "/brands"]]} />
      <PageHeader title="Request a brand"><p>Tell us which brand to look into next. We do not ask for your name or email, so we cannot reply.</p></PageHeader>
      <div className="wrap grid gap-x-16 gap-y-12 py-10 lg:grid-cols-[1.500fr_1fr]">
        <BrandRequestForm />
        <div className="prose">
          <h2 className="!mt-0">What happens next</h2>
          <p>A person reads every request. If we can find reliable sources, we research the brand and add it to the <Link href="/brands">database</Link>. How we decide is in our <Link href="/about/methodology">research methodology</Link>.</p>
          <p>A request says nothing about a brand’s practices, and we do not publish it.</p>
          <p>Do you have a correction, or do you represent a brand? <Link href="/contact">Contact us</Link> instead.</p>
        </div>
      </div>
    </>
  );
}
