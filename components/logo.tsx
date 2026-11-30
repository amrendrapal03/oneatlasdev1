/** A globe with one plotted point: the atlas, and the model you are looking for. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
        <rect width="24" height="24" rx="7" className="fill-ink" />
        <circle cx="12" cy="12" r="6.25" fill="none" strokeWidth="1.4" className="stroke-on-ink" />
        <path d="M5.75 12h12.5M12 5.75c2 1.8 2 10.7 0 12.5M12 5.75c-2 1.8-2 10.7 0 12.5" fill="none" strokeWidth="1.1" opacity="0.6" className="stroke-on-ink" />
        <circle cx="15.6" cy="9.2" r="1.9" strokeWidth="1" className="fill-accent stroke-ink" />
      </svg>
      <span className="text-[0.98rem] font-semibold tracking-[-0.03em]">OneAtlas</span>
    </span>
  );
}
