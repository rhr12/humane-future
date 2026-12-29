import { MAILBOX } from "./contacts";

/**
 * Policy pages. They must describe what the software really does, so parts of the text depend
 * on how this copy is set up. Every text is a draft until someone qualified has reviewed it:
 * see src/lib/policy-review.ts.
 */
export type Setup = {
  /** A server answers visitors, so forms and page counts work. False on static hosting. */
  server: boolean;
  /** Visitors reach the site through Cloudflare. */
  cloudflare: boolean;
  /** Cloudflare Web Analytics is switched on. */
  analytics: boolean;
  /** Visitors can ask for a brand to be researched. */
  requests: boolean;
};
type Group = "legal" | "standards" | "conduct";
type Policy = { title: string; short?: string; intro: string; group: Group; reviewed: string; body: string | ((s: Setup) => string) };
const mail = (m: keyof typeof MAILBOX) => `[${MAILBOX[m].email}](mailto:${MAILBOX[m].email})`;
const lines = (...parts: (string | false)[]) => parts.filter(Boolean).join("\n\n");

export const GROUPS: Record<Group, string> = { legal: "Privacy and legal", standards: "Standards and accountability", conduct: "Conduct and safety" };

export const ABOUT: Record<string, Policy> = {
  privacy: {
    title: "Privacy policy", short: "Privacy", intro: "We collect as little as we can, and we never sell it.", group: "legal", reviewed: "2026-12-29",
    body: ({ server, cloudflare, analytics, requests }) => lines(
      `## The short version

- You can use the whole site without an account, and without telling us who you are.
- There is no advertising, and nothing here follows you to other sites.
- We do not sell or rent personal information, or share it for advertising.
- We hold personal information only if you choose to ${server ? "send us a message, subscribe or write to us" : "write to us"}.`,
      "## When you visit",
      cloudflare
        ? `Cloudflare, Inc. ${server ? "delivers this site and protects it from attacks" : "stores this site's pages, delivers them and protects them from attacks"}. To do that, it handles your IP address, your browser type and the pages you request, under its [privacy policy](https://www.cloudflare.com/privacypolicy/). It shows us totals, such as the number of requests and the countries they came from. If it blocks a request that looks like an attack, it can show us that request's IP address for a limited time. We use that only to protect the site.`
        : "Pages load nothing from other companies' servers.",
      analytics
        ? `We use Cloudflare Web Analytics to see which pages are read and how fast they load. For each page counted, Cloudflare receives the page address, the site that linked to it, the type of device, browser and operating system, the country, and loading times. We see only totals. Cloudflare says it [does not collect or use visitors' personal data](https://developers.cloudflare.com/web-analytics/about/) for this service. It sets no cookies.

The measuring script never loads on the contact, newsletter, search, representative or student dissection pages, on an address that contains a search or filter, or in a browser that sends a Do Not Track or Global Privacy Control signal.`
        : cloudflare && !server && "We do not use an analytics service.",
      server && `We count page views as daily totals per page. A count contains no IP address, device identifier, location or referring site. If your browser sends a Do Not Track or Global Privacy Control signal, your visit is not counted.

To prevent abuse of our forms, we keep a scrambled, one-way code derived from your connection. It changes every day and expires within hours.`,
      `## Do Not Track

We do not track you across other sites, so a Do Not Track signal does not change that. ${analytics || server ? "It does switch off our own counting, and so does Global Privacy Control." : ""}`.trim(),
      "## Tools on this site",
      `What you type into a letter template stays in your browser. Your checklist and your light or dark mode choice are saved only on your device. See [cookies and saved settings](/about/cookies).`,
      server
        ? "When you look up your representatives, your state and county are used to load the page and are not recorded by us."
        : "When you look up your representatives, your browser downloads the list for your state. Your county stays in your browser. Search words and filters are applied in your browser too, but they appear in the page address, which our web host can see.",
      server && `## Newsletter

If you subscribe, we store your email address in encrypted form. We use it only to send the newsletter, after you confirm. Every message includes a link that deletes your address immediately. Unconfirmed addresses are deleted after 30 days. Our emails contain no tracking pixels.

## Contact form

Messages, and your email address if you give one, are encrypted when stored. We delete them within 12 months of dealing with them.`,
      `## If you email us

We receive your address, your message and anything you attach. Our mail is hosted by Apple's iCloud Mail, under [Apple's privacy policy](https://www.apple.com/legal/privacy/). We use your message to answer you and to correct or extend our research. Only people working on the project read it.

We aim to delete ordinary messages within 12 months of dealing with them. We keep company responses and correction requests for as long as the record they concern is published, because they explain why it says what it says. We do not publish your message or your name without your permission.

Please leave out anything we do not need, such as your home address, your school or information about your health.`,
      requests && `## Brand requests

When you ask us to research a brand, we receive the brand and any note you add, with the time. The form does not ask who you are, and we do not store your IP address or anything about your device with the request. Please do not put personal details in the note. ${server ? "" : "Cloudflare holds the request until our own computer collects it, usually within an hour, and deletes it after 30 days at the latest. "}We store it in encrypted form and delete it within 12 months of dealing with it.`,
      !server && `## What this site cannot do\n\n${requests ? "Apart from brand requests, this" : "This"} site cannot receive forms, so nothing else you type here reaches us unless you send an email yourself. Email news is not available yet, so we collect no addresses for it.`,
      `## Who else receives information

- ${cloudflare ? "**Cloudflare,** as described above." : "**Nobody,** when you only read the site."}
- **Apple,** if you email us.
- **Authorities,** only if the law requires it. We would tell you if we are allowed to.

These companies may handle information in the United States and other countries.

## Links to other sites

Petitions, official contact forms, company pages and learning tools belong to other organizations. Once you follow a link, their privacy practices apply, and they may differ from ours. Read their policy before you give them your details.

## Children and young people

See [children's privacy](/about/childrens-privacy).

## Your choices

Write to ${mail("privacy")} to ask what we hold about you, or to have it corrected or deleted. We may ask for enough information to be sure the request is yours, and we will not ask for more than that. We aim to answer within 30 days. The law where you live may give you further rights.

## Changes

We change this page when the site changes. The date below shows the latest version, and earlier versions can be seen in the public [source code](https://github.com/rhr12/humane-future).`,
    ),
  },
  "childrens-privacy": {
    title: "Children's privacy", intro: "Everything here can be read and used without telling us anything about yourself.", group: "legal", reviewed: "2026-12-29",
    body: ({ server, analytics, requests }) => `This site is written for a general audience, and some pages are made for students. None of it asks children for personal information.

## What students can use without giving any information

The virtual frog, the quiz, the state policy table, the letter templates, the checklist and the downloads all work without an account, a name or an email address. Answers and letters stay in the browser on your device. We cannot see them.${requests ? " The form for requesting a brand asks only for the brand and an optional note." : ""}${analytics ? " We do not load our visitor statistics on the student dissection pages." : ""}

## If you are under 13

Please do not email us${server ? ", use the contact form or subscribe to the newsletter" : ""}. Ask a parent, guardian or teacher to write for you.

If we learn that a child under 13 has written to us, we will not add the address to any list or use it for anything else. We may answer once, and then delete the message and the address.

## If you are 13 to 17

Check with a parent or guardian before you contact us, a company or an organization we link to. You never need to tell us your age, your school, your address or your full name.

## For parents, guardians and teachers

If you think a child has sent us personal information, write to ${mail("privacy")}. You can ask to see it and have it deleted.

Letter templates have spaces for a name and a class. Those are filled in on your own device, and you decide whether to send the letter. Learning tools and petitions on other websites have their own rules, including age limits.

## The law

In the United States, the Children's Online Privacy Protection Act (COPPA) sets rules for collecting personal information from children under 13. We do not claim to be exempt from it or from any other privacy law. We follow the same principle whether or not a law requires it: do not collect information from children. The Federal Trade Commission explains the law in its [questions and answers](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions).`,
  },
  cookies: {
    title: "Cookies and saved settings", short: "Cookies", intro: "We set no cookies. Two small settings are saved on your own device.", group: "legal", reviewed: "2026-12-29",
    body: ({ cloudflare, analytics }) => lines(
      `## What this site saves

| Name | What it does | Where it goes |
| --- | --- | --- |
| hf-theme | Remembers light or dark mode, once you choose one | Stays on your device |
| hf-checklist | Remembers which boxes you ticked in the activism checklist | Stays on your device |

These are saved in your browser's local storage, not in cookies, and are never sent to us. Clear them at any time in your browser's settings for this site. Everything else keeps working.`,
      cloudflare && `## Our web host

Cloudflare may set a [security cookie](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/) if it needs to tell a person from an automated attack. It is used for protection, not for advertising.`,
      analytics && "## Visitor statistics\n\nCloudflare Web Analytics works without cookies or saved identifiers.",
      `## What we do not use

There are no advertising cookies, tracking pixels, social media buttons that report back, or embedded videos. That is why you see no cookie banner.`,
    ),
  },
  terms: {
    title: "Terms of use", short: "Terms", intro: "The short version: use our work, credit it, and check important facts yourself.", group: "legal", reviewed: "2026-12-29",
    body: `By using this site you agree to these terms. If you do not agree, please do not use it.

## Who we are

Humane Future is an independent, noncommercial animal rights advocacy project. It is not a registered charity, a nonprofit corporation, a government agency or a certification program. Nothing here is an official approval of a product or a company.

## Information, not professional advice

We work to be accurate, but policies, prices, ingredients and laws change. Nothing here is legal, medical, veterinary or purchasing advice. Check the linked source and the product label before you rely on something.

## Our classifications

A classification describes the documents we found on the date shown. It is not a certification, and it is not a prediction. "Insufficient evidence" means only that. If you think a classification is wrong, [appeal it](/about/corrections).

## Names and trademarks

Company, brand and certification names belong to their owners. We use them to identify what we are describing. Their use does not imply endorsement in either direction.

## Using our work

See [copyright and licensing](/about/licensing) for what you may copy and how to credit it.

## Using the tools responsibly

Contact details, letters and scripts are for lawful, respectful, individual communication. Our [advocacy code of conduct](/about/advocacy-code) applies. Do not use this site to harass or threaten anyone, impersonate someone, send bulk messages, publish private details, or disrupt a service.

## Young people

You may read everything here at any age. If you are under 18, please use the site with the knowledge of a parent or guardian.

## Other websites

We link to sites we do not control. We are not responsible for their content or their privacy practices.

## No warranty

The site is provided as it is, without a promise that it is complete, current or always available. As far as the law allows, the project and its contributors are not liable for losses that come from using it. Nothing in these terms removes rights that the law does not allow you to give up.

## Changes and questions

We may update these terms, and the date below shows when we last did. Write to ${mail("contact")} with questions.`,
  },
  licensing: {
    title: "Copyright and licensing", short: "Copyright", intro: "What you may reuse, and how to credit it.", group: "legal", reviewed: "2026-12-29",
    body: `## What you may use

| Material | License | What to do |
| --- | --- | --- |
| Website software and the original text supplied with it | [GNU AGPL, version 3 or later](https://www.gnu.org/licenses/agpl-3.0.html) | Keep the license, and share the source of changed versions that you run for others |
| Brand profiles, investigations and articles we publish | All rights reserved, with the permission below | Credit Humane Future and link to the page |
| Printable handouts and social images | Free to print, copy and share unchanged | Keep our name on them |
| Photographs | Creative Commons Attribution 2.0 | Credit the photographer, as on [photo credits](/about/photo-credits) |
| Fonts | SIL Open Font License | See the files beside the fonts |

**Our permission for published records:** you may quote them, link to them, and use them in school work, journalism and noncommercial advocacy, with credit and without changing their meaning. Include the date, because records change. For anything else, ask us.

## What you may not suggest

The Humane Future name and the rabbit-and-leaf logo identify this project. Do not use them in a way that suggests we certify, approve or sponsor a product, company or campaign.

## Other people's material

Company names, logos and quotations belong to their owners. We quote only what is needed to report and comment on a public statement, and we link to the original.

## If we have used something of yours

Write to ${mail("contact")} with the address of the page, what the work is, and how you are connected to it. Do not send identity documents. We aim to reply within 7 days, and will take the material down while we look into a credible complaint.`,
  },
  "editorial-standards": {
    title: "Editorial standards", intro: "How we decide what to publish, and how we keep it fair.", group: "standards", reviewed: "2026-12-29",
    body: `## Every record goes through the same steps

1. **Research.** Facts are entered as unreviewed research, which only the project can see.
2. **Check.** For sources, companies and brands, a person opens each source and records the date. Contacts, learning resources, petitions and state rules may be checked by artificial intelligence instead. Their pages then say "Checked against its source with AI" and give the date. "Verified" always means that a person checked.
3. **Reply.** A company is asked before we publish that testing is documented.
4. **Approval.** An editor approves each source, company and brand one at a time. Records checked with AI may be approved as a group. The software refuses if a source, a date or a justification is missing, and records who approved it.
5. **Review.** Records are checked again within 12 months. Overdue records say so in public.

## Fairness to companies

- We describe documents, not motives.
- We say who made each claim: a scientist, an authority, the company, another organization or us.
- Silence is reported as silence. It is never presented as an admission.
- We include a company's answer, and link to its own policy.
- When reliable sources disagree, we say "conflicting evidence" and show both.

## Fairness to people

We write about organizations. We do not publish employees' names, direct phone numbers or private addresses, and we contact companies only through their official channels.

## Facts and opinion

We advocate for ending unnecessary animal suffering, and we say so openly. Opinion pieces are labeled and kept apart from research records.

## Automated tools

Software, including artificial intelligence, may help us find sources, draft text or write code. It cannot publish: a person approves every release. A person checks every claim about a company against its source first. Contacts, learning resources, petitions and state rules may be checked only by artificial intelligence, which makes mistakes, so follow the source link before you rely on one. Those records are labeled.

## Invented examples

The software comes with invented companies for testing. They are tagged "Fictional demo", and the live site is built so that it cannot show them. If you ever see one here, please tell us.

## Independence

See [editorial independence](/about/editorial-independence), [evidence requirements](/about/evidence) and our [corrections and appeals policy](/about/corrections).`,
  },
  methodology: {
    title: "Research and classification methodology", short: "Research methodology", intro: "How a claim gets from a source to a published page.", group: "standards", reviewed: "2026-12-29",
    body: `## Where we look first

We start with primary sources: a company's own published policy, a certification program's directory, legislation, regulatory filings and peer-reviewed research. News coverage, blogs and other advocacy groups can point us to a primary source, but they do not replace it.

## What we record

For each brand we look at four separate questions, because a company can answer them differently: whether finished products are tested, whether ingredients are tested, what is asked of suppliers, and whether testing is commissioned from third parties. We also record exceptions for regulators and policies for particular markets.

If we cannot find an answer, the page says "Not documented". We draw no conclusion from that.

## How a classification is chosen

We ask these questions in order:

1. Is there a current independent certification that covers finished products, ingredients and suppliers, listed in the certifier's own directory? Then the brand is **independently certified**.
2. Does a primary document show that the company conducts or commissions animal testing? Then testing is **documented**, but only after the company has had the chance to reply.
3. Do reliable sources contradict each other? Then the evidence is **conflicting**.
4. Does the company's policy allow exceptions where an authority requires testing? Then it **allows regulatory exceptions**.
5. Does the company say it does not test? Then it is **company-reported**.
6. Otherwise there is **insufficient evidence**. A brand with an open inquiry may be marked **under investigation** instead.

The [classification standards](/about/classifications) define each label.

## Dates and verification

For sources, companies and brands, a reviewer opens every source before a record is published and enters the date. Contacts, learning resources, petitions and state rules may instead be checked against their source by artificial intelligence. Those records say so, with the date. We show when a source was published, or say that it carries no date. Records are due for review within 12 months, or sooner if a company changes hands or changes its policy. Records past their review date are marked publicly.

## Contacting companies

We write to companies through their public channels and identify ourselves as Humane Future. We allow at least 30 days for a reply and send no more than two follow-ups to any one inquiry. We publish what we asked and a redacted copy of the reply.

**An unanswered message is not evidence of wrongdoing.** It is recorded only as "no response received".

## Limits

We are a small project working from public documents. We cannot inspect laboratories or supply chains, and companies change faster than our records. Tell us at ${mail("research")} if you know of a document we have missed.`,
  },
  classifications: {
    title: "Classification standards", intro: "Seven labels, each with a published standard and a written reason.", group: "standards", reviewed: "2026-12-29",
    body: `Every brand has exactly one classification and a written justification on its profile. The software will not publish a brand without one.

{{CLASSIFICATIONS}}

## Rules that apply to every label

- Missing information never counts as evidence of animal testing. Neither does the absence of a certification.
- A parent company's practices are stated on the profile. They do not change the brand's own classification automatically.
- Vegan status is separate. A vegan formula can be tested on animals, and a cruelty-free product can contain animal ingredients.
- A certification counts only if it covers ingredients and suppliers as well as finished products, and is listed in the certifier's own directory on the date we checked.
- "Documented animal testing" requires a dated primary document, a chance for the company to reply, and approval by an editor.

## What you will not find here

- **Unreviewed research.** Brands we are still checking are not shown. If a brand is missing, that says nothing about its practices.
- **Invented examples.** Records tagged "Fictional demo" exist only in test copies of this software.

## Changing a classification

Anyone can [ask us to review a classification](/about/corrections). When one changes, we record the old label, the new label and the reason.`,
  },
  evidence: {
    title: "Evidence requirements", intro: "What counts as proof, and for which kinds of claim.", group: "standards", reviewed: "2026-12-28",
    body: `We label each source by what kind of statement it makes.

| Kind of source | What it can support |
| --- | --- |
| Scientific evidence | A finding, within the limits of the study |
| Official record | What a law, regulation or agency says |
| Corporate claim | What a company says about itself |
| Advocacy position | What an organization believes or asks for |
| Editorial opinion | An argument, never a fact |

## Minimum standards

- **A brand's policy:** the company's own published words, linked and dated.
- **A certification:** the certifier's own directory.
- **Animal testing by a company:** a disclosure by the company, a regulatory filing or a comparable primary document. Another group's list is not enough.
- **A legal statement:** the statute, regulation or official policy, for a named jurisdiction.
- **A statistic:** the original publication, with its date.

We quote exactly or mark the text as our summary.`,
  },
  corrections: {
    title: "Corrections and appeals policy", short: "Corrections and appeals", intro: "We fix mistakes in public, and anyone can challenge what we publish.", group: "standards", reviewed: "2026-12-29",
    body: `## Report a mistake

Write to ${mail("corrections")}, or use the [contact page](/contact?topic=correction). Tell us the page, what is wrong and, if you can, a source. You do not need to give your name.

## Appeal a classification

A company, or anyone else, can dispute a classification or a factual claim. It costs nothing, and you do not need a lawyer. Please include:

- the page and the statement you dispute
- what you believe is correct
- a document we can check and cite, such as a published policy
- whether you are writing for the company

Use an official company address if you represent one, so that we can confirm it. We will not publish the name of the employee who writes.

## What happens next

1. We aim to acknowledge your message within 7 days.
2. We open the sources again, with yours. If someone other than the original reviewer is available, that person decides.
3. We aim to give you a decision and our reasons within 30 days. If we need longer, we say so.
4. If a claim cannot be supported while we look into it, we take the page down until it can.
5. If we keep the classification, you may send a statement. We add it to the record with a link to your policy, shortened only by agreement.

You can appeal again whenever there is new evidence.

## How changes appear

- **Correction:** a fact was wrong. We fix it and describe what changed.
- **Clarification:** the facts were right but the wording misled.
- **Update:** new information changed the picture after publication.
- **Retraction:** the central claim does not stand. The article stays online, marked as retracted, with the reason.

Every one of these is listed on the [corrections page](/news/corrections). Spelling and formatting fixes are not listed.`,
  },
  transparency: {
    title: "Organizational transparency", intro: "What we are, what we publish about our own work, and what we hold back.", group: "standards", reviewed: "2026-12-29",
    body: `## What we are

Humane Future is an independent, noncommercial animal rights advocacy project. It is **not**:

- a registered charity, a nonprofit corporation or a tax-exempt organization
- a government agency
- a certification program, or a member of one
- affiliated with any company or organization described here

## Money

We do not ask for donations, sell anything or carry advertising. We accept no payment, products or commissions from companies we cover. The running costs are small, and the project pays them itself. If this changes, we will say so here first.

## What we publish

- The sources and verification date for each record.
- The questions we ask companies, and redacted replies.
- The criteria behind transparency scores.
- Every correction and retraction.
- The [source code](https://github.com/rhr12/humane-future) of this website.

## What we keep private

- Names and contact details of individual employees.
- Unredacted correspondence and internal notes.
- The identity of anyone who contacts us in confidence.
- Personal information about the people who run or contribute to this project. We protect it for their safety, and answer for our work through the policies on this site.

Documents are redacted, stripped of hidden metadata and approved by a person before publication.

## Holding us to account

Challenge anything here through our [corrections and appeals policy](/about/corrections). Journalists can write to ${mail("press")}.`,
  },
  "editorial-independence": {
    title: "Editorial independence", intro: "Nobody pays to be included, removed or reclassified.", group: "standards", reviewed: "2026-12-28",
    body: `Humane Future is an independent project. We are not affiliated with any of the companies, certification programs or organizations listed on this site.

- We accept no payment, products or advertising from companies we cover.
- We use no affiliate links. We earn nothing if you buy something.
- Companies may correct facts and add a response. They do not approve our conclusions.
- We advocate for ending unnecessary animal suffering, and we say so openly. Opinion pieces are labeled as opinion and kept apart from research records.

If this ever changes, we will say so on this page before it takes effect.`,
  },
  "advocacy-code": {
    title: "Advocacy code of conduct", short: "Advocacy code", intro: "Kindness is the point, so it applies to people too.", group: "conduct", reviewed: "2026-12-29",
    body: `This code applies to everything we suggest, and to anyone who acts using our resources or our name.

## What we ask

- **Be peaceful and lawful.** Follow the law, school rules and the rules of the place you are in.
- **Be truthful.** Say only what the evidence supports, and link to it. "Insufficient evidence" is not an accusation.
- **Be respectful.** The person who answers the phone did not write the policy.
- **Speak for yourself.** Use your own words and your own name or none, and write once.
- **Use official channels.** Contact companies and representatives through the public contact points they provide.

## What we do not accept

- Harassment, threats, intimidation or hateful language.
- Publishing or sharing anyone's private details.
- Pretending to be someone else, or signing for another person.
- Spam, automated messages, fake accounts or fake reviews.
- Targeting individual employees, their families or their homes.
- Trespassing, damaging property or taking animals.

We do not send messages, make calls or sign petitions for you, and we run no mass email campaigns.

## Staying safe

Share as little about yourself as you can. If you are under 18, plan with a parent, guardian or teacher you trust, and do not meet people you know only online. Stop if a conversation turns hostile. If you are in danger, contact local emergency services.

If you see an animal being harmed, contact your local animal control agency or police. Do not step in yourself if it is not safe.

## If someone breaks this code

Tell us at ${mail("advocacy")}. We do not work with, link to or promote campaigns that break this code.`,
  },
  accessibility: {
    title: "Accessibility statement", short: "Accessibility", intro: "This site should work for everyone, including people who use assistive technology.", group: "conduct", reviewed: "2026-12-29",
    body: ({ server }) => `We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. We have not been independently audited, so we do not claim full conformance.

## What we do

- Everything can be reached and used with a keyboard, with a visible focus indicator.
- Status labels use words and icons as well as color.
- The site respects your system's reduced motion and dark mode settings.
- ${server ? "Search and filters work without JavaScript." : "Every published record can be read without JavaScript. Search and filters need it."}

## How we check

Automated tests check our main page types for accessibility problems, in light and dark mode, whenever the software changes. Automated tests cannot catch everything, and the site has not yet been tested with people who use assistive technology.

## Known limits

- Some documents published by companies and agencies may not be accessible. We summarize them on the page.
- Petitions, forms and learning tools on other websites are outside our control.

## If something does not work for you

Write to ${mail("contact")}. Describe the page and, if you like, the technology you use. We aim to reply within 7 days, and will try to fix the problem or send you the information another way.`,
  },
  security: {
    title: "Responsible security disclosure", short: "Security disclosure", intro: "If you find a weakness, we would like to hear it from you first.", group: "conduct", reviewed: "2026-12-29",
    body: `## How to report

Write to ${mail("security")}. Say what you found, how to reproduce it, and what someone could do with it. Please do not include other people's personal data, and do not post the problem publicly while we work on it.

## What to expect

This is a small volunteer project. We aim to reply within 7 days, put serious problems first, and tell you when they are fixed. With your permission, we will credit you. We cannot pay rewards.

## What you may test

The [source code](https://github.com/rhr12/humane-future) is public. Please test on your own copy.

On the live site, please do not:

- run automated scanners, or send enough traffic to slow it down
- try to reach accounts, mailboxes or computers that belong to the project or its contributors
- use deception against people, or physical access
- view, change or keep data that is not yours

Our web host and our mail provider run their own reporting programs. Report problems in their services to them.

## Good faith

If you follow this page in good faith and report what you find promptly, we will treat your work as helpful and will not take legal action against you for it. We cannot speak for other companies or for the authorities.

## What we do to protect the site

No system is perfectly secure. We reduce what could go wrong by collecting little, keeping research and correspondence apart from the public website, and checking what we publish before it goes online. Details are published with the source code.`,
  },
};

export const policyText = (slug: string, setup: Setup) => { const { body } = ABOUT[slug]!; return typeof body === "string" ? body : body(setup); };

export const PHOTOS: { file: string; what: string; title: string; author: string; url: string }[] = [
  { file: "hero-rabbit", what: "Cottontail rabbit in long grass (mirrored and enlarged)", title: "DSC_0124", author: "N.A. Booth", url: "https://www.flickr.com/photos/nickbooth/9498255352" },
  { file: "rabbit-clover", what: "Cottontail rabbit in clover", title: "Rabbit at Lawrence", author: "N1NJ4", url: "https://www.flickr.com/photos/dist0rtedwave/9087393139" },
  { file: "rabbit-portrait", what: "Eastern cottontail rabbit", title: "Eastern Cottontail Rabbit (Sylvilagus floridanus)", author: "Jim, the Photographer", url: "https://www.flickr.com/photos/jcapaldi/7823438884" },
  { file: "sheep-hills", what: "Sheep above a valley", title: "Rhondda Sheep", author: "Griffin Guiding", url: "https://www.flickr.com/photos/79553013@N00/8971621459" },
  { file: "sheep-field", what: "Sheep in a green field", title: "bahhhhhhhhh", author: "Darren Inouye", url: "https://www.flickr.com/photos/inouye/6368135879" },
  { file: "fox-sleeping", what: "Sleeping red fox", title: "Sleeping Fox", author: "Anthony Quintano", url: "https://www.flickr.com/photos/quintanomedia/16135742949" },
  { file: "vole-moss", what: "Bank vole on moss", title: "DSC01737_edited-1", author: "steve", url: "https://www.flickr.com/photos/carnagevisors/7074825489" },
  { file: "frog-leaf", what: "Small frog on a leaf", title: "The Garden Lights", author: "TimothyJ", url: "https://www.flickr.com/photos/15572047@N00/16227027432" },
  { file: "frog-pond", what: "Daruma pond frog", title: "Tokyo Daruma Pond Frog", author: "DaraKero_F", url: "https://www.flickr.com/photos/darakero/5004050238" },
  { file: "deer-path", what: "White-tailed deer on a path", title: "About to Take Flight", author: "Emery Way", url: "https://www.flickr.com/photos/emeryway/3023093907" },
  { file: "deer-meadow", what: "Doe among wildflowers", title: "IMG_0096", author: "Casey Brown", url: "https://www.flickr.com/photos/cbrown1023/2668203834" },
];
