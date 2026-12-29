import type { Metadata } from "next";
import { Crumbs, PageHeader } from "@/components/ui";
import { Frog } from "./frog";
export const metadata: Metadata = { title: "Interactive frog anatomy", description: "Explore a frog’s skin, muscles and organs, then test yourself. No dissection needed." };
export default function Page() {
  return (<><Crumbs items={[["Dissection alternatives", "/dissection"]]} /><PageHeader title="Interactive frog anatomy"><p>Peel back the layers, learn what each organ does, then test yourself.</p></PageHeader><div className="wrap py-10"><Frog /><p className="hint mt-10 max-w-[70ch]">This is an original, simplified diagram for introductory biology. For detailed study, pair it with one of the models or programs in the student center.</p></div></>);
}
