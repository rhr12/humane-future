/**
 * The rule behind every row-level security policy. In production the database itself refuses
 * demonstration rows, whatever the application asks for. Applied at each start and after a restore.
 */
export function visibilityRule(production: boolean) {
  const demo = production ? "false" : "coalesce(current_setting('hf.show_demo', true), 'off') = 'on'";
  return `CREATE OR REPLACE FUNCTION content.is_visible(s content."PublicationStatus", demo boolean) RETURNS boolean
  LANGUAGE sql STABLE AS $$ SELECT s = 'PUBLISHED' AND (NOT demo OR ${demo}) $$`;
}
