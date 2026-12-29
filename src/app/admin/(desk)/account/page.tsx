import type { Metadata } from "next";
import QRCode from "qrcode";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { Panel, Top } from "@/components/admin/ui";
import { DateText } from "@/components/ui";
import { requirePage } from "@/lib/auth/session";
import { totpUri } from "@/lib/auth/totp";
import { decrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { beginTotp, changePassword, endOtherSessions, finishTotp, stopTotp } from "../../actions";
export const metadata: Metadata = { title: "My account" };
const Password = ({ name, label, hint, fresh }: { name: string; label: string; hint?: string; fresh?: boolean }) => (
  <div data-wrap><label className="label" htmlFor={`p-${name}`}>{label}</label><input id={`p-${name}`} name={name} type="password" className="field" autoComplete={fresh ? "new-password" : "current-password"} />{hint && <p className="hint mt-1">{hint}</p>}</div>
);

export default async function Account() {
  const me = await requirePage();
  const user = await db().user.findUniqueOrThrow({ where: { id: me.id }, include: { sessions: { orderBy: { lastSeenAt: "desc" } } } });
  const secret = user.totpSecret && !user.totpEnabled ? decrypt(user.totpSecret, "staff") : null;
  return (
    <>
      <Top title="My account">Signed in as {user.username}.</Top>
      <Panel title="Two-step sign-in" id="two-step">
        <div className="max-w-xl">
          {user.totpEnabled ? (
            <><p className="mb-4">On. You enter a code from your authenticator app each time you sign in.</p><ActionForm action={stopTotp} submit="Turn off" tone="btn-danger"><div data-wrap><label className="label" htmlFor="p-off">Your password</label><input id="p-off" name="current" type="password" className="field" autoComplete="current-password" /></div></ActionForm></>
          ) : secret ? (
            <><p className="mb-4">Scan this with an authenticator app, then enter the code it shows.</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
              <img src={await QRCode.toDataURL(totpUri(secret, user.username), { margin: 2, width: 220 })} width={220} height={220} alt="QR code for your authenticator app. The same key is written below." />
              <p className="mt-3">Key: <code className="break-all">{secret.match(/.{4}/g)!.join(" ")}</code></p>
              <div className="mt-5"><ActionForm action={finishTotp} submit="Turn on"><div data-wrap><label className="label" htmlFor="code">Six-digit code</label><input id="code" name="code" className="field" inputMode="numeric" autoComplete="one-time-code" /></div></ActionForm></div></>
          ) : (
            <><p className="mb-4 text-muted">Off. Strongly recommended for every account.</p><ActionForm action={beginTotp} submit="Set up two-step sign-in"><div data-wrap><label className="label" htmlFor="p-begin">Your password</label><input id="p-begin" name="current" type="password" className="field" autoComplete="current-password" /></div></ActionForm></>
          )}
        </div>
      </Panel>
      <Panel title="Change password" id="password"><div className="max-w-xl"><ActionForm action={changePassword} submit="Change password"><div className="space-y-5"><Password name="current" label="Current password" /><Password name="next" label="New password" hint="At least 14 characters. A few unrelated words work well." fresh /><Password name="again" label="New password again" fresh /></div></ActionForm></div></Panel>
      <Panel title="Where you are signed in" id="sessions">
        <ul className="rule-list mb-5">{user.sessions.map((s) => <li key={s.id} className="py-3">{/Firefox|Edg|Chrome|Safari/.exec(s.userAgent ?? "")?.[0].replace("Edg", "Edge") ?? "Browser"} on {/iPhone|iPad|Android|Mac OS|Windows|Linux/.exec(s.userAgent ?? "")?.[0].replace("Mac OS", "Mac") ?? "unknown device"}{s.id === me.sessionId && <strong> (this device)</strong>} <span className="text-muted">since <DateText date={s.createdAt} style="medium" /></span></li>)}</ul>
        <ActionButton action={endOtherSessions} label="Sign out other devices" />
      </Panel>
    </>
  );
}
