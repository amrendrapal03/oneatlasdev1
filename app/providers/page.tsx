import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { PageIntro } from "@/components/page-intro";
import { listProviders } from "@/lib/data";
import { providerHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI model providers",
  description: "Every API that serves AI models, with how many models and labs each one carries.",
  alternates: { canonical: "/providers" },
};

export default function ProvidersPage() {
  const providers = listProviders();
  const listings = providers.reduce((sum, provider) => sum + provider.modelCount, 0);

  return (
    <div className="wrap py-6 md:py-8">
      <PageIntro
        title="Providers"
        description="The APIs, clouds, and gateways that serve models. Open one to see every model it carries and what it charges."
        stats={[
          { value: String(providers.length), label: "Providers" },
          { value: listings.toLocaleString("en-US"), label: "Listings" },
        ]}
      />
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {providers.map((provider) => (
          <li key={provider.id}>
            <Link href={providerHref(provider.id)} className="surface flex h-full items-center gap-3 px-4 py-3.5 transition-colors hover:border-ink">
              <BrandLogo brand={provider} size="lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9rem] font-semibold tracking-[-0.01em]">{provider.name}</span>
                <span className="block truncate text-[0.74rem] text-muted">
                  {provider.modelCount} models · {provider.labCount} labs
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
