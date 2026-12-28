import type { Role } from "@/generated/prisma/enums";

export const PERMISSIONS = {
  "content.read": "View all content, including drafts",
  "content.write": "Create and edit unpublished content",
  "content.publish": "Approve, publish, unpublish and edit live content",
  "content.delete": "Delete content",
  "correspondence.read": "Read private correspondence and notes",
  "correspondence.write": "Record correspondence, notes and follow-ups",
  "redaction.approve": "Approve redacted material for publication",
  "files.write": "Upload evidence files",
  "inbox.read": "Read contact form messages",
  "outbox.approve": "Approve or reject outgoing email",
  "analytics.read": "View website analytics",
  "data.export": "Export CSV and JSON data",
  "audit.read": "View the audit log",
  "users.manage": "Manage staff accounts",
  "backups.manage": "Create and restore backups",
} as const;

export type Permission = keyof typeof PERMISSIONS;

const viewer: Permission[] = ["content.read", "analytics.read"];
const researcher: Permission[] = [
  ...viewer,
  "content.write",
  "correspondence.read",
  "correspondence.write",
  "files.write",
];
const editor: Permission[] = [
  ...researcher,
  "content.publish",
  "content.delete",
  "redaction.approve",
  "inbox.read",
  "outbox.approve",
  "data.export",
];

const GRANTS: Record<Role, ReadonlySet<Permission>> = {
  VIEWER: new Set(viewer),
  RESEARCHER: new Set(researcher),
  EDITOR: new Set(editor),
  ADMIN: new Set(Object.keys(PERMISSIONS) as Permission[]),
};

export const can = (role: Role, permission: Permission) => GRANTS[role].has(permission);
