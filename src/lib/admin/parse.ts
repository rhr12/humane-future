import { z } from "zod";
import type { Field, Resource } from "./resources";

export const slugify = (s: string) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);

const PERSONAL_MAIL = /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|me|aol|proton|protonmail|gmx)\./i;

function schemaFor(field: Field): z.ZodType {
  switch (field.type) {
    case "text": return z.string().max(300, "Please keep this under 300 characters.");
    case "textarea": return z.string().max(20_000);
    case "markdown": return z.string().max(100_000);
    case "slug": return z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.").max(100);
    case "url": return z.string().max(1000).refine((v) => /^\/(?!\/)/.test(v) || (URL.canParse(v) && /^https?:$/.test(new URL(v).protocol)), "Enter a full link that starts with https://");
    case "email": return z.email("Enter a valid email address.").refine((v) => !PERSONAL_MAIL.test(v), "Use an organizational address, not a personal mailbox.");
    case "date": return z.iso.date("Enter a date.").transform((v) => new Date(`${v}T00:00:00Z`));
    case "int": return z.string().regex(/^\d{1,9}$/, "Enter a whole number.").transform(Number);
    case "money": return z.string().regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter an amount such as 14.50.").transform((v) => Math.round(Number(v) * 100));
    case "select": return z.enum(field.options.map(([k]) => k) as [string, ...string[]], "Choose an option.");
    case "relation": return z.string().max(40);
    default: return z.unknown();
  }
}

export type Parsed = { data: Record<string, unknown>; relations: Record<string, { id: string }[]>; errors: Record<string, string> };

/** Turn a submitted form into typed values. Only fields declared on the resource are ever read. */
export function parseForm(resource: Resource, form: FormData): Parsed {
  const out: Parsed = { data: {}, relations: {}, errors: {} };
  for (const field of resource.fields) {
    if (field.type === "bool") {
      out.data[field.name] = form.get(field.name) === "on";
    } else if (field.type === "relations") {
      out.relations[field.name] = form.getAll(field.name).map((id) => ({ id: String(id) }));
    } else if (field.type === "multiselect") {
      const allowed = new Set(field.options.map(([k]) => k));
      const values = form.getAll(field.name).map(String).filter((v) => allowed.has(v));
      if (field.required && !values.length) out.errors[field.name] = "Choose at least one.";
      out.data[field.name] = values;
    } else {
      let raw = String(form.get(field.name) ?? "").replace(/\r\n/g, "\n").trim();
      if (field.type === "slug" && !raw) raw = slugify(String(form.get(resource.title) ?? ""));
      if (!raw) {
        if (field.required || field.type === "slug") out.errors[field.name] = "This is required.";
        else if (field.name !== "position") out.data[field.name] = null;
        continue;
      }
      const result = schemaFor(field).safeParse(raw);
      if (result.success) out.data[field.name] = result.data;
      else out.errors[field.name] = result.error.issues[0]!.message;
    }
  }
  return out;
}
