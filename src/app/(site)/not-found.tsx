import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-24"><h1 className="title">We could not find that page</h1><p className="lede mt-4 max-w-[46ch] text-muted">It may have moved, or it may not have been published.</p><p className="mt-7 flex flex-wrap gap-3"><Link className="btn" href="/search">Search the site</Link><Link className="btn btn-quiet" href="/">Go to the homepage</Link></p></div>;
}
