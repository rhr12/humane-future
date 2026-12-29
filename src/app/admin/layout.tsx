import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Humane Future admin" }, robots: { index: false, follow: false } };

/** Second check behind the proxy: without admin mode this whole tree does not exist. */
export default function AdminRoot({ children }: { children: ReactNode }) {
  if (!env.adminEnabled) notFound();
  return children;
}
