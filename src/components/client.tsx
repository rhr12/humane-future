"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { STATIC } from "@/lib/static-site";

export const NAV: [string, string][] = [
  ["/brands", "Brands"],
  ["/alternatives", "Alternatives"],
  ["/accountability", "Accountability"],
  ["/evidence", "Evidence"],
  ["/action", "Take action"],
  ["/dissection", "Students"],
  ["/reach-out", "Reach out"],
  ["/about", "About"],
  ["/contact", "Contact us"],
];

export function NavLinks({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <ul className={className}>
      {NAV.map(([href, label]) => {
        const current = path === href || path.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link href={href} onClick={onNavigate} aria-current={current ? "page" : undefined}
              className="inline-block py-2 underline-offset-[.4em] decoration-1 hover:underline aria-[current=page]:underline aria-[current=page]:decoration-2">
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MobileMenu({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="nav:hidden">
      <button ref={button} type="button" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)} className="btn btn-quiet btn-sm">
        {open ? "Close" : "Menu"}
      </button>
      <nav id="mobile-menu" aria-label="Main" hidden={!open} className="absolute inset-x-0 top-full border-b border-line bg-bg shadow-lg">
        <div className="wrap max-h-[80vh] overflow-y-auto py-4">
          <NavLinks className="grid font-serif text-xl sm:grid-cols-2" onNavigate={() => setOpen(false)} />
          {children}
        </div>
      </nav>
    </div>
  );
}

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try {
      localStorage.setItem("hf-theme", root.dataset.theme);
    } catch {}
  };
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark mode" title="Light or dark mode" className="grid h-10 w-10 place-items-center rounded-[3px] hover:bg-sunken">
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.600" />
        <path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" />
      </svg>
    </button>
  );
}

export function CopyButton({ text, label = "Copy", className = "btn btn-quiet btn-sm" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      // Clipboard API needs HTTPS; fall back to a temporary selection.
      const area = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(area);
      area.select();
      setState(document.execCommand("copy") ? "done" : "failed");
      area.remove();
    }
    setTimeout(() => setState("idle"), 2500);
  };
  return (
    <button type="button" onClick={copy} className={className}>
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Could not copy" : label}</span>
    </button>
  );
}

/** Counts a page view with no cookie or identifier. Skipped for visitors who send DNT or GPC. */
export function Beacon() {
  const path = usePathname();
  useEffect(() => {
    if (STATIC) return; // nothing would receive it
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
    navigator.sendBeacon("/api/analytics", JSON.stringify({ path }));
  }, [path]);
  return null;
}

export function PrintButton({ label = "Print" }: { label?: string }) {
  return <button type="button" onClick={() => window.print()} className="btn btn-quiet btn-sm no-print">{label}</button>;
}

export function ShareButton({ title }: { title: string }) {
  const [url, setUrl] = useState("");
  const [native, setNative] = useState(false);
  useEffect(() => {
    // The address and share support are known only in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(window.location.origin + window.location.pathname);
    setNative(typeof navigator.share === "function");
  }, []);
  return native ? (
    <button type="button" className="btn btn-quiet btn-sm" onClick={() => navigator.share({ title, url }).catch(() => {})}>Share</button>
  ) : (
    <CopyButton text={url} label="Copy link" />
  );
}
