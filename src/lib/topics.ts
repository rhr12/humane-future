import type { Mailbox } from "@/content/contacts";

export const TOPICS = {
  general: "General question", correction: "Correction or update", appeal: "Appeal of a classification", "company-response": "Company response",
  "suggest-brand": "Suggest a brand to research", advocacy: "Advocacy or campaigns", press: "Media question", accessibility: "Accessibility problem",
  privacy: "Privacy request", security: "Security report", conduct: "Conduct concern",
} as const;
export type Topic = keyof typeof TOPICS;

export const TOPIC_MAILBOX: Record<Topic, Mailbox> = {
  general: "contact", correction: "corrections", appeal: "corrections", "company-response": "research", "suggest-brand": "research",
  advocacy: "advocacy", press: "press", accessibility: "contact", privacy: "privacy", security: "security", conduct: "advocacy",
};
