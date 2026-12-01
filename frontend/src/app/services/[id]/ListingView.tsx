"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, MapPin, Star } from "lucide-react";
import BookingForm from "@/components/booking/BookingForm";
import ReviewList, { Stars } from "@/components/listing/ReviewList";
import FavoriteButton from "@/components/listing/FavoriteButton";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { useMoney } from "@/lib/money";
import { apiFetch, Listing, ListingProvider, PublicReview } from "@/lib/api";

interface ReviewData { count: number; average: number; reviews: PublicReview[] }

/** A provider's service: photos, details, reviews and a booking form. */
export default function ListingView({ listing }: { listing: Listing }) {
  const { t } = useLanguage();
  const i = useI18n();
  const { money, usd, isTaka } = useMoney();
  const provider = listing.provider as ListingProvider;
  const [photo, setPhoto] = useState(0);
  const [reviews, setReviews] = useState<ReviewData | null>(null);

  useEffect(() => {
    apiFetch<ReviewData>(`/api/listings/${listing._id}/reviews`, { auth: false }).then(setReviews).catch(() => undefined);
  }, [listing._id]);

  const area = listing.serviceArea || provider.serviceArea;
  const images = listing.images || [];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link href="/search" className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">
          <ArrowLeft className="h-4 w-4" /> {t.pub.backToSearch}
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <div className="aspect-[16/10] bg-teal-50">
                {images.length ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={images[photo]} alt={listing.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-8xl">{listing.category?.icon || "🛠️"}</div>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto p-3">
                  {images.map((src, n) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setPhoto(n)}
                      aria-label={t.pub.photo.replace("{n}", i.num(n + 1))}
                      aria-current={photo === n}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg ring-2 ${photo === n ? "ring-teal-600" : "ring-transparent hover:ring-slate-300"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
              {listing.category && (
                <Link
                  href={`/search?category=${encodeURIComponent(listing.category.key)}`}
                  className="inline-block rounded-full bg-teal-50 px-3 py-0.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
                >
                  {listing.category.icon} {i.categoryName(listing.category)}
                </Link>
              )}
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{listing.title}</h1>
                <FavoriteButton listingId={listing._id} className="shrink-0" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                {reviews && reviews.count > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Stars value={reviews.average} /> {i.num(reviews.average.toFixed(1))} ({i.num(reviews.count)} {t.flow.reviews})
                  </span>
                )}
                {area && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> {area}
                  </span>
                )}
              </div>
              <p className="text-2xl font-extrabold text-slate-900">
                {money(listing.price)}
                <span className="ml-1 text-sm font-normal text-slate-500">{listing.priceUnit === "job" ? t.svc.perJob : t.svc.perHour}</span>
                {isTaka && <span className="ml-2 text-xs font-normal text-slate-400">{usd(listing.price)}</span>}
              </p>
              {listing.description && (
                <div className="pt-2">
                  <h2 className="mb-1 text-lg font-semibold text-slate-900">{t.pub.about}</h2>
                  <p className="whitespace-pre-line leading-relaxed text-slate-700">{listing.description}</p>
                </div>
              )}
            </div>

            <Link
              href={`/providers/${provider._id}`}
              className="flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition-shadow hover:shadow-md"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xl font-bold text-white">
                {provider.businessName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">{t.pub.offeredBy}</p>
                <p className="flex items-center gap-1 font-semibold text-slate-900">
                  <span className="truncate">{provider.businessName}</span>
                  {provider.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" aria-label={t.flow.verified} />}
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {i.num((provider.rating || 0).toFixed(1))}
                  {provider.reviewCount ? ` (${i.num(provider.reviewCount)} ${t.flow.reviews})` : ""}
                </p>
              </div>
              <span className="text-sm font-medium text-teal-700">{t.pub.viewProfile} →</span>
            </Link>

            <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
              <h2 className="mb-4 text-lg font-semibold text-slate-900">
                {t.pub.reviewsTitle}
                {reviews && reviews.count > 0 ? ` (${i.num(reviews.count)})` : ""}
              </h2>
              {reviews ? <ReviewList reviews={reviews.reviews} /> : <p className="text-sm text-slate-500">{t.common.loading}</p>}
            </div>
          </div>

          <aside className="self-start rounded-2xl bg-white p-6 ring-1 ring-slate-200 lg:sticky lg:top-24">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">{t.pub.bookThis}</h2>
            <BookingForm listingId={listing._id} />
          </aside>
        </div>
      </div>
    </div>
  );
}
