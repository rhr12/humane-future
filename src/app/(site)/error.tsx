"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap py-24"><h1 className="title">Something went wrong on our side</h1><p className="lede mt-4 max-w-[46ch] text-muted">The page could not be loaded. Trying again usually helps.</p><button type="button" className="btn mt-7" onClick={reset}>Try again</button></div>;
}
