/** The Humane Future mark: a resting rabbit whose second ear is a leaf. */
export function Mark({ className = "h-10 w-10", id = "mark" }: { className?: string; id?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <mask id={id}>
        <rect width="64" height="64" fill="#fff" />
        <circle cx="48.6" cy="26.6" r="1.25" fill="#000" />
        <path d="M45.3 18.6C46.7 13.7 49 9.3 52 5.5" stroke="#000" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      </mask>
      <g mask={`url(#${id})`}>
        <path
          fill="currentColor"
          d="M41.5 21.2C37.6 17.6 32.6 11.4 32.2 5.6c-.1-1.7 1.5-2.4 2.8-1.3 4.6 3.8 8.3 10.2 9.6 15.6 5.3.6 9.9 4.2 11.3 8.7.6 1.9-.1 3.6-1.9 4.3-2.2.9-4.6 1.4-6.9 1.5.6 4.6-.2 9.2-2.2 13.2 1 2.4 1.7 4.9 2.1 7.4h2.4c1.7 0 2.9 1.2 2.9 2.6 0 .9-.7 1.4-1.6 1.4H20.4C12.1 59 6.6 53.6 6.6 46.6c0-.5 0-1 .1-1.5C4.5 45 3 43.4 3 41.4c0-2.1 1.7-3.7 3.8-3.7.9 0 1.7.3 2.4.8C12 32.7 17.9 29 24.8 29c3.9 0 7.2.9 10 1.2.2-3.7 2.6-7.1 6.7-9z"
        />
        <path fill="var(--sage)" d="M45.3 18.6C43.4 12.8 45.6 5.6 53.8 2.2c2.3 7.6-.9 14-8.5 16.4z" />
      </g>
    </svg>
  );
}

export function Wordmark({ id }: { id?: string }) {
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5">
      <Mark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" id={id} />
      <span className="font-serif text-[1.2rem] sm:text-[1.45rem] leading-none tracking-[-0.015em]">Humane Future</span>
    </span>
  );
}
