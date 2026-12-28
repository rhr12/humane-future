import type { Metadata } from "next";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { Panel, Top } from "@/components/admin/ui";
import { DateText } from "@/components/ui";
import { can, PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createUser, resetUser, updateUser } from "../../actions";
export const metadata: Metadata = { title: "People and permissions" };
const ROLES = [["VIEWER", "Viewer"], ["RESEARCHER", "Researcher"], ["EDITOR", "Editor"], ["ADMIN", "Administrator"]] as const;
const RoleField = ({ id, value }: { id: string; value: string }) => <div><label className="label" htmlFor={id}>Role</label><select id={id} name="role" defaultValue={value} className="field">{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>;

export default async function Users() {
  const me = await requirePage("users.manage");
  const users = await db().user.findMany({ orderBy: { username: "asc" } });
  return (
    <>
      <Top title="People and permissions">Give each person their own account and the smallest role that lets them do their work.</Top>
      <ul className="rule-list">{users.map((u) => (
        <li key={u.id} className="grid gap-5 py-6 md:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal">{u.displayName} {!u.active && <span className="text-alert">(deactivated)</span>}</h2>
            <p className="text-muted">{u.username}. Two-step sign-in is {u.totpEnabled ? "on" : "off"}. {u.lastLoginAt ? <>Last signed in <DateText date={u.lastLoginAt} style="medium" />.</> : "Has not signed in."}</p>
          </div>
          {u.id === me.id ? <p className="text-muted">This is you. Another administrator must change your role.</p> : (
            <div className="space-y-4">
              <ActionForm key={u.updatedAt.toISOString()} action={updateUser.bind(null, u.id)} submit="Save changes" tone="btn-quiet">
                <div className="grid gap-4 sm:grid-cols-2 sm:items-end"><RoleField id={`role-${u.id}`} value={u.role} /><label className="flex items-center gap-3 pb-3"><input type="checkbox" name="active" defaultChecked={u.active} className="h-4 w-4 accent-[var(--brand)]" />Can sign in</label></div>
              </ActionForm>
              <ActionButton action={resetUser.bind(null, u.id)} label="Reset password and two-step sign-in" confirm={`Reset the sign-in for ${u.username}? They will be signed out everywhere.`} />
            </div>)}
        </li>))}</ul>
      <Panel title="Add a person" id="add"><div className="max-w-2xl"><ActionForm action={createUser} submit="Create account">
        <div className="grid gap-5 sm:grid-cols-2">
          <div data-wrap><label className="label" htmlFor="username">Username</label><input id="username" name="username" className="field" autoComplete="off" autoCapitalize="none" /></div>
          <div><label className="label" htmlFor="displayName">Display name</label><input id="displayName" name="displayName" className="field" autoComplete="off" /><p className="hint mt-1">A pseudonym is fine.</p></div>
          <RoleField id="role-new" value="VIEWER" />
        </div></ActionForm></div></Panel>
      <Panel title="What each role can do" id="roles"><div className="scroll-x"><table className="table min-w-[44rem]"><thead><tr><th>Permission</th>{ROLES.map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
        <tbody>{(Object.entries(PERMISSIONS) as [Permission, string][]).map(([p, label]) => <tr key={p}><th scope="row" className="!font-normal">{label}</th>{ROLES.map(([k]) => <td key={k}>{can(k, p) ? "Yes" : <span className="text-muted">No</span>}</td>)}</tr>)}</tbody></table></div></Panel>
    </>
  );
}
