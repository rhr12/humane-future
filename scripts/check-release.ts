/** Tries to break the separation using the same database logins the public site has. Changes nothing. */
import pg from "pg";

let failed = false;
const report = (label: string, good: boolean, detail = "") => {
  if (!good) failed = true;
  console.log(`  ${good ? "ok     " : "PROBLEM"} ${label}${good || !detail ? "" : ` (${detail})`}`);
};
async function connect(name: string) {
  const c = new pg.Client({ connectionString: process.env[name] });
  await c.connect();
  return c;
}
const refused = async (c: pg.Client, sql: string) => {
  await c.query("BEGIN");
  try { await c.query(sql); return false; } catch (e) { return (e as { code?: string }).code === "42501"; } finally { await c.query("ROLLBACK"); }
};

const owner = await connect("DATABASE_URL"), site = await connect("PUBLIC_DATABASE_URL"), forms = await connect("INTAKE_DATABASE_URL");
const tables = (await owner.query<{ s: string; t: string }>("SELECT table_schema s, table_name t FROM information_schema.tables WHERE table_schema IN ('internal','public','content') AND table_type='BASE TABLE'")).rows;
const id = (x: { s: string; t: string }) => `"${x.s}"."${x.t}"`;

const readable: string[] = [], writable: string[] = [];
for (const t of tables) {
  if (t.s !== "content" && !(await refused(site, `SELECT * FROM ${id(t)} LIMIT 1`))) readable.push(t.t);
  if (!(await refused(site, `DELETE FROM ${id(t)}`)) || !(await refused(site, `INSERT INTO ${id(t)} DEFAULT VALUES`))) writable.push(t.t);
}
report(`public login cannot read any of ${tables.filter((t) => t.s !== "content").length} private tables`, !readable.length, readable.join(", "));
report(`public login cannot change any of ${tables.length} tables`, !writable.length, writable.join(", "));

const open: string[] = [];
for (const t of ["User", "Session", "Correspondence", "InternalNote", "StoredFile", "FollowUp", "InboundMessage", "OutboundMessage", "AuditLog", "ReviewDecision"]) if (!(await refused(forms, `SELECT * FROM internal."${t}" LIMIT 1`))) open.push(t);
if (!(await refused(forms, 'SELECT "emailEncrypted" FROM internal."Subscriber" LIMIT 1'))) open.push("Subscriber addresses");
if (!(await refused(forms, "SELECT * FROM content.\"Brand\" LIMIT 1"))) open.push("content");
report("form login cannot read private records", !open.length, open.join(", "));

const publishable = (await owner.query<{ t: string }>("SELECT table_name t FROM information_schema.columns WHERE table_schema='content' AND column_name='isDemo'")).rows.map((r) => r.t);
// Even if the site were tricked into asking for demonstration data, the database must refuse.
await site.query("SET hf.show_demo = 'on'");
let hidden = 0, demo = 0;
for (const t of publishable) {
  hidden += Number((await site.query(`SELECT count(*) n FROM content."${t}" WHERE status <> 'PUBLISHED' OR "isDemo"`)).rows[0].n);
  demo += Number((await owner.query(`SELECT count(*) n FROM content."${t}" WHERE "isDemo"`)).rows[0].n);
}
report("public login sees no drafts and no demonstration records", hidden === 0, `${hidden} visible`);
report("no demonstration records are stored", demo === 0, `${demo} found`);
const rls = (await owner.query("SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE nspname='content' AND relkind='r' AND NOT relrowsecurity AND relname NOT IN ('Legislator','CountyDistrict','DataSource','TransparencyCriterion')")).rows;
report("row-level security covers every content table", !rls.length, rls.map((r) => r.relname).join(", "));
const roles = (await owner.query("SELECT rolname FROM pg_roles WHERE rolname LIKE 'hf_%' AND (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)")).rows;
report("site logins have no special powers", !roles.length, roles.map((r) => r.rolname).join(", "));
const factualTables = publishable.filter((t) => !["MessageTemplate", "Resource", "Correction"].includes(t));
const live = (await owner.query<{ id: string }>(factualTables.map((t) => `SELECT id FROM content."${t}" WHERE status = 'PUBLISHED'`).join(" UNION ALL "))).rows.map((r) => r.id);
const approved = new Set((await owner.query("SELECT \"entityId\" FROM internal.\"ReviewDecision\" WHERE action='APPROVED' AND \"userId\" IS NOT NULL")).rows.map((r) => r.entityId as string));
const unapproved = live.filter((x) => !approved.has(x)).length;
report("every live factual record was approved by a named person", !unapproved, `${unapproved} without approval`);
console.log(`  --      ${live.length} factual records are live`);
await Promise.all([owner.end(), site.end(), forms.end()]);
process.exit(failed ? 1 : 0);
