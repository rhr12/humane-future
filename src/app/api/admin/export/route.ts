import { getResource, permissionsFor, RESOURCES } from "@/lib/admin/resources";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/session";
import { exportRows, toCsv } from "@/lib/export";

export async function GET(request: Request) {
  let user;
  try { user = await authorize("data.export"); } catch { return new Response("Not allowed", { status: 403 }); }
  const q = new URL(request.url).searchParams;
  const type = q.get("type");
  const resource = type ? getResource(type) : null;
  if (type && (!resource || !can(user.role, permissionsFor(resource).read))) return new Response("Not found", { status: 404 });
  const csv = q.get("format") === "csv" && !!resource;
  let body: string;
  if (resource) {
    const rows = await exportRows(resource.key);
    body = csv ? toCsv(rows) : JSON.stringify(rows, null, 2);
  } else {
    const keys = Object.keys(RESOURCES).filter((k) => can(user.role, permissionsFor(RESOURCES[k]!).read));
    const all: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    for (const k of keys) all[k] = await exportRows(k);
    body = JSON.stringify(all, null, 2);
  }
  await audit(user, "data.export", { type: type ?? "all" }, csv ? "CSV" : "JSON");
  const name = `humane-future-${type ?? "all"}-${new Date().toISOString().slice(0, 10)}.${csv ? "csv" : "json"}`;
  return new Response(csv ? `\uFEFF${body}` : body, { headers: { "content-type": csv ? "text/csv; charset=utf-8" : "application/json", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
}
