/** Resized copies are made when the static site is exported. See scripts/static/export.mjs. */
export default function loader({ src, width }: { src: string; width: number }) {
  return src.endsWith(".svg") ? src : `/_img${src}-${width}.webp`;
}
