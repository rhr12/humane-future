import type { Metadata } from "next";
import { Crumbs, PageHeader } from "@/components/ui";
import { Checklist } from "./checklist";

export const metadata: Metadata = { title: "Personal activism checklist", description: "Practical steps for helping animals at home, at school and in public life." };
const GROUPS: [string, string[]][] = [
  ["At home", ["Look up five products I already use", "Replace one product when it runs out, not before", "Learn which certification logos involve independent audits", "Share the brand database with one person"]],
  ["Speaking up", ["Send one polite question to a company", "Save the reply, and note whether it was automatic", "Call or write to one of my members of Congress", "Sign a petition on the organizer’s official page"]],
  ["At school or college", ["Find out my state’s student choice policy", "Ask my science teacher which dissection alternatives are available", "Try the interactive frog anatomy tool", "Suggest a free loan of humane science materials"]],
  ["Checking the facts", ["Trace one claim back to its original source", "Notice whether a source is science, a corporate claim or an opinion", "Report an error I found, here or elsewhere"]],
  ["Looking after myself", ["Take a break from distressing content", "Find one other person who cares about this", "Celebrate something that went right"]],
];
export default function Page() {
  return (<><Crumbs items={[["Action center", "/action"]]} /><PageHeader title="Personal activism checklist"><p>Work through it in any order. Your progress is saved only in this browser.</p></PageHeader><div className="wrap py-10"><Checklist groups={GROUPS} /></div></>);
}
