/** Patterns that must not reach a public document. Used to suggest and to double-check redactions. */
const PATTERNS: [string, RegExp][] = [
  ["email address", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ["phone number", /(?<![\w-])(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]\d{3,4}[ .-]?\d{3,4}(?![\w-])/g],
  ["case or ticket number", /\b(?:case|ticket|ref(?:erence)?|incident)\s*(?:no\.?|number|id|#|:)\s*[:#]?\s*[A-Z0-9-]{4,}/gi],
  ["street address", /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd|Way|Court|Ct)\b\.?/g],
  ["link with a query string", /https?:\/\/[^\s?]+\?[^\s]+/g],
  ["salutation name", /(?<=\b(?:Dear|Hi|Hello|Mr\.?|Mrs\.?|Ms\.?|Mx\.?|Dr\.?)\s)[A-Z][\p{L}'’-]+(?:\s[A-Z][\p{L}'’-]+)?/gu],
  ["signature name", /(?<=(?:regards|sincerely|thanks|thank you|best wishes),?\s*\n+)[A-Z][\p{L}'’-]+(?:\s[A-Z][\p{L}'’-]+){0,2}/giu],
];

export const REDACTED = "[redacted]";

export function findSensitive(text: string) {
  return PATTERNS.flatMap(([label, re]) =>
    Array.from(text.matchAll(re), (m) => ({ label, text: m[0], index: m.index })),
  ).sort((a, b) => a.index - b.index);
}

export function suggestRedactions(text: string) {
  return PATTERNS.reduce((out, [, re]) => out.replace(re, REDACTED), text);
}
