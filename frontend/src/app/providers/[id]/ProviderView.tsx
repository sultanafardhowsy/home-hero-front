"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Briefcase, CalendarDays, MapPin, Star } from "lucide-react";
import ListingCard from "@/components/listing/ListingCard";
import ReviewList from "@/components/listing/ReviewList";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { apiFetch, PublicProvider, PublicReview } from "@/lib/api";

/** A provider's public profile: who they are, their services and their reviews. */
export default function ProviderView({ provider }: { provider: PublicProvider }) {
  const { t } = useLanguage();
  const i = useI18n();
  const [reviews, setReviews] = useState<PublicReview[] | null>(null);

  useEffect(() => {
    apiFetch<PublicReview[]>(`/api/providers/${provider._id}/reviews`, { auth: false }).then(setReviews).catch(() => setReviews([]));
  }, [provider._id]);

  // Cards link back here, so they don't need the provider's name on each one.
  const listings = provider.listings.map((l) => ({ ...l, provider }));
  const stats = [
    { icon: Star, label: t.pub.rating, value: provider.reviewCount ? `${i.num((provider.rating || 0).toFixed(1))} (${i.num(provider.reviewCount)})` : "—" },
    { icon: Briefcase, label: t.pub.jobsDone, value: i.num(provider.completedJobs || 0) },
    ...(provider.experience ? [{ icon: CalendarDays, label: t.pub.experience, value: provider.experience }] : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          <div className="h-24 bg-gradient-to-r from-teal-600 to-teal-500" />
          <div className="space-y-4 px-6 pb-6">
            <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-teal-700 shadow-md ring-4 ring-white">
              {provider.businessName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-3xl font-extrabold tracking-tight text-slate-900">
                {provider.businessName}
                {provider.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-sm font-semibold text-teal-700">
                    <BadgeCheck className="h-4 w-4" /> {t.flow.verified}
                  </span>
                )}
              </h1>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                {provider.serviceArea && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> {provider.serviceArea}
                  </span>
                )}
                {provider.createdAt && (
                  <span>{t.pub.memberSince.replace("{date}", i.date(provider.createdAt, { month: "long", year: "numeric" }))}</span>
                )}
                {provider.availability === false && <span className="font-medium text-amber-700">{t.pub.notTakingJobs}</span>}
              </div>
            </div>
            {provider.bio && <p className="max-w-3xl whitespace-pre-line leading-relaxed text-slate-700">{provider.bio}</p>}
            <dl className="grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                  <dt className="flex items-center gap-1 text-xs text-slate-500">
                    <s.icon className="h-3.5 w-3.5" /> {s.label}
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">{t.pub.servicesBy.replace("{name}", provider.businessName)}</h2>
          {listings.length === 0 ? (
            <p className="text-sm text-slate-500">{t.svc.noListings}</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((l) => (
                <ListingCard key={l._id} listing={l} showProvider={false} />
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">{t.pub.reviewsTitle}</h2>
          {reviews ? <ReviewList reviews={reviews} showService /> : <p className="text-sm text-slate-500">{t.common.loading}</p>}
        </section>
      </div>
    </div>
  );
}
