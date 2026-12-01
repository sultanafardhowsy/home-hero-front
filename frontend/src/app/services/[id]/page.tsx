import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Listing, ListingProvider } from "@/lib/api";
import { SITE_URL, metaText, serverGet } from "@/lib/server-api";
import ListingView from "./ListingView";

type Props = { params: Promise<{ id: string }> };

const isId = (id: string) => /^[a-f0-9]{24}$/i.test(id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = isId(id) ? await serverGet<Listing>(`/api/listings/${id}`) : null;
  if (!listing) return { title: "Service not found — HomeHero" };
  const provider = listing.provider as ListingProvider;
  const title = `${listing.title} by ${provider.businessName} — HomeHero`;
  const description = metaText(
    listing.description ||
      `${listing.category?.name || "Home"} service by ${provider.businessName}${provider.serviceArea ? ` in ${provider.serviceArea}` : ""}. Book online with HomeHero.`
  );
  const url = `${SITE_URL}/services/${listing._id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", images: listing.images?.slice(0, 1) },
  };
}

export default async function ServicePage({ params }: Props) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const listing = await serverGet<Listing>(`/api/listings/${id}`);
  if (!listing) notFound();

  const provider = listing.provider as ListingProvider;
  // Structured data so search engines understand the page is a bookable service.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: listing.title,
    description: listing.description || undefined,
    serviceType: listing.category?.name,
    areaServed: listing.serviceArea || provider.serviceArea || undefined,
    image: listing.images?.length ? listing.images : undefined,
    url: `${SITE_URL}/services/${listing._id}`,
    provider: {
      "@type": "LocalBusiness",
      name: provider.businessName,
      url: `${SITE_URL}/providers/${provider._id}`,
      ...(provider.reviewCount
        ? { aggregateRating: { "@type": "AggregateRating", ratingValue: provider.rating, reviewCount: provider.reviewCount } }
        : {}),
    },
    offers: { "@type": "Offer", price: listing.price, priceCurrency: "USD" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // JSON.stringify output with "<" escaped cannot break out of the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ListingView listing={listing} />
    </>
  );
}
