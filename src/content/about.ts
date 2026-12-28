/** Policy pages. Keep the privacy page in step with what the code actually does. */
export const ABOUT: Record<string, { title: string; intro: string; reviewed: string; body: string }> = {
  methodology: {
    title: "Research methodology", intro: "How a claim gets from a source to a published page.", reviewed: "2026-12-28",
    body: `## Where we look first

We start with primary sources: a company's own published policy, a certification program's directory, legislation, regulatory filings and peer-reviewed research. News coverage, blogs and other advocacy groups can point us to a primary source, but they do not replace it.

## What we record

For each brand we look at four separate questions, because a company can answer them differently: whether finished products are tested, whether ingredients are tested, what is asked of suppliers, and whether testing is commissioned from third parties. We also record exceptions for regulators and policies for particular markets.

If we cannot find an answer, the page says "Not documented". We draw no conclusion from that.

## Verification

A named reviewer opens every source before a record is published and enters the date. Records are due for review within 12 months, or sooner if a company changes hands or changes its policy. Records past their review date are marked publicly.

## Contacting companies

We write to companies through their public channels and identify ourselves. We allow at least 30 days for a reply and send no more than two follow-ups to any one inquiry. We publish what we asked and a redacted copy of the reply.

**An unanswered message is not evidence of wrongdoing.** It is recorded only as "no response received".

## Automated tools

Software may help us find sources or draft text. A person checks every fact against its source, and approves every page, before publication.`,
  },
  classifications: {
    title: "Classification standards", intro: "Six labels, each with a published standard and a written reason.", reviewed: "2026-12-28",
    body: `Every brand has exactly one classification and a written justification on its profile. The software will not publish a brand without one.

{{CLASSIFICATIONS}}

## Rules that apply to every label

- Missing information never counts as evidence of animal testing.
- A parent company's practices are stated on the profile. They do not change the brand's own classification automatically.
- Vegan status is separate. A vegan formula can be tested on animals, and a cruelty-free product can contain animal ingredients.
- A certification counts toward verification only if it covers ingredients and suppliers as well as finished products, and is listed in the certifier's own directory on the date we checked.
- "Confirmed animal testing" requires a primary document and approval by an editor.

## Changing a classification

Companies and readers can ask us to review a classification at any time. When one changes, we record the old label, the new label and the reason.`,
  },
  "editorial-independence": {
    title: "Editorial independence", intro: "Nobody pays to be included, removed or reclassified.", reviewed: "2026-12-28",
    body: `Humane Future is an independent project. We are not affiliated with any of the companies, certification programs or organizations listed on this site.

- We accept no payment, products or advertising from companies we cover.
- We use no affiliate links. We earn nothing if you buy something.
- Companies may correct facts and add a response. They do not approve our conclusions.
- We advocate for ending unnecessary animal suffering, and we say so openly. Opinion pieces are labeled as opinion and kept apart from research records.

If this ever changes, we will say so on this page before it takes effect.`,
  },
  evidence: {
    title: "Evidence requirements", intro: "What counts as proof, and for which kinds of claim.", reviewed: "2026-12-28",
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
  transparency: {
    title: "Transparency policy", intro: "What we publish about our own work, and what we hold back.", reviewed: "2026-12-28",
    body: `## What we publish

- The source and verification date for each record.
- The questions we ask companies, and redacted replies.
- The criteria behind transparency scores.
- Every correction and retraction.
- The source code of this website.

## What we keep private

- Names and contact details of individual employees.
- Unredacted correspondence and internal notes.
- The identity of anyone who contacts us in confidence.
- Personal information about the people who run or contribute to this project.

Documents are redacted, stripped of hidden metadata and approved by a person before publication.

## Our status

Humane Future is an independent advocacy project. It is not a registered charity or nonprofit organization, and it does not solicit donations.`,
  },
  corrections: {
    title: "Corrections policy", intro: "We fix mistakes quickly and in public.", reviewed: "2026-12-28",
    body: `## How to report an error

Use the [contact form](/contact?topic=correction) and include a source if you can. You do not need to give your name.

## What we do

- **Correction:** a fact was wrong. We fix it and describe what changed.
- **Clarification:** the facts were right but the wording misled.
- **Update:** new information changed the picture after publication.
- **Retraction:** the central claim does not stand. The article stays online, marked as retracted, with the reason.

Every one of these is listed on the [corrections page](/news/corrections). Spelling and formatting fixes are not listed.

If a correction affects a brand's classification, we review the profile at the same time.`,
  },
  privacy: {
    title: "Privacy policy", intro: "We collect as little as we can, and we never sell it.", reviewed: "2026-12-28",
    body: `## Visiting the site

You can use the whole site without an account. We set no tracking or advertising cookies.

{{THIRD_PARTIES}}

We count page views as daily totals per page. A count contains no IP address, device identifier, location or referring site. If your browser sends a Do Not Track or Global Privacy Control signal, your visit is not counted.

To prevent abuse of our forms, we keep a scrambled, one-way code derived from your connection. It changes every day and expires within hours.

## Newsletter

If you subscribe, we store your email address in encrypted form. We use it only to send the newsletter, after you confirm. Every message includes a link that deletes your address immediately. Unconfirmed addresses are deleted after 30 days. Our emails contain no tracking pixels.

## Contact form

Messages, and your email address if you give one, are encrypted when stored. We delete them within 12 months of dealing with them.

## Templates and tools

What you type into a letter template stays in your browser. Your checklist and your light or dark mode choice are saved only on your device. When you look up your representatives, your state and county are used to load the page and are not recorded by us.

## Links to other sites

Petitions, contact forms and company pages belong to other organizations with their own privacy policies.

## Children and young people

You may read everything here at any age. The newsletter is for people aged 13 or older. If you are under 18, please check with a parent or guardian before sharing contact details here or with any organization we link to.

## Your choices

You can ask for a copy of your information, or for its deletion, through the [contact form](/contact?topic=privacy).`,
  },
  terms: {
    title: "Terms of use", intro: "The short version: use our work, credit it, and check important facts yourself.", reviewed: "2026-12-28",
    body: `## Information, not professional advice

We work to be accurate, but policies, prices, ingredients and laws change. Nothing here is legal, medical or purchasing advice. Check the linked source and the product label before you rely on something.

## Names and trademarks

Company, brand and certification names belong to their owners. We use them to identify what we are describing. Their use does not imply endorsement in either direction.

## Using our work

You may quote and link to our pages with credit to Humane Future. The website's source code is published under the GNU Affero General Public License, version 3 or later. Photographs remain under the licenses on our [photo credits](/about/photo-credits) page.

## Using the tools responsibly

Contact details and templates are for lawful, respectful, individual communication. Do not use them to harass anyone, impersonate someone else or send bulk messages.

## Other websites

We link to sites we do not control and are not responsible for their content.`,
  },
  accessibility: {
    title: "Accessibility", intro: "This site should work for everyone, including people who use assistive technology.", reviewed: "2026-12-28",
    body: `We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.

- Everything can be reached and used with a keyboard, with a visible focus indicator.
- Status labels use words and icons as well as color.
- The site respects your system's reduced motion and dark mode settings.
- Search and filters work without JavaScript.

We run automated accessibility checks on our pages. Automated checks cannot catch everything, and we have not yet had an independent audit.

If something does not work for you, [tell us](/contact?topic=accessibility). Describe the page and the technology you use, and we will try to fix it or send you the information another way.`,
  },
};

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

/** Fills in the privacy page with what this installation really does. */
export function thirdParties(cloudflare: boolean, analytics: boolean) {
  if (!cloudflare && !analytics) return "Pages load nothing from other companies' servers.";
  const out = ["Cloudflare, Inc. delivers this site and protects it from attacks. To do that, it handles your IP address and the pages you request, and it may set a short-lived security cookie. It works on our behalf under its [privacy policy](https://www.cloudflare.com/privacypolicy/)."];
  if (analytics) out.push("We also use Cloudflare Web Analytics to see which pages are read and how fast they load. It sets no cookies and builds no profile of you. We do not load it on the contact, newsletter, search, representative or student pages, or if your browser sends a Do Not Track or Global Privacy Control signal.");
  return out.join("\n\n");
}

/** The static site collects less, so its privacy page says something different. */
export function forStaticSite(body: string, analytics: boolean) {
  const replace: [RegExp, string][] = [
    [/We count page views as daily totals[^]*?expires within hours\./, analytics ? "This site has no server of its own that records visits. Our web host, Cloudflare, handles every request as described above." : "We do not count visits. This site has no server of its own that records them. Our web host, Cloudflare, handles every request as described above."],
    [/(## Newsletter\n\n)[^\n]+/, "$1Email news is not available yet, so we collect no addresses for it. You can follow the [RSS feed](/feed.xml) without giving us any information."],
    [/## Contact form\n\n[^\n]+/, "## Email\n\nThis site cannot receive messages by itself. If you write to our project mailbox, our email providers and authorized staff handle your address and your message. We delete them within 12 months of dealing with them."],
    [/When you look up your representatives[^\n]+/, "When you look up your representatives, your browser downloads the list for your state. Your county stays in your browser. Search words and filters are applied in your browser too, but they appear in the page address, which our web host can see."],
    [/ The newsletter is for people aged 13 or older\./, ""],
    [/through the \[contact form\]/, "through our [contact page]"],
    [/Use the \[contact form\]/, "Use our [contact page]"],
    [/- Search and filters work without JavaScript\./, "- Every published record can be read without JavaScript. Search and filters need it."],
  ];
  return replace.reduce((text, [from, to]) => text.replace(from, to), body);
}
