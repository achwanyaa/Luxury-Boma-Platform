import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage, SearchPageFallback } from "@/components/portal/SearchPage";
import { searchMetadata } from "@/lib/portal/landing-metadata";

// Shown at /godowns-to-let/ruiru and so on (see src/lib/portal/landing.ts).

type Props = PageProps<"/sites/[site]/browse/[search]/[area]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site, search, area } = await params;
  return searchMetadata(site, search, area);
}

async function Search({ params }: Pick<Props, "params">) {
  return <SearchPage {...await params} />;
}

export default function BrowseAreaPage({ params }: Props) {
  return (
    <Suspense fallback={<SearchPageFallback />}>
      <Search params={params} />
    </Suspense>
  );
}
