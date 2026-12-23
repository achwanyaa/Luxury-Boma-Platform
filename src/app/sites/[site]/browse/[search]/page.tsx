import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage, SearchPageFallback } from "@/components/portal/SearchPage";
import { searchMetadata } from "@/lib/portal/landing-metadata";

// Shown at /godowns-to-let, /apartments-for-sale and so on (see src/lib/portal/landing.ts).

type Props = PageProps<"/sites/[site]/browse/[search]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site, search } = await params;
  return searchMetadata(site, search);
}

async function Search({ params }: Pick<Props, "params">) {
  return <SearchPage {...await params} />;
}

export default function BrowsePage({ params }: Props) {
  return (
    <Suspense fallback={<SearchPageFallback />}>
      <Search params={params} />
    </Suspense>
  );
}
