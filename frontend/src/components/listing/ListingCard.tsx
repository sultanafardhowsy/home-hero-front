"use client";

import Link from "next/link";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import { Listing, ListingProvider } from "@/lib/api";
import FavoriteButton from "@/components/listing/FavoriteButton";

/** A provider's service as a card that links to its public page. */
export default function ListingCard({
  listing,
  showProvider = true,
  onFavoriteChange,
}: {
  listing: Listing;
  showProvider?: boolean;
  onFavoriteChange?: (saved: boolean) => void;
}) {
  const { t } = useLanguage();
  const { money } = useMoney();
  const i = useI18n();
  const p = (typeof listing.provider === "object" ? listing.provider : null) as ListingProvider | null;
  const area = listing.serviceArea || p?.serviceArea;

  return (
    <Link
      href={`/services/${listing._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] bg-teal-50">
        {listing.images?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.images[0]} alt={listing.title} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-6xl">{listing.category?.icon || "🛠️"}</div>
        )}
        <FavoriteButton listingId={listing._id} className="absolute right-3 top-3" onChange={onFavoriteChange} />
        {listing.category && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-teal-800 shadow-sm">
            {i.categoryName(listing.category)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold text-slate-900 group-hover:text-teal-700">{listing.title}</h3>
        {showProvider && p && (
          <p className="flex items-center gap-1 text-sm text-slate-600">
            <span className="truncate">{p.businessName}</span>
            {p.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" aria-label={t.flow.verified} />}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {p && (
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {i.num((p.rating || 0).toFixed(1))}
              {p.reviewCount ? ` (${i.num(p.reviewCount)})` : ""}
            </span>
          )}
          {area && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {area}
            </span>
          )}
        </div>
        <p className="mt-auto pt-2 text-lg font-extrabold text-slate-900">
          {money(listing.price)}
          <span className="ml-1 text-xs font-normal text-slate-500">{listing.priceUnit === "job" ? t.svc.perJob : t.svc.perHour}</span>
        </p>
      </div>
    </Link>
  );
}
