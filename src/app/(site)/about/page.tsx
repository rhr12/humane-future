import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Section } from "@/components/ui";
import { inGroup } from "@/components/policy-links";
import { GROUPS } from "@/content/about";
export const metadata: Metadata = { title: "About", description: "Our mission, vision, values and standards." };
const VALUES: [string, string][] = [
  ["Compassion without exception", "Every animal’s experience matters. So does the dignity of the people we write to and about."],
  ["Evidence before conclusions", "We publish what a source supports and stop there. “We don’t know” is an acceptable answer."],
  ["Fairness", "Companies are asked before they are assessed, and can always reply."],
  ["Openness", "Our methods, corrections and code are public."],
  ["Privacy", "We protect the people who read, contact and contribute to this project."],
];
export default function About() {
  return (
    <>
      <div className="wrap grid gap-x-16 gap-y-10 py-14 md:py-20 lg:grid-cols-[1.350fr_1fr]">
        <div>
          <h1 className="title">About Humane Future</h1>
          <p className="mt-7 font-serif text-[clamp(1.450rem,1.200rem+1vw,2rem)] leading-[1.32]">Humane Future is an independent animal rights advocacy project dedicated to ending unnecessary animal suffering through education, corporate accountability, transparency, and compassionate action.</p>
          <h2 className="mt-12 text-[1.600rem]">Our vision</h2>
          <p className="mt-3 max-w-[56ch] text-[1.125rem]">Our vision is a world where every living being is treated with dignity, respect, and kindness.</p>
        </div>
        <div className="relative min-h-[26rem] overflow-hidden rounded-[3px]"><Image src="/images/deer-meadow.jpg" alt="A doe standing in a meadow of small blue wildflowers" fill priority sizes="(min-width: 64rem) 32rem, 100vw" className="object-cover object-[45%_50%]" /></div>
      </div>
      <div className="wrap divide-y divide-line border-t border-line">
        <Section title="What we value"><dl className="grid gap-x-14 gap-y-8 md:grid-cols-2 lg:grid-cols-3">{VALUES.map(([k, v]) => <div key={k}><dt className="font-serif text-[1.350rem] leading-snug">{k}</dt><dd className="mt-1.5 text-muted">{v}</dd></div>)}</dl></Section>
        <Section title="Legal and transparency center" id="policies" intro="How we work, what we promise, and how to hold us to it.">
          <div className="space-y-10">
            {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => (
              <div key={g} className="grid gap-x-14 gap-y-3 lg:grid-cols-[14rem_1fr]">
                <h3 className="text-[1.350rem]">{GROUPS[g]}</h3>
                <ul className="grid gap-x-14 md:grid-cols-2">
                  {inGroup(g).map((p) => <li key={p.slug} className="border-t border-line py-4"><Link className="link font-semibold" href={p.href}>{p.title}</Link><p className="text-muted">{p.intro}</p></li>)}
                </ul>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Our status"><p className="max-w-[66ch]">Humane Future is an independent, noncommercial advocacy project. It is not a registered charity, nonprofit corporation, government agency or certification program, and it does not solicit donations.</p><p className="mt-5"><Link className="btn" href="/contact">Contact us</Link></p></Section>
      </div>
    </>
  );
}
