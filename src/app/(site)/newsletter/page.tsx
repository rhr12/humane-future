import type { Metadata } from "next";
import { NewsletterForm, SubscriptionForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { one, type Params } from "@/lib/format";
export const metadata: Metadata = { title: "Newsletter", robots: { index: false }, referrer: "no-referrer" };
export default async function Newsletter({ searchParams }: { searchParams: Promise<Params> }) {
  const token = one(await searchParams, "token");
  return (<><PageHeader title="Newsletter"><p>{token ? "Confirm your subscription, or remove your address completely." : "Occasional news about investigations and corrections."}</p></PageHeader><div className="wrap max-w-[44rem] py-10 !ml-0 lg:!ml-auto">{token ? <SubscriptionForm token={token} /> : <NewsletterForm />}</div></>);
}
