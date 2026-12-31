"use client";

import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { CodeBlock } from "@/components/code-block";
import type { Brand } from "@/lib/types";

export type Connection = { provider: Brand; api: string; env: string; modelId: string };

/** A first request to copy, for providers that speak the OpenAI chat format. */
export function Connect({ connections }: { connections: Connection[] }) {
  const [at, setAt] = useState(0);
  const chosen = connections[Math.min(at, connections.length - 1)];
  const code = `curl ${chosen.api.replace(/\/+$/, "")}/chat/completions \\
  -H "Authorization: Bearer $${chosen.env}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${chosen.modelId}",
    "messages": [{ "role": "user", "content": "Hello" }]
  }'`;
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1" role="group" aria-label="Provider">
        {connections.map((item, index) => (
          <button key={`${item.provider.id}-${item.modelId}`} type="button" className="chip" aria-pressed={index === at} onClick={() => setAt(index)}>
            <BrandLogo brand={item.provider} size="xs" />
            {item.provider.name}
          </button>
        ))}
      </div>
      <CodeBlock label={`First request through ${chosen.provider.name}`} code={code} />
    </div>
  );
}
