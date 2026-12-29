import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/client";
import { Mark } from "@/components/logo";
import { currentUser } from "@/lib/auth/session";
import { one, type Params } from "@/lib/format";
import { login } from "../actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<Params> }) {
  if (await currentUser()) redirect("/admin");
  const restored = one(await searchParams, "restored");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-12">
      <div className="text-link"><Mark className="h-14 w-14" id="mark-login" /></div>
      <h1 className="title mb-8 mt-4">Staff sign-in</h1>
      {restored && <p className="mb-6 border-y border-line py-3 font-semibold text-ok">The backup was restored. Sign in again.</p>}
      <LoginForm action={login} />
    </main>
  );
}
