import { CopyButton } from "@/components/copy-button";

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <figure className="overflow-hidden bg-surface">
      <figcaption className="flex items-center justify-between pt-2 pr-3 pl-4 text-[0.8125rem] font-medium text-muted">
        {label}
        <CopyButton value={code} />
      </figcaption>
      <pre className="overflow-x-auto px-4 pt-1 pb-4 font-mono text-[0.8125rem] leading-relaxed" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </figure>
  );
}
