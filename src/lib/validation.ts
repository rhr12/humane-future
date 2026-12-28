import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter an email address like name@example.org."));
export const TOPICS = {
  general: "General question", correction: "Correction or update", "company-response": "Company response",
  "suggest-brand": "Suggest a brand to research", accessibility: "Accessibility problem", privacy: "Privacy request",
} as const;
export const contactSchema = z.object({
  topic: z.enum(Object.keys(TOPICS) as [keyof typeof TOPICS, ...(keyof typeof TOPICS)[]], "Choose a topic."),
  email: z.union([z.literal(""), emailSchema]),
  message: z.string().trim().min(20, "Please write at least 20 characters.").max(5000, "Please keep your message under 5,000 characters."),
});
export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
