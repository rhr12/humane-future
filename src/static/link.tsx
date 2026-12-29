import type { AnchorHTMLAttributes } from "react";

/** Takes the place of next/link in the static site: an ordinary link that loads the next file. */
export default function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={href} {...rest} />;
}
