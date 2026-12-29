/** Original, organization-neutral content every installation needs. Safe to re-run: existing rows are left alone. */
import "dotenv/config";
import type { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";

const criteria = [
  ["public-policy", "A public policy", "The company publishes a specific animal-testing policy that a customer can find without asking."],
  ["scope", "Clear scope", "The policy distinguishes finished products, ingredients, suppliers and testing by third parties."],
  ["exceptions", "Exceptions disclosed", "The policy says plainly whether and where regulators may require or conduct testing."],
  ["evidence", "Evidence offered", "The company supports its statements with documents, such as a certification or supplier standard."],
  ["responsiveness", "Responsiveness", "A person replied to our inquiry with information specific to our questions."],
] as const;

const templates: Prisma.MessageTemplateCreateManyInput[] = [
  { slug: "company-questions", title: "Ask a company about animal testing", kind: "EMAIL", audience: "Companies", description: "Four direct questions that vague statements often leave open.", subject: "Questions about your animal-testing policy", body: `Hello,

I am a customer and would like to understand the animal-testing policy for {{Brand or product}}. Could you please tell me:

1. Are finished products tested on animals by the company, or by anyone on its behalf?
2. Are ingredients tested on animals, by you or by your suppliers? Is there a cut-off date?
3. Do you sell in any market where authorities may require or conduct animal testing? If so, how do you handle it?
4. Do you hold an independent certification that covers ingredients and suppliers?

A link to a public document would be ideal. Thank you for your time.

Kind regards,
{{Your name}}` },
  { slug: "company-certification", title: "Encourage a company to certify", kind: "EMAIL", audience: "Companies", description: "For brands that say they are cruelty-free but have no independent certification.", subject: "Independent certification for {{Brand}}", body: `Hello,

I was glad to read that {{Brand}} does not test on animals. I would find it easier to choose your products, and recommend them, if that statement were independently verified.

Have you considered a certification that covers ingredients and suppliers and includes audits? If you have already applied, I would love to know when you expect a decision.

Thank you for the care you have taken so far.

Kind regards,
{{Your name}}` },
  { slug: "company-thank-you", title: "Thank a company for a better policy", kind: "EMAIL", audience: "Companies", description: "Good decisions are easier to repeat when someone notices them.", subject: "Thank you", body: `Hello,

I read about {{The change they made}} and wanted to say thank you. It makes a difference to me as a customer, and to the animals affected.

I hope you will keep publishing the details, so that other companies can follow.

Kind regards,
{{Your name}}` },
  { slug: "call-company", title: "Call a customer service line", kind: "PHONE_SCRIPT", audience: "Companies", description: "Takes about three minutes. Write down the date and what you are told.", subject: null, body: `Hello, my name is {{First name}}. I have a quick question about your animal-testing policy. Is now a good time?

I use {{Product}}, and I'd like to know whether the finished product or its ingredients are tested on animals, by you or by a supplier.

[Listen. If they read a general statement, you could ask:]

Thank you. Does that include ingredients from suppliers? And does it apply in every country where you sell?

[If they are not sure:]

That's no problem. Is there someone who could answer in writing, or a page I can read?

Thank you for your help. I hope the rest of your day goes well.` },
  { slug: "call-congress", title: "Call a member of Congress", kind: "PHONE_SCRIPT", audience: "Elected representatives", description: "You will usually speak to a staff member or leave a voicemail. Both are counted.", subject: null, body: `Hello, my name is {{First name}}, and I'm a constituent from {{Town or city}}.

I'm calling to ask {{Representative or senator}} to support {{Bill name and number}}. It matters to me because {{Your reason in one sentence}}.

Could you tell me whether they have taken a position?

[Listen, and thank them.]

Please pass on my message. Thank you for your time.` },
  { slug: "letter-to-congress", title: "Write to a member of Congress", kind: "LETTER", audience: "Elected representatives", description: "Paste this into the contact form on the member’s official site.", subject: "Please support {{Bill name and number}}", body: `Dear {{Representative or senator}},

I am a constituent from {{Town or city}}. I am writing to ask you to support {{Bill name and number}}.

{{Why this matters to you, in two or three sentences}}

Modern methods that do not use animals are increasingly accepted by regulators and scientists. I would like our laws to encourage them.

Please let me know your position on this bill.

Sincerely,
{{Your name}}` },
  { slug: "teacher-email", title: "Ask a teacher for an alternative to dissection", kind: "TEACHER_EMAIL", audience: "Teachers", description: "Polite, specific and early. Send it before the lab is scheduled if you can.", subject: "Request for an alternative to dissection", body: `Dear {{Teacher’s name}},

I am in your {{Class and period}} class. I understand we may be dissecting {{Animal}} this term. For ethical reasons, I would like to do an alternative assignment.

I want to meet the same learning goals. I found {{Alternative you suggest}}, which covers the same anatomy, and I am happy to use a different option if you prefer. I can take the same test as everyone else.

Could we find a time to talk about it? Please let me know if you need a note from a parent or guardian.

Thank you for considering this.

Sincerely,
{{Your name}}` },
  { slug: "parent-message", title: "Talk to a parent or guardian", kind: "PARENT_MESSAGE", audience: "Parents and guardians", description: "Explains what you are asking for and what you need from them.", subject: "Can you help me with something at school?", body: `Hi {{Parent or guardian}},

My biology class may be dissecting {{Animal}} soon. I don't feel right about it, and I'd like to ask for an alternative, such as a computer program or a realistic model.

I'm not trying to get out of the work. I'll learn the same material and take the same test.

Some schools ask for a note from a parent or guardian. Would you be willing to write one? We could look at our state's policy together first.

Thank you,
{{Your name}}` },
  { slug: "parent-note", title: "Parent or guardian’s note to school", kind: "PARENT_MESSAGE", audience: "Schools", description: "A short written request, which some state policies require.", subject: "Dissection alternative for {{Student’s first name}}", body: `Dear {{Teacher’s name}},

I am the parent or guardian of {{Student’s first name}}, who is in your {{Class and period}} class. I request that they be excused from taking part in or observing animal dissection, and be given an alternative assignment that covers the same material.

Please confirm the arrangement and let me know if the school needs anything else from me.

Thank you,
{{Parent or guardian’s name}}` },
  { slug: "school-petition", title: "Petition for a student choice policy", kind: "SCHOOL_PETITION", audience: "School boards", description: "Check your school’s rules on petitions first. Collect names on paper, and do not post them online.", subject: "Petition for a dissection choice policy at {{School}}", body: `To the principal and school board of {{School}}:

We, the undersigned, ask {{School}} to adopt a written dissection choice policy that:

1. tells students and families at the start of each course if dissection is planned;
2. lets any student choose an alternative that covers the same learning goals;
3. protects students who choose an alternative from any penalty in grading or treatment; and
4. provides at least one high-quality alternative, such as a synthetic model or computer program.

Students learn best when they can take part fully and in good conscience.

Name / Grade / Signature / Date` },
];

const resources: Prisma.ResourceCreateManyInput[] = [
  { slug: "frog-explorer", title: "Interactive frog anatomy", section: "VIRTUAL_DISSECTION", provider: "Humane Future", description: "Explore a frog’s skin, muscle and organs in your browser, then take a nine-question quiz. No installation, and it works with a keyboard.", cost: "Free", audience: "Students", url: "/dissection/anatomy" },
  { slug: "frog-quiz", title: "Frog organ quiz", section: "ANATOMY_TOOL", provider: "Humane Future", description: "Nine clues about what each organ does. Choose “Test yourself” on the anatomy page.", cost: "Free", audience: "Students", url: "/dissection/anatomy" },
  { slug: "pdf-dissection-guide", title: "Asking for a dissection alternative", section: "SCHOOL_ADVOCACY", provider: "Humane Future", description: "A one-page PDF for students: how to prepare, what to say and what to do if the answer is no.", cost: "Free", url: "/downloads/dissection-alternative-guide.pdf", isDownload: true, position: 1 },
  { slug: "pdf-school-petition", title: "School petition sheet", section: "SCHOOL_ADVOCACY", provider: "Humane Future", description: "A printable PDF petition for a dissection choice policy, with space for 16 signatures.", cost: "Free", url: "/downloads/school-petition.pdf", isDownload: true, position: 2 },
  { slug: "pdf-label-guide", title: "How to read a cruelty-free claim", section: "CAMPAIGN_MATERIAL", provider: "Humane Future", description: "A one-page PDF that explains common label wording and four questions to ask.", cost: "Free", url: "/downloads/how-to-read-a-cruelty-free-claim.pdf", isDownload: true, position: 1 },
  { slug: "pdf-checklist", title: "Activism checklist", section: "CAMPAIGN_MATERIAL", provider: "Humane Future", description: "The personal activism checklist as a printable PDF.", cost: "Free", url: "/downloads/activism-checklist.pdf", isDownload: true, position: 2 },
  { slug: "social-question", title: "Square image: “Ask one question”", section: "SOCIAL_MEDIA", provider: "Humane Future", description: "A 1080 by 1080 image that encourages people to ask a brand about its suppliers. Suggested alt text: “Ask one question: does your policy cover ingredients and suppliers?”", cost: "Free", url: "/downloads/social-ask-one-question.png", isDownload: true, position: 1 },
  { slug: "social-dissection", title: "Square image: “You can learn anatomy without dissection”", section: "SOCIAL_MEDIA", provider: "Humane Future", description: "A 1080 by 1080 image for students. Suggested alt text: “You can learn anatomy without dissecting an animal. Ask about alternatives.”", cost: "Free", url: "/downloads/social-dissection.png", isDownload: true, position: 2 },
  { slug: "start-a-group", title: "Start a conversation at school", section: "YOUTH", provider: "Humane Future", description: "Use the petition template to organize a small, respectful campaign for a written student choice policy. Work with a teacher or other adult you trust.", cost: "Free", url: "/reach-out/templates?template=school-petition" },
  { slug: "suggest-research", title: "Suggest a brand or source", section: "VOLUNTEER", provider: "Humane Future", description: "Point us to a primary source we have missed. You do not need to give your name.", cost: "Free", url: "/contact?topic=suggest-brand" },
  { slug: "contribute-code", title: "Contribute to the website", section: "VOLUNTEER", provider: "Humane Future", description: "The code is open source. Developers, designers and accessibility testers can ask how to get started through the contact form.", cost: "Free", url: "/contact?topic=general" },
];

const live = { status: "PUBLISHED" as const, publishedAt: new Date() };
await db().transparencyCriterion.createMany({ data: criteria.map(([key, label, description], position) => ({ key, label, description, position })), skipDuplicates: true });
await db().messageTemplate.createMany({ data: templates.map((t, position) => ({ ...t, position, ...live })), skipDuplicates: true });
await db().resource.createMany({ data: resources.map((r) => ({ ...r, verifiedAt: new Date(), ...live })), skipDuplicates: true });
console.log("Reference content is in place.");
await db().$disconnect();
