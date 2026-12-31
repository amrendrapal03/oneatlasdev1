import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap-narrow py-24 text-center">
      <p className="mono text-[0.8rem] text-muted">404</p>
      <h1 className="title mt-3">That page isn’t in the atlas</h1>
      <p className="mx-auto mt-3 max-w-md text-[0.9rem] text-muted">
        The model may have been renamed or retired. Search the catalog with ⌘K, or start from the full list.
      </p>
      <Link href="/" className="mt-6 inline-flex h-9 items-center rounded-lg bg-ink px-4 text-[0.84rem] font-medium text-on-ink hover:bg-ink-2">
        Browse all models
      </Link>
    </div>
  );
}
