/**
 * The project's public mailboxes. If you run your own copy, change these to addresses you control.
 * Never put a personal address here: this file is public, and so is every page that uses it.
 */
const at = (name: string) => `${name}@ourhumanefuture.org`;

export const MAILBOX = {
  contact: { email: at("contact"), label: "General questions", use: "Anything that does not fit below, including accessibility problems." },
  research: { email: at("research"), label: "Corporate research", use: "Company responses, policy documents and brands we should look at." },
  corrections: { email: at("corrections"), label: "Corrections and appeals", use: "A mistake on any page, or a classification you dispute." },
  advocacy: { email: at("advocacy"), label: "Advocacy and campaigns", use: "Campaigns, petitions, school resources and conduct concerns." },
  press: { email: at("press"), label: "Media", use: "Questions from journalists." },
  privacy: { email: at("privacy"), label: "Privacy requests", use: "Ask what we hold about you, or ask us to delete it." },
  security: { email: at("security"), label: "Security reports", use: "A vulnerability in this website or its software." },
} as const;
export type Mailbox = keyof typeof MAILBOX;
export const MAILBOX_EMAILS: string[] = Object.values(MAILBOX).map((m) => m.email);
