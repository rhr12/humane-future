import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/client";
import { Fields, Top } from "@/components/admin/ui";
import { getResource, permissionsFor, RESOURCES } from "@/lib/admin/resources";
import { delegate } from "@/lib/admin/service";
import { requirePage } from "@/lib/auth/session";
import { one, type Params } from "@/lib/format";
import { saveRecord } from "../../../../actions";
export const metadata: Metadata = { title: "Add a record" };

export default async function New({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Params> }) {
  const r = getResource((await params).resource);
  if (!r) notFound();
  await requirePage(permissionsFor(r).write);
  const p = await searchParams;
  const parentId = one(p, "parent");
  const inCompany = one(p, "in") === "companies";
  const parent = r.parent && parentId ? RESOURCES[inCompany ? "companies" : r.parent.resource]! : null;
  const parentRow = parent ? await delegate(parent).findUnique({ where: { id: parentId } }) : null;
  const backTo = parent && parentRow ? `/admin/content/${parent.key}/${parentRow.id}` : null;
  return (
    <>
      <Top title={`Add ${r.one.toLowerCase()}`}>{backTo ? <>For <Link href={backTo} className="link">{String(parentRow![parent!.title])}</Link>. {r.hint}</> : r.hint}{r.publishable && " It is saved as a private draft."}</Top>
      <ActionForm action={saveRecord.bind(null, r.key, null)} submit={r.publishable ? "Save draft" : "Save"} dirty>
        {backTo && <><input type="hidden" name="parentId" value={parentId} /><input type="hidden" name="parentField" value={inCompany ? "companyId" : r.parent!.field} /><input type="hidden" name="back" value={`${backTo}#${r.key}`} /></>}
        <Fields resource={r} preset={{ ...(r.parent && parentId ? { [r.parent.field]: parentId } : {}), currency: "USD" }} />
      </ActionForm>
    </>
  );
}
