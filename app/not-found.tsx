import Link from "@/components/link";
import { PageIntro } from "@/components/page-intro";

export default function NotFound() {
  return (
    <div className="wrap pt-0">
      <PageIntro title="This page doesn’t exist" />
      <p className="max-w-[40rem] text-ink-2">
        The model may have been renamed or retired. Press / to search for it, <Link href="/models/" className="link">browse every model</Link>, or go back <Link href="/" className="link">home</Link>.
      </p>
    </div>
  );
}
